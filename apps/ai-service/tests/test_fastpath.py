"""vi-fastpath-v1: first product requests the rules read completely skip the Coordinator model (demo server mode)."""

import pytest
from test_graph import make_runtime, request_data
from test_grounding import base_case

from medusa_ai.fastpath import fast_output


@pytest.mark.parametrize(
    ("message", "update"),
    [
        ("áo sơ mi nam", {"terms": ["nam", "áo sơ mi"]}),
        ("tìm áo sơ mi nam kẻ caro size M dưới 30 đô", {"terms": ["nam", "áo sơ mi"], "attributes": {"size": ["M"]},
         "maxBudget": {"amount": "30", "currency": "USD", "operator": "lt", "scope": "unit"}}),
        ("quần jeans nữ màu đen size 28", {"terms": ["nữ", "quần jeans"], "attributes": {"color": ["đen"], "size": ["28"]}}),
        ("cho mình xem đầm xanh navy không quá 25.5 usd", {"terms": ["đầm"], "attributes": {"color": ["xanh navy"]},
         "maxBudget": {"amount": "25.5", "currency": "USD", "operator": "lte", "scope": "unit"}}),
        ("áo sơ mi nam dưới 500k", {"terms": ["nam", "áo sơ mi"]}),
        ("có áo thun nữ trắng không", {"terms": ["nữ", "áo thun"], "attributes": {"color": ["trắng"]}}),
        ("áo thun nam rẻ nhất", {"terms": ["nam", "áo thun"]}),
        ("váy hoa đi tiệc", {"terms": ["váy"]}),
        ("quà cho bố: áo khoác", {"terms": ["nam", "áo khoác"]}),
    ],
)
def test_fully_read_requests(message, update):
    out = fast_output(message)
    assert out is not None and out["branch"] == "product" and out["conditionsUpdate"] == update


@pytest.mark.parametrize(
    "message",
    [
        "tìm 2 áo size M",  # a quantity
        "áo dưới 30",  # a budget without currency: the model asks
        "áo không màu đen",  # a negation
        "áo thun và quần jeans",  # two kinds
        "áo đen hoặc trắng",  # two colours
        "ao thun do",  # "do" may be đỏ or đó
        "quần áo nam",  # not a kind
        "áo sơ mi nam cho người cao 1m70 nặng 65kg",  # measures: size advice
        "áo sơ mi nam giống cái hôm trước",  # unknown words
        "đồ đẹp cho nam",  # no kind
        "chính sách đổi trả",  # policy
    ],
)
def test_anything_else_goes_to_the_model(message):
    assert fast_output(message) is None


async def test_a_fast_turn_has_no_model_call_and_still_runs_the_server_rules():
    from medusa_ai.graph import run_chat

    ev = base_case()[0]
    facts = [{**ev["facts"][0], "attributes": {"size": "M", "color": "đen"}}]
    quotes = [{**ev["quotes"][0], "quantity": 1}]
    runtime = make_runtime(steps=[], facts=facts, quotes=quotes, configuration_id="B2", tool_selection="server")
    result = await run_chat({**request_data(), "message": "quần jeans nữ màu đen size M"}, runtime)
    assert result.usage.model_calls == 0 and result.product_ids == ["p1"]
    kinds = [(s.agent, s.kind, s.name) for s in result.steps]
    assert kinds[0] == ("coordinator", "rule", "fast_path") and ("coordinator", "route", "product") in kinds
    assert result.next_state.conditions.wire()["attributes"] == {"color": ["đen"], "size": ["M"]}
    assert sorted(result.next_state.conditions.terms) == ["nữ", "quần jeans"]


async def test_the_model_still_plans_follow_ups_and_measured_configurations():
    from test_graph import plan, response

    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = {**request_data(), "message": "áo sơ mi nam"}
    model = make_runtime(steps=[response(plan(quantity=None, conditionsUpdate={"terms": ["áo sơ mi nam"]}))])
    assert (await coordinate(ChatRequest.model_validate(request), model)).conditions.terms == ["áo sơ mi nam"]
    later = {**request, "state": {"conditions": {"terms": ["đầm"], "attributes": {}, "maxBudget": None, "productIds": [],
                                                 "limit": 5}, "history": []}}
    server = make_runtime(steps=[response(plan(quantity=None, conditionsUpdate={"terms": ["áo sơ mi nam"]}))],
                          tool_selection="server")
    await coordinate(ChatRequest.model_validate(later), server)
    assert server.budget.summary().model_calls == 1
