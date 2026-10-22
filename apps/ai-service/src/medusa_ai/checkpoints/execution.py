import asyncio
import time
from collections.abc import Awaitable, Callable
from contextlib import suppress
from typing import Any, Literal, Protocol

from ..contracts import ChatRequest, ChatResult
from ..errors import AiError
from ..runtime import BudgetConfig, BudgetController, RunContext
from .authority import AuthorityProof, epoch_ms
from .contracts import (
    CallKind,
    CheckpointError,
    CheckpointProgress,
    ExecutionClaim,
    ResumeCheckpoint,
    RunIntent,
    RunLimits,
    RunView,
)
from .native import NativeSnapshot
from .wire import ExecutionEnvelope, ExecutionIssuer


def safe_error(error: CheckpointError) -> AiError:
    if error.code == "budget_exceeded":
        return AiError("budget_exceeded")
    if error.code == "expired":
        return AiError("timeout")
    if error.code in {"storage_unavailable", "incompatible", "invalid_checkpoint"}:
        return AiError("configuration")
    return AiError("auth")


class NativeStore(Protocol):
    async def open_run(self, proof: AuthorityProof, intent: RunIntent, limits: RunLimits | None = None) -> RunView: ...
    async def claim_execution(self, proof: AuthorityProof, run_id: str, expected_revision: int) -> ExecutionClaim: ...
    async def renew_execution(self, proof: AuthorityProof, run_id: str, fence: int) -> int: ...
    async def reserve_call(self, proof: AuthorityProof, run_id: str, expected_revision: int, kind: CallKind, *, fence: int | None = None) -> RunView: ...
    async def save_native(self, proof: AuthorityProof, run_id: str, expected_revision: int, progress: CheckpointProgress,
                          snapshot: NativeSnapshot, *, fence: int) -> ResumeCheckpoint: ...
    async def load_native(self, proof: AuthorityProof, run_id: str, *, fence: int) -> NativeSnapshot | None: ...
    async def close_run(self, proof: AuthorityProof, run_id: str, expected_revision: int, status: Literal["completed", "failed"], *, fence: int | None = None) -> RunView: ...


class DurableBudget(BudgetController):
    def __init__(self, execution: "NativeExecution") -> None:
        limits = execution.run.limits
        super().__init__(BudgetConfig(max_model_calls=limits.model_calls, max_tool_calls=limits.tool_calls,
                                     max_retries=limits.retries, deadline_ms=limits.deadline_ms))
        self.execution = execution
        now = epoch_ms()
        self.started_at = time.monotonic() - max(0, now - execution.started_at) / 1000
        self.deadline_at = execution.run.deadline_at
        self._monotonic_deadline = time.monotonic() + max(0, min(self.deadline_at, execution.proof.expires_at) - now) / 1000
        self.sync()

    def sync(self) -> None:
        usage = self.execution.run.usage
        self.model_calls, self.tool_calls, self.retries = usage.model_calls, usage.tool_calls, usage.retries

    def remaining_seconds(self) -> float:
        return max(0, min(self._monotonic_deadline - time.monotonic(), (self.deadline_at - epoch_ms()) / 1000))

    def take(self, kind: str) -> None:
        raise AiError("configuration")

    async def reserve(self, kind: str) -> None:
        if kind not in {"model", "tool", "retry"}:
            raise AiError("configuration")
        if not self.remaining_seconds():
            raise AiError("timeout")
        await self.execution.reserve(kind)  # type: ignore[arg-type]
        self.sync()


class NativeExecution:
    def __init__(self, store: NativeStore, issuer: ExecutionIssuer, envelope: ExecutionEnvelope,
                 claim: ExecutionClaim, authorize: Callable[[], Awaitable[None]]) -> None:
        self.store, self.issuer, self.envelope = store, issuer, envelope
        self.proof = envelope.proof.as_proof()
        self.run, self.fence, self.started_at = claim.run, claim.fence, claim.started_at
        self.attempt_usage = self.run.usage
        self.authorize = authorize
        self.lock = asyncio.Lock()
        self.failure: AiError | None = None
        self.resumed = self.run.latest_checkpoint_id is not None
        self.budget = DurableBudget(self)
        self.heartbeat = asyncio.create_task(self._heartbeat())

    @classmethod
    async def create(cls, store: NativeStore, issuer: ExecutionIssuer, envelope: ExecutionEnvelope,
                     authorize: Callable[[], Awaitable[None]], configuration: str | None = None) -> "NativeExecution":
        try:
            proof = issuer.verify_execution(envelope)
            # The signed binding names the session's configuration; a runtime serving another one must not touch storage.
            if configuration is not None and proof.binding.configuration_id != configuration:
                raise AiError("configuration")
            await authorize()
            run = await store.open_run(proof, envelope.intent)
            claim = await store.claim_execution(proof, run.run_id, run.revision)
            return cls(store, issuer, envelope, claim, authorize)
        except CheckpointError as error:
            raise safe_error(error) from None

    def check(self) -> None:
        if self.failure:
            raise self.failure
        if not self.budget.remaining_seconds():
            raise AiError("timeout")

    async def _heartbeat(self) -> None:
        try:
            while True:
                await asyncio.sleep(0.5)
                async with self.lock:
                    if self.run.status != "active":
                        return
                    await self.store.renew_execution(self.proof, self.run.run_id, self.fence)
        except CheckpointError as error:
            self.failure = safe_error(error)
        except Exception:
            self.failure = AiError("configuration")

    async def aclose(self) -> None:
        self.heartbeat.cancel()
        with suppress(asyncio.CancelledError):
            await self.heartbeat

    async def reserve(self, kind: CallKind) -> None:
        self.check()
        await self.authorize()
        async with self.lock:
            self.check()
            try:
                self.run = await self.store.reserve_call(self.proof, self.run.run_id, self.run.revision, kind, fence=self.fence)
            except CheckpointError as error:
                raise safe_error(error) from None

    async def save(self, snapshot: NativeSnapshot, progress: CheckpointProgress) -> None:
        async with self.lock:
            self.check()
            try:
                saved = await self.store.save_native(self.proof, self.run.run_id, self.run.revision, progress, snapshot, fence=self.fence)
                self.run = saved.run
            except CheckpointError as error:
                raise safe_error(error) from None

    async def load(self) -> NativeSnapshot | None:
        self.check()
        await self.authorize()
        async with self.lock:
            try:
                return await self.store.load_native(self.proof, self.run.run_id, fence=self.fence)
            except CheckpointError as error:
                raise safe_error(error) from None

    async def execute(self, request: ChatRequest, context: RunContext) -> ChatResult:
        from .safe_graph import execute_safe_graph
        result = await execute_safe_graph(self, request, context)
        await self.authorize()
        async with self.lock:
            self.check()
            try:
                self.run = await self.store.close_run(self.proof, self.run.run_id, self.run.revision, "completed", fence=self.fence)
            except CheckpointError as error:
                raise safe_error(error) from None
        return result

    async def response(self, result: ChatResult) -> dict[str, Any]:
        self.check()
        try:
            receipt = self.issuer.receipt(self.envelope, self.run.run_id, self.run.thread_id,
                    self.started_at, self.run.deadline_at, self.attempt_usage, self.run.usage, result)
        except CheckpointError as error:
            raise safe_error(error) from None
        return {"result": result.model_dump(by_alias=True), "receipt": receipt.model_dump(by_alias=True)}
