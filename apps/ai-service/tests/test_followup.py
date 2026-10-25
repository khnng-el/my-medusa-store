"""vi-followup-v1: follow-ups on the products Medusa recorded as shown."""

import pytest
from test_graph import make_runtime, plan, request_data, response

from medusa_ai.contracts import ConversationState, ShownProduct
from medusa_ai.followup import apply_followup, cheaper_budget, referenced

SHOWN = [ShownProduct.model_validate({"productId": f"p{i}", "amount": a, "currency": "USD"})
         for i, a in enumerate(["24.08", "6.25", "19.27", None, "15.65"], 1)]


@pytest.mark.parametrize(
    ("message", "ids"),
    [
        ("cái thứ 2 còn size L không", ["p2"]),
        ("cai thu hai con size L khong", ["p2"]),
        ("mẫu số 3 giá bao nhiêu", ["p3"]),
        ("cho xem sản phẩm đầu tiên", ["p1"]),
        ("cái cuối có màu khác không", ["p5"]),
        ("so sánh cái 1 và 3", ["p1", "p3"]),
        ("cái thứ 9", []),
        ("tìm 2 áo sơ mi nam", []),
        ("áo mới năm nay", []),
        ("cái này còn hàng không", []),
    ],
)
def test_references_to_shown_products(message, ids):
    assert referenced(message, SHOWN) == ids


def test_this_one_needs_exactly_one_shown_product_and_nothing_resolves_without_shown():
    assert referenced("cái này còn size M không", SHOWN[:1]) == ["p1"]
    assert referenced("cái thứ 2", []) == []


def test_cheaper_is_a_unit_budget_below_the_cheapest_shown_price_in_store_currency():
    assert cheaper_budget("có cái nào rẻ hơn không", SHOWN, "USD") == {
        "amount": "6.25", "currency": "USD", "operator": "lt", "scope": "unit"}
    assert cheaper_budget("re hon nua", SHOWN, "USD")["amount"] == "6.25"
    assert cheaper_budget("rẻ hơn", SHOWN, "VND") is None
    assert cheaper_budget("màu khác", SHOWN, "USD") is None


def test_apply_followup_reads_referenced_products_by_id_and_keeps_size():
    conditions = {"terms": ["áo sơ mi", "nam"], "attributes": {"size": ["L"]}, "maxBudget": None, "productIds": [], "limit": 5,
                  "alternatives": [{"terms": ["polo"], "attributes": {}}]}
    out = apply_followup(conditions, "cái thứ 2 còn size L không", SHOWN, "USD")
    assert out == {"terms": [], "attributes": {"size": ["L"]}, "maxBudget": None, "productIds": ["p2"], "limit": 5}
    assert apply_followup(conditions, "size L thì sao", SHOWN, "USD") is conditions


def test_state_carries_shown_and_omits_it_when_absent():
    state = ConversationState.model_validate({"conditions": None, "history": [],
                                              "shown": [{"productId": "p1", "amount": "1.5", "currency": "USD"}]})
    assert state.wire()["shown"][0]["productId"] == "p1"
    assert "shown" not in ConversationState.model_validate({"conditions": None, "history": []}).model_dump(by_alias=True)


async def test_coordinator_turns_a_clarification_about_a_shown_product_into_a_product_turn():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = request_data()
    request["message"] = "cái thứ 2 còn size L không"
    request["state"] = {"conditions": {"terms": ["áo sơ mi"], "attributes": {}, "maxBudget": None, "productIds": [], "limit": 5},
                        "history": [], "shown": [s.wire() for s in SHOWN]}
    asked = plan("clarify", clarification="Bạn hỏi sản phẩm nào?", conditionsUpdate={})
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(asked)]))
    assert out.branch == "product" and out.clarification is None
    assert out.conditions.product_ids == ["p2"] and out.conditions.terms == []
    vnd = [{**s.wire(), "currency": "VND"} for s in SHOWN]
    cheaper = {**request, "message": "có cái nào rẻ hơn không", "state": {**request["state"], "shown": vnd}}
    out = await coordinate(ChatRequest.model_validate(cheaper), make_runtime(steps=[response(plan(quantity=None, conditionsUpdate={}))]))
    assert out.conditions.max_budget.amount == "6.25" and out.conditions.max_budget.operator == "lt"


def test_dropping_conditions_after_an_empty_result():
    from medusa_ai.followup import relaxed

    conditions = {"terms": ["đầm"], "attributes": {"color": ["đỏ"], "size": ["M"]},
                  "maxBudget": {"amount": "10", "currency": "USD", "operator": "lte", "scope": "unit"}, "productIds": [], "limit": 5}
    assert relaxed("Bỏ điều kiện màu") == ["color"] and relaxed("mau nao cung duoc") == ["color"]
    assert relaxed("bỏ giới hạn giá và size nào cũng được") == ["size", "maxBudget"]
    out = apply_followup(conditions, "bỏ điều kiện màu", [], "USD")
    assert out["attributes"] == {"size": ["M"]} and out["maxBudget"] == conditions["maxBudget"]
    assert apply_followup(conditions, "giá nào cũng được", [], "USD")["maxBudget"] is None
    assert apply_followup(conditions, "đầm màu đỏ", [], "USD") is conditions


def test_other_sizes_of_a_shown_product_drop_the_size_condition():
    conditions = {"terms": ["áo sơ mi"], "attributes": {"size": ["M"]}, "maxBudget": None, "productIds": [], "limit": 5}
    out = apply_followup(conditions, "Cái thứ 1 còn size khác không?", SHOWN, "USD")
    assert out == {"terms": [], "attributes": {}, "maxBudget": None, "productIds": ["p1"], "limit": 5}


async def test_asking_about_the_focused_product_reads_it_by_id_and_asks_for_measures():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest
    from medusa_ai.shopping_help import SIZE_HINT

    request = request_data()
    request["message"] = "Mẫu này còn size nào?"
    request["state"] = {"conditions": None, "history": [], "shown": [SHOWN[0].wire()]}
    # As in the live UI: a new conversation, and the model asks back with an empty update.
    asked = plan("clarify", clarification="Bạn hỏi mẫu nào?", conditionsUpdate={})
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(asked)]))
    assert out.branch == "product" and out.conditions.product_ids == ["p1"] and out.notice == SIZE_HINT
    with_measures = {**request, "message": "Mẫu này cao 1m6 nặng 50kg mặc size nào?"}
    out = await coordinate(ChatRequest.model_validate(with_measures), make_runtime(steps=[response(asked)]))
    assert out.conditions.product_ids == ["p1"] and out.notice.startswith("Với cao 160 cm")
