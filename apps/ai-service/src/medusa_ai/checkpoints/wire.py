import hashlib
import hmac
from collections.abc import Callable
from typing import Annotated, Any, Literal

from pydantic import Field

from ..contracts import ChatResult, Id
from .authority import AuthorityIssuer, AuthorityProof, binding_digest, canonical, epoch_ms
from .contracts import (
    BudgetUsage,
    CheckpointError,
    EpochMs,
    ExecutionBinding,
    FrozenWire,
    RunIntent,
    ServerId,
)


class ScopeProof(FrozenWire):
    binding: ExecutionBinding
    issued_at: EpochMs
    expires_at: EpochMs
    signature: Annotated[str, Field(pattern=r"^[a-f0-9]{64}$", repr=False)]

    def as_proof(self) -> AuthorityProof:
        return AuthorityProof(self.binding, self.issued_at, self.expires_at, self.signature)

    @classmethod
    def from_proof(cls, proof: AuthorityProof) -> "ScopeProof":
        return cls(binding=proof.binding, issued_at=proof.issued_at,
                   expires_at=proof.expires_at, signature=proof.signature)


class ExecutionEnvelope(FrozenWire):
    version: Literal["checkpoint-execution-v1"] = "checkpoint-execution-v1"
    purpose: Literal["execute"] = "execute"
    lease_id: Id
    trace_id: Id
    intent: RunIntent
    policy_generation: Annotated[str, Field(pattern=r"^pysnap_[a-f0-9]{64}$")]
    proof: ScopeProof
    signature: Annotated[str, Field(pattern=r"^[a-f0-9]{64}$", repr=False)]


class DeletionEnvelope(FrozenWire):
    version: Literal["checkpoint-deletion-v1"] = "checkpoint-deletion-v1"
    purpose: Literal["delete"] = "delete"
    proof: ScopeProof
    signature: Annotated[str, Field(pattern=r"^[a-f0-9]{64}$", repr=False)]


class ResultReceipt(FrozenWire):
    version: Literal["checkpoint-receipt-v1"] = "checkpoint-receipt-v1"
    run_id: ServerId
    thread_id: ServerId
    lease_id: Id
    trace_id: Id
    binding_digest: Annotated[str, Field(pattern=r"^[a-f0-9]{64}$")]
    session_revision: Annotated[int, Field(ge=0, le=60)]
    intent: RunIntent
    started_at: EpochMs
    deadline_at: EpochMs
    attempt_usage: BudgetUsage
    usage: BudgetUsage
    result_digest: Annotated[str, Field(pattern=r"^[a-f0-9]{64}$")]
    signature: Annotated[str, Field(pattern=r"^[a-f0-9]{64}$", repr=False)]


def result_digest(result: ChatResult) -> str:
    core = result.model_dump(by_alias=True)
    core.pop("usage")
    return hashlib.sha256(canonical(core)).hexdigest()


class ExecutionIssuer:
    def __init__(self, key: bytes, *, clock: Callable[[], int] = epoch_ms) -> None:
        self.authority = AuthorityIssuer(key, clock=clock)
        self._key, self._clock = key, clock

    def sign(self, payload: dict[str, Any]) -> str:
        return hmac.new(self._key, canonical(payload), hashlib.sha256).hexdigest()

    def execute(self, proof: AuthorityProof, intent: RunIntent, lease_id: str,
                trace_id: str, policy_generation: str) -> ExecutionEnvelope:
        self.authority.verify(proof)
        payload = dict(version="checkpoint-execution-v1", purpose="execute", leaseId=lease_id,
                       traceId=trace_id, intent=intent.model_dump(by_alias=True),
                       policyGeneration=policy_generation,
                       proof=ScopeProof.from_proof(proof).model_dump(by_alias=True))
        return ExecutionEnvelope.model_validate(payload | {"signature": self.sign(payload)})

    def delete(self, proof: AuthorityProof) -> DeletionEnvelope:
        self.authority.verify(proof)
        payload = dict(version="checkpoint-deletion-v1", purpose="delete",
                       proof=ScopeProof.from_proof(proof).model_dump(by_alias=True))
        return DeletionEnvelope.model_validate(payload | {"signature": self.sign(payload)})

    def _verify(self, envelope: ExecutionEnvelope | DeletionEnvelope) -> AuthorityProof:
        payload = envelope.model_dump(by_alias=True, exclude={"signature"})
        if not hmac.compare_digest(self.sign(payload), envelope.signature):
            raise CheckpointError("unauthorized")
        self.authority.verify(envelope.proof.as_proof())
        return envelope.proof.as_proof()

    def verify_execution(self, envelope: ExecutionEnvelope) -> AuthorityProof:
        if type(envelope) is not ExecutionEnvelope:
            raise CheckpointError("unauthorized")
        return self._verify(ExecutionEnvelope.model_validate(envelope))

    def verify_deletion(self, envelope: DeletionEnvelope) -> AuthorityProof:
        if type(envelope) is not DeletionEnvelope:
            raise CheckpointError("unauthorized")
        return self._verify(DeletionEnvelope.model_validate(envelope))

    def receipt(self, execution: ExecutionEnvelope, run_id: str, thread_id: str,
                started_at: int, deadline_at: int, attempt_usage: BudgetUsage,
                usage: BudgetUsage, result: ChatResult) -> ResultReceipt:
        self.verify_execution(execution)
        payload = dict(version="checkpoint-receipt-v1", runId=run_id, threadId=thread_id,
                       leaseId=execution.lease_id, traceId=execution.trace_id,
                       bindingDigest=binding_digest(execution.proof.binding),
                       sessionRevision=execution.proof.binding.session_revision,
                       intent=execution.intent.model_dump(by_alias=True), startedAt=started_at,
                       deadlineAt=deadline_at, attemptUsage=attempt_usage.model_dump(by_alias=True),
                       usage=usage.model_dump(by_alias=True), resultDigest=result_digest(result))
        return ResultReceipt.model_validate(payload | {"signature": self.sign(payload)})
