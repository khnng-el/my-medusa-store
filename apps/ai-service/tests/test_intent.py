"""vi-intent-v1 inside the Coordinator. The rule cases themselves are in ai-evals/cases/vi-intent-parity-v1.json
(test_intent_parity.py), shared with the TypeScript runtime."""

from test_graph import make_runtime, plan, request_data, response


async def test_coordinator_adds_the_dropped_gender_word_on_product_turns():
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    request = request_data()
    request["message"] = "tìm áo sơ mi nam kẻ caro"
    steps = [response(plan(conditionsUpdate={"terms": ["áo sơ mi"]}))] + demo_steps("product")[1:]
    result = await run_chat(request, make_runtime(steps=steps))
    assert result.next_state.conditions.terms == ["áo sơ mi", "nam"]


async def test_coordinator_drops_the_previous_kinds_colour_on_a_new_kind():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = request_data()
    request["message"] = "áo sơ mi nữ đi làm"
    request["state"]["conditions"] = {"terms": ["đầm nữ"], "attributes": {"color": ["đen"], "size": ["M"]}, "maxBudget": None,
                                      "productIds": [], "limit": 5}
    runtime = make_runtime(steps=[response(plan(quantity=None, conditionsUpdate={"terms": ["áo sơ mi"]}))])
    out = await coordinate(ChatRequest.model_validate(request), runtime)
    assert out.conditions.terms == ["áo sơ mi", "nữ", "công sở"] and out.conditions.attributes == {}


async def test_a_swapped_nam_is_still_the_audience_so_the_coordinator_keeps_it():
    from medusa_ai.intent import read_intent

    assert read_intent("ao so mi nma size M")["audience"] == "nam"
    assert read_intent("áo sơ mi anm")["audience"] == "nam"
    assert "audience" not in read_intent("ao so mi size M")
