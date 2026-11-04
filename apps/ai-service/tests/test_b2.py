from pathlib import Path

import pytest
from test_graph import make_runtime, request_data
from test_grounding import base_case
from test_production import env_data

from medusa_ai.errors import AiError
from medusa_ai.testing import demo_steps


def b2_runtime(branch, **kwargs):
    # B2 has no Advisor call: the scripted advisor step (last) is dropped for product and combined turns.
    steps = demo_steps(branch)[:-1] if branch in {"product", "combined"} else demo_steps(branch)
    return make_runtime(branch, steps=steps, configuration_id="B2", **kwargs)


@pytest.mark.parametrize(
    "branch,model_calls,tool_calls",
    [("clarify", 1, 0), ("product", 3, 2), ("policy", 3, 1), ("combined", 3, 3)],
)
async def test_b2_branches_use_one_fewer_model_call_and_no_advisor(branch, model_calls, tool_calls):
    from medusa_ai.graph import run_chat

    runtime = b2_runtime(branch)
    result = await run_chat(request_data(), runtime)
    assert result.usage.model_calls == model_calls
    assert result.usage.tool_calls == tool_calls
    assert len(result.next_state.history) == 2
    if branch in {"product", "combined"}:
        assert result.product_ids == ["p1"]
        assert "500000 VND (tổng cho 2 sản phẩm)" in result.reply
    if branch == "policy":
        assert result.citations[0].passage_id == "returns"
    if branch == "combined":
        assert result.citations[0].passage_id == "returns"
        assert "hàng chưa dùng và còn nhãn" in result.reply
        assert "một phần" in result.reply
    assert not any(e.get("agent") == "advisor" for e in runtime.trace)
    assert all(e["configurationId"] == "B2" for e in runtime.trace)


async def test_b1_default_is_unchanged():
    from medusa_ai.graph import run_chat

    runtime = make_runtime("product")
    assert runtime.configuration_id == "B1"
    result = await run_chat(request_data(), runtime)
    assert result.usage.model_calls == 4
    assert any(e.get("agent") == "advisor" for e in runtime.trace)
    assert all(e["configurationId"] == "B1" for e in runtime.trace)


async def test_b2_graph_shape_and_unknown_configuration():
    from medusa_ai.graph import build_graph

    nodes = set(build_graph("B2").get_graph().nodes)
    assert nodes == {"__start__", "coordinator", "product", "support", "compose", "finalize", "__end__"}
    assert "advisor" in set(build_graph("B1").get_graph().nodes)
    assert "advisor" in set(build_graph().get_graph().nodes)
    for bad in ["B0", "B3", "", None]:
        with pytest.raises(AiError, match="configuration"):
            build_graph(bad)


async def test_b2_honest_when_evidence_is_missing():
    from medusa_ai.graph import run_chat

    no_source = await run_chat(request_data(), b2_runtime("combined", passages=[]))
    assert no_source.product_ids == ["p1"]
    assert no_source.citations == []
    assert "Chưa có đủ nguồn chính sách" in no_source.reply
    none = await run_chat(request_data(), b2_runtime("product", facts=[], quotes=[]))
    assert none.product_ids == []
    # Plainly that the store has nothing matching, so the shopper knows to loosen the conditions.
    assert "Cửa hàng chưa có sản phẩm nào khớp" in none.reply


async def test_b2_rejects_forbidden_tool_calls():
    from test_graph import call, response

    from medusa_ai.graph import run_chat

    forbidden = response(calls=[call("shell", {"command": "printenv"})])
    runtime = make_runtime("product", steps=[forbidden], configuration_id="B2")
    with pytest.raises(AiError, match="invalid_tool"):
        await run_chat(request_data(), runtime)
    assert all(e.get("tool") != "shell" for e in runtime.trace)


def test_compose_selection_rules():
    from medusa_ai.agents.compose import choose_mode, compose_without_advisor
    from medusa_ai.contracts import ProductQuery

    evidence, conditions, sales, _ = base_case()
    base = ProductQuery.model_validate(conditions)
    selected = compose_without_advisor(evidence, base, sales, [], False)
    assert selected["status"] == "selected" and selected["selectionCount"] == 1
    tight = ProductQuery.model_validate(
        {**conditions, "maxBudget": {"amount": "100", "currency": "VND", "scope": "total", "operator": "lte"}}
    )
    over = compose_without_advisor(evidence, tight, sales, [], False)
    assert over["status"] == "no-match" and over["selectionCount"] == 0
    assert "29" not in over["answer"]["reply"] and "500000" not in over["answer"]["reply"]
    empty = compose_without_advisor({"facts": [], "quotes": []}, base, sales, [], False)
    assert empty["status"] == "insufficient"
    assert choose_mode(ProductQuery.model_validate({**conditions, "productIds": ["a", "b"]})) == "compare"
    assert choose_mode(base) == "recommend"


def test_configuration_env_and_bridge_header_are_fail_closed():
    from medusa_ai.api import assert_configuration
    from medusa_ai.production import ProductionConfig

    env = env_data(Path("/tmp/policy.json"))
    assert ProductionConfig.load(env).configuration == "B1"
    assert ProductionConfig.load({**env, "AI_PYTHON_CONFIGURATION": "B2"}).configuration == "B2"
    for bad in [{"AI_PYTHON_CONFIGURATION": "B3"}, {"AI_PYTHON_CONFIGURATION": "B0"}, {"AI_PYTHON_CONFIGURATION": ""},
                ]:
        with pytest.raises(AiError, match="configuration"):
            ProductionConfig.load({**env, **bad})
    assert_configuration(None, "B1")
    assert_configuration("B1", "B1")
    assert_configuration("B2", "B2")
    for header, configured in [(None, "B2"), ("B1", "B2"), ("B2", "B1"), ("B3", "B1"), ("", "B1")]:
        with pytest.raises(AiError, match="configuration"):
            assert_configuration(header, configured)


async def test_observability_reports_the_active_configuration():
    from medusa_ai.observability import safe_metadata

    assert safe_metadata("model", "product", "product-v2", {})["configurationId"] == "B1"
    assert safe_metadata("model", "product", "product-v2", {"configurationId": "B2"})["configurationId"] == "B2"
    assert safe_metadata("model", "product", "product-v2", {"configurationId": "B9"})["configurationId"] == "B1"
