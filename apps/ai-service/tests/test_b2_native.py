import json

import pytest
from test_b2 import b2_runtime
from test_checkpoint_execution import MemoryExecutionStore, implementation
from test_graph import make_runtime, request_data

from medusa_ai.checkpoints.authority import epoch_ms
from medusa_ai.checkpoints.contracts import ExecutionBinding, RunIntent
from medusa_ai.checkpoints.wire import ExecutionIssuer
from medusa_ai.errors import AiError
from medusa_ai.testing import demo_steps


def envelope_for(configuration):
    now = epoch_ms()
    issuer = ExecutionIssuer(b"a" * 32)
    binding = ExecutionBinding(
        session_id="session", owner_digest="a" * 64, sales_digest="b" * 64, session_revision=0,
        session_expires_at=now + 100000, configuration_id=configuration, prompt_version="prompt_v1",
        runtime_version="runtime_v1",
    )
    proof = issuer.authority.issue(binding, now + 20000)
    return issuer, issuer.execute(proof, RunIntent(request_key="c" * 64, input_digest="d" * 64),
                                  "lease", "py01_test", "pysnap_" + "e" * 64)


async def fresh():
    return None


@pytest.mark.parametrize("branch,models,tools", [("clarify", 1, 0), ("policy", 3, 1), ("product", 3, 2), ("combined", 3, 3)])
async def test_native_b2_branches_persist_only_progress(branch, models, tools):
    execution = implementation()
    from medusa_ai.graph import run_chat

    store = MemoryExecutionStore()
    issuer, envelope = envelope_for("B2")
    runtime = b2_runtime(branch)
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh, configuration="B2")
    runtime.execution, runtime.budget = native, native.budget
    try:
        result = await run_chat(request_data(), runtime)
        assert (result.usage.model_calls, result.usage.tool_calls) == (models, tools)
        assert store.run.status == "completed"
        if branch in {"product", "combined"}:
            assert result.product_ids == ["p1"]
        if branch == "combined":
            assert "một phần" in result.reply and result.citations[0].passage_id == "returns"
        assert not any(e.get("agent") == "advisor" for e in runtime.trace)
        assert all(e["configurationId"] == "B2" for e in runtime.trace)
        persisted = json.dumps(store.saved, ensure_ascii=False)
        for forbidden in ["Tìm áo", "500000", "capability", "Đổi trả", "history", "__pregel_runtime"]:
            assert forbidden not in persisted
    finally:
        await native.aclose()


async def test_native_b1_is_unchanged_and_still_uses_the_advisor():
    execution = implementation()
    from medusa_ai.graph import run_chat

    store = MemoryExecutionStore()
    issuer, envelope = envelope_for("B1")
    runtime = make_runtime("product")
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh, configuration="B1")
    runtime.execution, runtime.budget = native, native.budget
    try:
        result = await run_chat(request_data(), runtime)
        assert result.usage.model_calls == 4
        assert any(e.get("agent") == "advisor" for e in runtime.trace)
    finally:
        await native.aclose()


async def test_native_b2_policy_resume_keeps_cumulative_budget():
    import asyncio

    execution = implementation()
    from medusa_ai.graph import run_chat

    store = MemoryExecutionStore()
    issuer, envelope = envelope_for("B2")
    blocked = asyncio.Event()

    async def block(request):
        blocked.set()
        await asyncio.Future()

    first = make_runtime("policy", steps=[demo_steps("policy")[0], block], configuration_id="B2")
    native = await execution.NativeExecution.create(store, issuer, envelope, fresh, configuration="B2")
    first.execution, first.budget = native, native.budget
    task = asyncio.create_task(run_chat(request_data(), first))
    await asyncio.wait_for(blocked.wait(), 2)
    task.cancel()
    with pytest.raises(asyncio.CancelledError):
        await task
    await native.aclose()
    assert store.run.usage.model_calls == 2
    second = make_runtime("policy", steps=demo_steps("policy")[1:], configuration_id="B2")
    resumed = await execution.NativeExecution.create(store, issuer, envelope, fresh, configuration="B2")
    second.execution, second.budget = resumed, resumed.budget
    try:
        result = await run_chat(request_data(), second)
        assert result.usage.model_calls == 4 and resumed.resumed is True
        assert "hàng chưa dùng" in result.reply
    finally:
        await resumed.aclose()


@pytest.mark.parametrize("signed,expected", [("B1", "B2"), ("B2", "B1")])
async def test_binding_configuration_must_match_before_any_storage(signed, expected):
    execution = implementation()
    store = MemoryExecutionStore()
    issuer, envelope = envelope_for(signed)
    with pytest.raises(AiError, match="configuration"):
        await execution.NativeExecution.create(store, issuer, envelope, fresh, configuration=expected)
    assert store.run is None


def test_runtime_fingerprint_separates_b2_from_b1_without_changing_b1_inputs():
    from medusa_ai.checkpoints.fingerprint import runtime_fingerprint

    base = {"AI_PROVIDER": "deepseek", "AI_MODEL": "deepseek-flash"}
    b1 = runtime_fingerprint(base)
    assert runtime_fingerprint({**base, "AI_PYTHON_CONFIGURATION": "B1"}) == b1
    b2 = runtime_fingerprint({**base, "AI_PYTHON_CONFIGURATION": "B2"})
    assert b2 != b1 and b2.startswith("py_rt_")


def test_b2_with_native_checkpoints_is_now_a_supported_configuration():
    from pathlib import Path

    from test_production import env_data

    from medusa_ai.production import ProductionConfig

    env = {**env_data(Path("/tmp/policy.json")), "AI_PYTHON_CONFIGURATION": "B2", "AI_PYTHON_CHECKPOINT_MODE": "postgres"}
    assert ProductionConfig.load(env).configuration == "B2"
