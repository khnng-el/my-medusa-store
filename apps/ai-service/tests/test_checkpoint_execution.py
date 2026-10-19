import asyncio
import importlib
import importlib.util
import uuid

import pytest
from test_graph import make_runtime, request_data

from medusa_ai.checkpoints.authority import epoch_ms
from medusa_ai.checkpoints.contracts import (
    BudgetUsage,
    CheckpointError,
    ExecutionBinding,
    ResumeCheckpoint,
    RunIntent,
    RunLimits,
    RunView,
)
from medusa_ai.checkpoints.wire import ExecutionIssuer
from medusa_ai.contracts import ChatRequest


def implementation():
    assert importlib.util.find_spec("medusa_ai.checkpoints.execution") is not None, "Missing native execution"
    return importlib.import_module("medusa_ai.checkpoints.execution")


class MemoryExecutionStore:
    """Test storage boundary; graph, native saver and charge paths remain production code."""
    def __init__(self):
        self.run = None
        self.fence = 0
        self.native = None
        self.saved = []
        self.started = None

    async def open_run(self, proof, intent, limits=None):
        if not self.run:
            self.started = proof.issued_at
            self.run = RunView(thread_id=str(uuid.uuid4()), run_id=str(uuid.uuid4()), revision=0,
                               status="active", limits=limits or RunLimits(), usage=BudgetUsage(),
                               deadline_at=proof.expires_at, checkpoint_expires_at=proof.binding.session_expires_at,
                               latest_checkpoint_id=None)
        if self.run.status != "active":
            raise CheckpointError("closed")
        return self.run

    async def claim_execution(self, proof, run_id, revision):
        self.fence += 1
        c = importlib.import_module("medusa_ai.checkpoints.contracts")
        return c.ExecutionClaim(run=self.run, fence=self.fence, started_at=self.started,
                                lease_until=min(epoch_ms() + 2000, self.run.deadline_at))

    def check(self, fence):
        if self.fence != fence:
            raise CheckpointError("conflict")

    async def renew_execution(self, proof, run_id, fence):
        self.check(fence)
        return min(epoch_ms() + 2000, self.run.deadline_at)

    async def reserve_call(self, proof, run_id, revision, kind, *, fence=None):
        self.check(fence)
        fields = {"model": "model_calls", "tool": "tool_calls", "retry": "retries"}
        name = fields[kind]
        if getattr(self.run.usage, name) >= getattr(self.run.limits, name):
            raise CheckpointError("budget_exceeded")
        usage = BudgetUsage.model_validate(self.run.usage.model_dump() | {name: getattr(self.run.usage, name) + 1})
        self.run = self.run.model_copy(update={"usage": usage, "revision": self.run.revision + 1})
        return self.run

    async def save_native(self, proof, run_id, revision, progress, snapshot, *, fence):
        self.check(fence)
        identifier = str(uuid.uuid4())
        self.run = self.run.model_copy(update={"latest_checkpoint_id": identifier, "revision": self.run.revision + 1})
        self.native = snapshot
        self.saved.append(snapshot.model_dump())
        return ResumeCheckpoint(run=self.run, checkpoint_id=identifier, checkpoint_revision=self.run.revision, progress=progress)

    async def load_native(self, proof, run_id, *, fence):
        self.check(fence)
        return self.native

    async def close_run(self, proof, run_id, revision, status, *, fence):
        self.check(fence)
        self.run = self.run.model_copy(update={"status": status, "revision": self.run.revision + 1})
        return self.run


def execution_envelope():
    now = epoch_ms()
    issuer = ExecutionIssuer(b"a" * 32)
    binding = ExecutionBinding(session_id="session", owner_digest="a" * 64, sales_digest="b" * 64,
        session_revision=0, session_expires_at=now + 100000, configuration_id="B1",
        prompt_version="prompt_v1", runtime_version="runtime_v1")
    proof = issuer.authority.issue(binding, now + 20000)
    envelope = issuer.execute(proof, RunIntent(request_key="c" * 64, input_digest="d" * 64),
                              "lease", "py01_test", "pysnap_" + "e" * 64)
    return issuer, envelope


@pytest.mark.parametrize("branch,models,tools", [("clarify", 1, 0), ("policy", 3, 1), ("product", 4, 2), ("combined", 4, 3)])
async def test_native_graph_four_branches_persist_only_progress(branch, models, tools):
    execution = implementation()
    from medusa_ai.graph import run_chat
    store = MemoryExecutionStore()
    issuer, envelope = execution_envelope()
    checks = []
    async def fresh():
        checks.append(True)
    runtime = make_runtime(branch)
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh)
    runtime.execution, runtime.budget = native, native.budget
    try:
        result = await run_chat(request_data(), runtime)
        assert (result.usage.model_calls, result.usage.tool_calls) == (models, tools)
        assert store.run.status == "completed"
        assert len(checks) >= models + tools + 1
        import json
        persisted = json.dumps(store.saved, ensure_ascii=False)
        for forbidden in ["Tìm áo", "500000", "capability", "Đổi trả", "history", "__pregel_runtime"]:
            assert forbidden not in persisted
    finally:
        await native.aclose()


async def test_native_ainvoke_none_after_cancel_refetches_policy_with_cumulative_budget():
    execution = implementation()
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps
    store = MemoryExecutionStore()
    issuer, envelope = execution_envelope()
    blocked = asyncio.Event()
    async def fresh():
        pass
    async def block(request):
        blocked.set()
        await asyncio.Future()
    first = make_runtime("policy", steps=[demo_steps("policy")[0], block])
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh)
    first.execution, first.budget = native, native.budget
    task = asyncio.create_task(run_chat(request_data(), first))
    await asyncio.wait_for(blocked.wait(), 2)
    task.cancel()
    with pytest.raises(asyncio.CancelledError):
        await task
    await native.aclose()
    assert store.run.usage.model_calls == 2
    second = make_runtime("policy", steps=demo_steps("policy")[1:])
    resumed = await execution.NativeExecution.create(store, issuer, envelope, fresh)
    second.execution, second.budget = resumed, resumed.budget
    try:
        result = await run_chat(request_data(), second)
        assert result.usage.model_calls == 4 and result.usage.tool_calls == 1
        assert result.usage.input_tokens is None
        assert result.usage.total_ms > 0
        assert resumed.resumed is True
        assert "hàng chưa dùng" in result.reply
    finally:
        await resumed.aclose()


async def test_authority_denied_before_any_storage_or_charge():
    execution = implementation()
    issuer, envelope = execution_envelope()
    store = MemoryExecutionStore()
    async def deny():
        from medusa_ai.errors import AiError
        raise AiError("auth")
    with pytest.raises(Exception, match="auth"):
        await execution.NativeExecution.create(store, issuer, envelope, deny)
    assert store.run is None


async def test_legacy_async_reserve_and_recovery_never_truncates_query():
    implementation()
    from medusa_ai.checkpoints.safe_graph import recover_plan
    from medusa_ai.runtime import BudgetController
    budget = BudgetController()
    await budget.reserve("model")
    assert budget.model_calls == 1
    request = ChatRequest.model_validate(request_data() | {"message": "x" * 501})
    with pytest.raises(Exception, match="invalid_output"):
        await recover_plan("policy", request, make_runtime("policy"))


async def test_cold_product_recovery_refuses_when_remaining_budget_cannot_refetch():
    execution = implementation()
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps
    store = MemoryExecutionStore()
    issuer, envelope = execution_envelope()
    blocked = asyncio.Event()
    async def fresh():
        pass
    async def block(request):
        blocked.set()
        await asyncio.Future()
    first = make_runtime("product", steps=demo_steps("product")[:-1] + [block])
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh)
    first.execution, first.budget = native, native.budget
    task = asyncio.create_task(run_chat(request_data(), first))
    await asyncio.wait_for(blocked.wait(), 2)
    task.cancel()
    with pytest.raises(asyncio.CancelledError):
        await task
    await native.aclose()
    second = make_runtime("product")
    resumed = await execution.NativeExecution.create(store, issuer, envelope, fresh)
    second.execution, second.budget = resumed, resumed.budget
    try:
        with pytest.raises(Exception, match="budget_exceeded"):
            await run_chat(request_data(), second)
        assert store.run.usage.model_calls == 4
        assert store.run.usage.tool_calls == 2
        assert second.provider.requests == []
    finally:
        await resumed.aclose()


async def test_completed_but_uncommitted_run_cannot_be_restarted_as_new_budget():
    execution = implementation()
    from medusa_ai.graph import run_chat
    store = MemoryExecutionStore()
    issuer, envelope = execution_envelope()
    async def fresh():
        pass
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh)
    runtime = make_runtime("clarify", execution=native, budget=native.budget)
    await run_chat(request_data(), runtime)
    await native.aclose()
    with pytest.raises(Exception, match="auth"):
        await execution.NativeExecution.create(store, issuer, envelope, fresh)
    assert store.run.usage.model_calls == 1


async def test_receipt_expiry_maps_to_safe_ai_error_after_close():
    execution = implementation()
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat
    store = MemoryExecutionStore()
    issuer, envelope = execution_envelope()
    async def fresh():
        pass
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh)
    runtime = make_runtime("clarify", execution=native, budget=native.budget)
    result = await run_chat(request_data(), runtime)
    await native.aclose()
    issuer.authority._clock = lambda: envelope.proof.expires_at
    with pytest.raises(AiError, match="auth"):
        await native.response(result)


async def test_lost_fence_refuses_dispatch_and_heartbeat_is_cleaned():
    execution = implementation()
    store = MemoryExecutionStore()
    issuer, envelope = execution_envelope()
    async def fresh():
        pass
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh)
    store.fence += 1
    try:
        with pytest.raises(Exception, match="auth"):
            await native.budget.reserve("model")
        assert store.run.usage.model_calls == 0
    finally:
        await native.aclose()
    assert native.heartbeat.done()


async def test_native_retry_uses_same_cumulative_model_limit():
    execution = implementation()
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps
    store = MemoryExecutionStore()
    issuer, envelope = execution_envelope()
    async def fresh():
        pass
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh)
    runtime = make_runtime("product", steps=[AiError("rate_limit")] + demo_steps("product"), execution=native, budget=native.budget)
    try:
        with pytest.raises(AiError, match="budget_exceeded"):
            await run_chat(request_data(), runtime)
        assert store.run.usage.model_calls == 4 and store.run.usage.retries == 1
    finally:
        await native.aclose()
