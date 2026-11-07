"""vi-followup-v1: follow-ups on the products Medusa recorded as shown."""

import pytest
from test_graph import make_runtime, plan, request_data, response
from test_grounding import base_case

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


def shown_with(**traits):
    return [ShownProduct.model_validate({"productId": f"p{i}", "amount": "10", "currency": "USD", **t})
            for i, t in enumerate(traits.values(), 1)]


def test_similar_items_keep_kind_and_audience_rank_by_colour_and_leave_the_product_out():
    from medusa_ai.followup import related

    shown = shown_with(a={"kind": "ao-so-mi", "audience": "nam", "color": "xanh navy"}, b={"kind": "quan-jeans", "audience": "nu"})
    look = related("có mẫu nào tương tự không", shown)
    assert look["rule"] == "similar" and look["terms"] == ["áo sơ mi", "nam", "xanh navy"] and look["exclude"] == ["p1"]
    assert related("cái thứ 2 có mẫu nào giống không", shown)["terms"] == ["quần jeans", "nữ"]
    assert related("áo này còn size L không", shown) is None
    assert related("tương tự", shown_with(a={"audience": "nam"})) is None


def test_outfit_rule_pairs_tops_bottoms_and_dresses_by_audience():
    from medusa_ai.followup import related

    shown = shown_with(top_m={"kind": "ao-thun", "audience": "nam"}, top_f={"kind": "ao-kieu", "audience": "nu"},
                       jeans={"kind": "quan-jeans", "audience": "nu"}, dress={"kind": "dam", "audience": "nu"},
                       sari={"kind": "sari", "audience": "nu"})
    men = related("áo này mặc với quần gì", shown)
    assert men["rule"] == "outfit" and men["terms"] == ["quần", "nam"] and men["alternatives"] is None and men["exclude"] == []
    women = related("phối với cái thứ 2", shown)
    assert women["terms"] == ["nữ"] and [a["terms"] for a in women["alternatives"]] == [["quần"], ["chân váy"]]
    assert related("cái thứ 3 đi với áo gì", shown)["terms"] == ["áo", "nữ"]
    assert related("cái thứ 4 phối với gì", shown)["terms"] == ["áo khoác", "nữ"]
    assert related("cái thứ 5 phối với gì", shown) is None


async def test_coordinator_runs_a_similar_search_that_leaves_the_product_out():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest
    from medusa_ai.graph import run_chat

    shown = [{"productId": "p1", "amount": "10", "currency": "VND", "kind": "ao-so-mi", "audience": "nam"}]
    request = {**request_data(), "message": "có mẫu nào tương tự cái 1 không",
               "state": {"conditions": None, "history": [], "shown": shown}}
    asked = plan("clarify", clarification="Bạn muốn mẫu nào?", conditionsUpdate={})
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(asked)]))
    assert out.branch == "product" and out.exclude == ["p1"] and out.conditions.terms == ["áo sơ mi", "nam"]
    assert out.conditions.limit == 6 and out.notice.startswith("Mẫu tương tự: áo sơ mi nam")
    # In server mode the fast path reads this follow-up: no model call, quantity 1.
    ev = base_case()[0]
    runtime = make_runtime(steps=[], quotes=[{**ev["quotes"][0], "quantity": 1}], configuration_id="B2", tool_selection="server")
    result = await run_chat(request, runtime)
    assert result.usage.model_calls == 0
    assert "p1" not in result.product_ids and result.reply.startswith("Mẫu tương tự")
    assert ("coordinator", "rule", "similar") in [(s.agent, s.kind, s.name) for s in result.steps]


# 04/11/2026 self-test of the demo (docs/demo/agent-test-results.md): follow-ups that returned the wrong thing.
def test_cheaper_than_one_referenced_product_is_a_budget_below_that_product_not_the_product_itself():
    out = apply_followup({"terms": ["quần", "nam"], "attributes": {}, "maxBudget": None, "productIds": [], "limit": 5},
                         "rẻ hơn cái đầu", SHOWN, "USD")
    assert out["maxBudget"] == {"amount": "24.08", "currency": "USD", "operator": "lt", "scope": "unit"}
    assert out["terms"] == ["quần", "nam"] and not out["productIds"]
    assert cheaper_budget("cái thứ 3 có cái nào rẻ hơn không", SHOWN, "USD")["amount"] == "19.27"
    # Two products named, or a comparison: still read by id.
    both = {"terms": [], "attributes": {}, "maxBudget": None, "productIds": [], "limit": 5}
    assert apply_followup(both, "cái 1 và cái 3 cái nào rẻ hơn", SHOWN, "USD")["productIds"] == ["p1", "p3"]
    assert apply_followup(both, "so sánh cái 2 rẻ hơn cái 1", SHOWN, "USD")["productIds"] == ["p2", "p1"]


@pytest.mark.parametrize(
    ("message", "more"),
    [
        ("cho tôi xem váy khác", True),
        ("có mẫu khác không", True),
        ("xem thêm", True),
        ("còn mẫu nữa không", True),
        ("cho xem cái khác", True),
        ("màu khác", False),
        ("cái cuối có màu khác không", False),
        ("size khác", False),
        ("so sánh cái 1 và 2 khác nhau gì", False),
        ("áo sơ mi nam", False),
    ],
)
def test_asking_for_other_items_leaves_out_the_shown_ones(message, more):
    from medusa_ai.followup import more_from

    assert more_from(message, SHOWN) == ([s.product_id for s in SHOWN] if more else [])
    assert more_from(message, []) == []


def test_a_number_beyond_the_shown_products_is_reported_not_silently_dropped():
    from medusa_ai.followup import missing_references

    assert missing_references("so sánh cái 1 và cái 7", SHOWN) == [7]
    assert missing_references("cái thứ 9", SHOWN) == [9]
    assert missing_references("mẫu số 8 giá bao nhiêu", SHOWN) == [8]
    assert missing_references("cái thứ 2", SHOWN) == []
    assert missing_references("giao thứ 7 được không", SHOWN) == []
    assert missing_references("tìm 7 áo sơ mi nam", SHOWN) == []
    assert missing_references("cái thứ 9", []) == []


async def _coordinate(message, shown, plan_value):
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = request_data()
    request["message"] = message
    request["state"] = {"conditions": {"terms": ["áo sơ mi", "nam"], "attributes": {}, "maxBudget": None, "productIds": [], "limit": 5},
                        "history": [], "shown": [s.wire() for s in shown]}
    return await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(plan_value)]))


async def test_coordinator_says_which_numbers_do_not_exist_instead_of_answering_with_cai_1():
    out = await _coordinate("so sánh cái 1 và cái 7", SHOWN, plan(quantity=None, conditionsUpdate={}))
    assert out.branch == "clarify" and "cái 7" in out.clarification and "5 sản phẩm" in out.clarification


async def test_coordinator_leaves_the_shown_products_out_when_asked_for_others_and_widens_the_search():
    out = await _coordinate("cho tôi xem áo khác", SHOWN, plan(quantity=None, conditionsUpdate={}))
    assert out.branch == "product" and out.exclude == [s.product_id for s in SHOWN]
    assert out.conditions.limit >= len(SHOWN) + 3
