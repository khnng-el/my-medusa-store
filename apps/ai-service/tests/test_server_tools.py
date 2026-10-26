"""Server tool selection (demo deployment): same tools and checks as the specialists, fewer model calls."""

from pathlib import Path

import pytest
from test_graph import make_runtime, plan, request_data, response
from test_grounding import base_case
from test_production import env_data

from medusa_ai.errors import AiError
from medusa_ai.testing import demo_steps


def server_runtime(branch, configuration="B2", **kwargs):
    steps = demo_steps(branch)
    # Only the Coordinator (and Support's final answer, and B1's Advisor) still call the model.
    kept = {"clarify": [0], "product": [0], "policy": [0, 2], "combined": [0]}[branch]
    if configuration == "B1" and branch in {"product", "combined"}:
        kept = [0, len(steps) - 1]
    return make_runtime(branch, steps=[steps[i] for i in kept], configuration_id=configuration,
                        tool_selection="server", **kwargs)


@pytest.mark.parametrize(
    "branch,model_calls,tool_calls",
    [("clarify", 1, 0), ("product", 1, 2), ("policy", 2, 1), ("combined", 1, 3)],
)
async def test_b2_with_server_tools_needs_one_model_call_per_product_turn(branch, model_calls, tool_calls):
    from medusa_ai.graph import run_chat

    result = await run_chat(request_data(), server_runtime(branch))
    assert (result.usage.model_calls, result.usage.tool_calls) == (model_calls, tool_calls)
    if branch in {"product", "combined"}:
        assert result.product_ids
    if branch in {"policy", "combined"}:
        assert result.citations


async def test_b1_keeps_its_advisor_call_with_server_tools():
    from medusa_ai.graph import run_chat

    result = await run_chat(request_data(), server_runtime("product", "B1"))
    assert result.usage.model_calls == 2 and result.product_ids


async def test_server_tools_give_the_same_answer_as_the_product_agent():
    from medusa_ai.graph import run_chat

    agent = await run_chat(request_data(), make_runtime("product", steps=demo_steps("product")[:-1], configuration_id="B2"))
    server = await run_chat(request_data(), server_runtime("product"))
    assert (server.reply, server.product_ids) == (agent.reply, agent.product_ids)


async def test_explicit_ids_are_read_with_catalog_get_and_bad_tool_results_still_fail():
    from medusa_ai.graph import run_chat

    ev = base_case()[0]
    request = request_data()
    ids_plan = plan(conditionsUpdate={"productIds": [ev["facts"][0]["productId"]]})
    runtime = make_runtime(steps=[response(ids_plan)], configuration_id="B2", tool_selection="server")
    result = await run_chat(request, runtime)
    assert result.product_ids == [ev["facts"][0]["productId"]]
    assert [t.get("tool") for t in runtime.trace if t.get("stage") == "tool"] == ["catalog_get", "commerce_quote"]
    foreign = make_runtime(steps=[response(plan())], configuration_id="B2", tool_selection="server")
    foreign.catalog.facts[0]["productId"] = "foreign"
    foreign.catalog.facts[0]["variantIds"] = ["x"]
    request["state"]["conditions"] = {"terms": [], "attributes": {}, "maxBudget": None, "productIds": ["p1"], "limit": 5}
    with pytest.raises(AiError, match="invalid_output"):
        await run_chat(request, foreign)


def test_variants_are_spread_across_products_up_to_twenty():
    from medusa_ai.agents.product import spread_variants
    from medusa_ai.contracts import ProductFact

    evidence = {"sourceId": "s", "version": "v", "observedAt": "2026-01-01T00:00:00.000Z", "demo": True}
    facts = [ProductFact.model_validate({"productId": f"p{i}", "variantIds": [f"p{i}v{j}" for j in range(6)], "title": "t",
                                         "attributes": {}, "evidence": evidence}) for i in range(5)]
    chosen = spread_variants(facts)
    assert len(chosen) == 20 and chosen[:5] == ["p0v0", "p1v0", "p2v0", "p3v0", "p4v0"]
    assert spread_variants([]) == []


def test_tool_selection_setting_is_fail_closed():
    from medusa_ai.production import ProductionConfig

    env = env_data(Path("/tmp/policy.json"))
    assert ProductionConfig.load(env).tool_selection == "model"
    assert ProductionConfig.load({**env, "AI_PYTHON_TOOL_SELECTION": "server"}).tool_selection == "server"
    for bad in ["", "Server", "auto"]:
        with pytest.raises(AiError, match="configuration"):
            ProductionConfig.load({**env, "AI_PYTHON_TOOL_SELECTION": bad})


async def test_steps_show_route_rules_tools_and_composer_with_whole_milliseconds():
    from medusa_ai.graph import run_chat

    request = {**request_data(), "message": "tìm 2 áo nam size M"}
    result = await run_chat(request, server_runtime("product"))
    kinds = [(s.agent, s.kind, s.name) for s in result.steps]
    assert kinds[0] == ("coordinator", "model", None)
    assert ("coordinator", "rule", "keep_words") in kinds and ("coordinator", "route", "product") in kinds
    assert [k for k in kinds if k[1] == "tool"] == [("product", "tool", "catalog_search"), ("product", "tool", "commerce_quote")]
    assert kinds[-1] == ("compose", "compose", "selected")
    assert all(isinstance(s.ms, int) for s in result.steps)
    assert "steps" in result.wire() and "steps" not in result.model_copy(update={"steps": None}).wire()


async def test_server_tools_put_products_with_an_available_size_first():
    from medusa_ai.agents.product import in_stock_first
    from medusa_ai.contracts import ProductFact, VariantQuote
    from medusa_ai.graph import run_chat

    ev = base_case()[0]
    quote = ev["quotes"][0]
    facts = [{**ev["facts"][0], "productId": p, "variantIds": [f"{p}a", f"{p}b"]} for p in ("p1", "p2", "p3")]
    quotes = [{**quote, "productId": p, "variantId": f"{p}{s}", "availability": a}
              for p, s, a in [("p1", "a", "unavailable"), ("p1", "b", "unavailable"), ("p2", "a", "unavailable"),
                              ("p2", "b", "available"), ("p3", "a", "unknown"), ("p3", "b", "unknown")]]
    ordered, picked = in_stock_first([ProductFact.model_validate(f) for f in facts], [VariantQuote.model_validate(q) for q in quotes])
    assert [f.product_id for f in ordered] == ["p2", "p1", "p3"] and picked[0].variant_id == "p2b"
    runtime = make_runtime(steps=[response(plan(conditionsUpdate={"terms": ["ao"]}))], facts=facts, quotes=quotes,
                           configuration_id="B2", tool_selection="server")
    result = await run_chat(request_data(), runtime)
    first = result.reply.split("\n\n")[0]
    assert result.product_ids[0] == "p2" and "đủ số lượng" in first
