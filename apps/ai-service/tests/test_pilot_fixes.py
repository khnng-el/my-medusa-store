"""Pilot fixes ported from TypeScript (22/10/2026): null placeholders, one JSON fence, multi-product alternatives."""

import json

import pytest
from test_graph import make_runtime, plan, request_data, response

from medusa_ai.agents.coordinator import normalize_coordinator_output
from medusa_ai.contracts import ProductQuery, query_branches
from medusa_ai.errors import AiError
from medusa_ai.grounding import eligible
from medusa_ai.prompts import PROMPT_VERSIONS, PROMPTS
from medusa_ai.runtime import unwrap_json_fence


def test_prompts_match_the_versions_measured_in_the_pilot():
    assert PROMPT_VERSIONS["coordinator"] == "coordinator-v4" and PROMPT_VERSIONS["product"] == "product-v3"
    assert "alternatives" in PROMPTS["coordinator"] and '{"color":["xanh"]}' in PROMPTS["coordinator"]


def test_null_placeholders_mean_no_change_but_max_budget_null_still_removes():
    raw = {**plan(), "conditionsUpdate": {"terms": ["ao"], "attributes": None, "productIds": None, "limit": None,
                                          "alternatives": None, "maxBudget": None, "unknown": None}}
    out = normalize_coordinator_output(raw)
    assert out["conditionsUpdate"] == {"terms": ["ao"], "maxBudget": None, "unknown": None}
    policy = normalize_coordinator_output({**plan("policy"), "conditionsUpdate": None, "resetConditions": None})
    assert policy["conditionsUpdate"] == {} and policy["resetConditions"] is False


async def test_policy_turn_after_a_product_turn_accepts_an_all_null_update():
    """Live UI 24/10: the model filled every update key with null (maxBudget too) on a policy turn."""
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    all_null = dict.fromkeys(["terms", "attributes", "alternatives", "maxBudget", "productIds", "limit"])
    request = request_data()
    request["state"]["conditions"] = {"terms": ["đầm"], "attributes": {"color": ["đen"]}, "maxBudget": None,
                                      "productIds": [], "limit": 5}
    steps = [response(plan("policy", conditionsUpdate=all_null))] + demo_steps("policy")[1:]
    result = await run_chat(request, make_runtime("policy", steps=steps))
    assert result.citations and result.next_state.conditions.terms == ["đầm"]
    with pytest.raises(AiError, match="invalid_output"):
        await run_chat(request_data(), make_runtime("policy", steps=[response(plan("policy", conditionsUpdate={"terms": ["ao"]}))]))


def test_one_fence_is_accepted_and_nothing_looser():
    assert unwrap_json_fence('```json\n{"a":1}\n```') == '{"a":1}'
    assert unwrap_json_fence('```\n{"a":1}\n```') == '{"a":1}'
    for bad in ['Kết quả:\n{"a":1}', '```json\n{"a":1}\n``` thêm', '```json\n```json\n{"a":1}\n```\n```']:
        assert unwrap_json_fence(bad) == bad
    assert unwrap_json_fence(None) is None


async def test_a_fenced_coordinator_reply_with_nulls_is_routed():
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    raw = {**plan(), "conditionsUpdate": {"terms": ["ao"], "attributes": {"size": ["M"]}, "limit": None, "productIds": None}}
    fenced = response()
    fenced["content"] = "```json\n" + json.dumps(raw, ensure_ascii=False) + "\n```"
    steps = demo_steps("product")
    steps[0] = fenced
    result = await run_chat(request_data(), make_runtime(steps=steps))
    assert result.product_ids


def base(**extra):
    return ProductQuery.model_validate({"terms": [], "attributes": {}, "maxBudget": None, "productIds": [], "limit": 5, **extra})


def test_alternatives_shape_and_branches():
    q = base(alternatives=[{"terms": ["túi"], "attributes": {"color": ["nâu"]}}, {"terms": ["balo"], "attributes": {}}])
    assert query_branches(q) == [(["túi"], {"color": ["nâu"]}), (["balo"], {})]
    assert "alternatives" not in base(terms=["áo"]).wire()
    for bad in [[], [{"terms": [], "attributes": {}}], [{"terms": ["a"], "attributes": {}}] * 4,
                [{"terms": ["a"], "attributes": {"constructor": ["x"]}}]]:
        with pytest.raises(ValueError):
            base(alternatives=bad)
    # A checkpoint round trip (model_dump writes alternatives=None) must load and keep the wire form without the key.
    restored = ProductQuery.model_validate(base(terms=["áo"], quantity=1).model_dump())
    assert restored.alternatives is None and "alternatives" not in restored.wire()
    # Native checkpoints return results through model_dump(by_alias=True); Medusa has no null for alternatives.
    assert "alternatives" not in base(terms=["áo"]).model_dump(by_alias=True)
    two = base(alternatives=[{"terms": ["a"], "attributes": {}}, {"terms": ["b"], "attributes": {}}])
    assert len(two.model_dump(by_alias=True)["alternatives"]) == 2


def test_eligibility_accepts_a_fact_matching_any_alternative():
    from medusa_ai.contracts import ProductFact, VariantQuote

    evidence = {"sourceId": "s", "version": "v", "observedAt": "2026-01-01T00:00:00.000Z", "demo": True}
    fact = ProductFact.model_validate({"productId": "p", "variantIds": ["v"], "title": "t", "attributes": {"color": "trắng"}, "evidence": evidence})
    quote = VariantQuote.model_validate({"productId": "p", "variantId": "v", "amount": "10", "currency": "USD", "quantity": 1,
                                         "availability": "available", "evidence": evidence})
    q = base(alternatives=[{"terms": ["a"], "attributes": {"color": ["đen"]}}, {"terms": ["b"], "attributes": {"color": ["trắng"]}}])
    assert eligible(fact, quote, q)
    other = fact.model_copy(update={"attributes": {"color": "đỏ"}})
    assert not eligible(other, quote, q)


def test_a_general_attribute_value_matches_a_more_specific_one_only():
    from medusa_ai.grounding import attribute_matches

    assert attribute_matches("xanh", "xanh navy") and attribute_matches("Xanh dương", "xanh duong")
    assert not attribute_matches("xanh navy", "xanh") and not attribute_matches("x", "xl")
    assert not attribute_matches("xan", "xanh navy") and not attribute_matches("", "đen")


async def test_coordinator_keeps_alternatives_across_turns_and_clears_them_with_an_empty_list():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    two = {**plan(), "conditionsUpdate": {"alternatives": [{"terms": ["túi"], "attributes": {}}, {"terms": ["balo"], "attributes": {}}]}}
    runtime = make_runtime(steps=[response(two)])
    first = await coordinate(ChatRequest.model_validate(request_data()), runtime)
    assert first.conditions is not None and len(first.conditions.alternatives or []) == 2
    later = request_data()
    later["state"] = {"conditions": first.conditions.wire(), "history": []}
    budget = {**plan(), "conditionsUpdate": {"maxBudget": {"amount": "50", "currency": "VND", "operator": "lte", "scope": "unit"}}}
    kept = await coordinate(ChatRequest.model_validate(later), make_runtime(steps=[response(budget)]))
    assert kept.conditions is not None and len(kept.conditions.alternatives or []) == 2
    cleared_plan = {**plan(), "conditionsUpdate": {"alternatives": [], "terms": ["áo"]}}
    cleared = await coordinate(ChatRequest.model_validate(later), make_runtime(steps=[response(cleared_plan)]))
    assert cleared.conditions is not None and cleared.conditions.alternatives is None
    with pytest.raises(AiError):
        await coordinate(ChatRequest.model_validate(request_data()),
                         make_runtime(steps=[response({**plan(), "conditionsUpdate": {"alternatives": []}})]))
