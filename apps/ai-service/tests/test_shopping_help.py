"""vi-clarify-v1 (asking back on vague requests) and vi-size-chart-v1 (size advice from height/weight)."""

import pytest
from test_graph import make_runtime, plan, request_data, response

from medusa_ai.shopping_help import (
    CLARIFY_TEXT,
    body_measure,
    is_vague,
    letter_size,
    size_advice,
    waist_size,
)


@pytest.mark.parametrize(
    ("message", "measures"),
    [
        ("tôi cao 1m70 nặng 65kg", (170, 65)),
        ("1m7 65 ký", (170, 65)),
        ("cao 1m65, nặng 52 kg", (165, 52)),
        ("1.6m 50kg", (160, 50)),
        ("toi cao 158cm nang 47", (158, 47)),
        ("nặng 70kg thì mặc size gì", (None, 70)),
        ("áo dưới 30 đô size 28", (None, None)),
        ("cao 3m nặng 500kg", (None, None)),
    ],
)
def test_body_measures(message, measures):
    assert body_measure(message) == measures


def test_size_chart():
    assert letter_size("nam", 170, 65) == "M" and letter_size("nam", 180, 90) == "XXL" and letter_size("nam", 160, None) == "S"
    assert letter_size("nu", 160, 50) == "M" and letter_size("nu", 148, 40) == "XS"
    assert waist_size("nam", 65) == "30" and waist_size("nu", 50) == "28" and waist_size("nam", None) is None


def test_size_advice_filters_only_when_audience_and_kind_group_are_known():
    shirt = size_advice("áo sơ mi nam cao 1m70 nặng 65kg", {"terms": ["áo sơ mi"]})
    assert shirt["size"] == "M" and shirt["kinds_known"] and "nam: áo size M, quần size 30" in shirt["text"]
    jeans = size_advice("quần jeans nữ 1m6 50kg", {"terms": ["quần jeans"]})
    assert jeans["size"] == "28"
    both = size_advice("cao 1m7 nặng 65kg mặc size gì", None)
    assert both["size"] is None and not both["kinds_known"] and "nam:" in both["text"] and "nữ:" in both["text"]
    assert size_advice("áo sơ mi nam size M", {"terms": ["áo sơ mi"]}) is None


def test_vague_requests():
    assert is_vague({"terms": ["đồ đẹp"], "attributes": {}}, "tư vấn cho tôi đồ đẹp")
    assert is_vague({"terms": ["đồ", "đi chơi"], "attributes": {}}, "đồ đi chơi")
    for terms, message in [(["túi"], "túi"), (["áo"], "áo"), (["đồ"], "đồ nữ"), (["đầm"], "đầm")]:
        assert not is_vague({"terms": terms, "attributes": {}}, message)
    assert not is_vague({"terms": ["đồ đẹp"], "attributes": {"color": ["đen"]}}, "đồ đẹp màu đen")


async def test_coordinator_asks_back_or_advises_size():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    def ask(message, update):
        request = {**request_data(), "message": message}
        return coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(plan(quantity=None, conditionsUpdate=update))]))

    vague = await ask("tư vấn cho tôi đồ đẹp", {"terms": ["đồ đẹp"]})
    assert vague.branch == "clarify" and vague.clarification == CLARIFY_TEXT
    sized = await ask("áo sơ mi nam cao 1m70 nặng 65kg", {"terms": ["áo sơ mi", "nam"]})
    assert sized.branch == "product" and sized.conditions.attributes == {"size": ["M"]} and sized.notice.startswith("Với cao 170 cm")
    only = await ask("cao 1m7 nặng 65kg mặc size gì", {"terms": ["size"]})
    assert only.branch == "clarify" and only.clarification.endswith("Bạn muốn xem loại nào: áo, quần hay váy & đầm?")
    plain = await ask("áo sơ mi nam size M", {"terms": ["áo sơ mi", "nam"], "attributes": {"size": ["M"]}})
    assert plain.branch == "product" and plain.notice is None and "notice" not in plain.wire()


async def test_size_notice_comes_before_the_product_answer():
    from medusa_ai.graph import run_chat

    request = {**request_data(), "message": "tìm 2 áo cao 1m70 nặng 65kg"}  # a quantity: the model plans it
    runtime = make_runtime(steps=[response(plan(conditionsUpdate={"terms": ["ao"], "attributes": {"size": ["M"]}}))],
                           configuration_id="B2", tool_selection="server")
    result = await run_chat(request, runtime)
    assert result.reply.startswith("Với cao 170 cm và nặng 65 kg") and result.product_ids


def test_category_values_that_are_not_store_categories_become_search_words():
    from medusa_ai.intent import clean_category

    out = clean_category({"terms": ["kurta"], "attributes": {"category": ["nữ"], "size": ["M"]}})
    assert out == {"terms": ["kurta", "nữ"], "attributes": {"size": ["M"]}}
    kept = {"terms": ["áo"], "attributes": {"category": ["quần áo"]}}
    assert clean_category(kept) is kept
    mixed = clean_category({"terms": ["đầm"], "attributes": {"category": ["quan ao", "đầm"]}})
    assert mixed == {"terms": ["đầm"], "attributes": {"category": ["quan ao"]}}


async def test_kurta_for_women_with_gender_in_category_still_searches_women_kurtas():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = {**request_data(), "message": "kurta nữ"}
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(plan(
        quantity=None, conditionsUpdate={"terms": ["kurta", "nữ"], "attributes": {"category": ["nữ"]}}))]))
    assert out.conditions.terms == ["kurta", "nữ"] and out.conditions.attributes == {}


async def test_a_model_clarification_for_a_vague_message_uses_the_store_question():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest
    from medusa_ai.shopping_help import is_vague_message

    assert is_vague_message("tư vấn cho tôi đồ đẹp") and not is_vague_message("xin chào") and not is_vague_message("áo dưới 30")
    request = {**request_data(), "message": "tư vấn cho tôi đồ đẹp"}
    asked = plan("clarify", clarification="Bạn muốn tìm loại sản phẩm nào?", conditionsUpdate={})
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(asked)]))
    assert out.branch == "clarify" and out.clarification == CLARIFY_TEXT


def test_size_questions_without_measures():
    from medusa_ai.shopping_help import asks_size

    assert asks_size("Mẫu này còn size nào?") and asks_size("mac size gi") and asks_size("size mấy thì vừa")
    assert not asks_size("cao 1m6 nặng 50kg mặc size nào") and not asks_size("áo sơ mi size M")


def test_measures_from_the_last_messages_are_remembered_for_a_concrete_search_only():
    earlier = ["tư vấn cho tôi đồ đẹp", "tôi cao 1m6 nặng 50kg mặc size gì"]
    pants = size_advice("quần nam", {"terms": ["quần nam"]}, earlier)
    assert pants["size"] == "28" and pants["text"].startswith("Với cao 160 cm và nặng 50 kg")
    assert size_advice("đồ nam", {"terms": ["đồ"]}, earlier) is None
    assert size_advice("quần", {"terms": ["quần"]}, earlier) is None
    assert size_advice("quần nam", {"terms": ["quần nam"]}, ["a", "b", "c", "cao 1m6 nặng 50kg", "x", "y", "z"]) is None


async def test_coordinator_uses_measures_given_before_when_the_shopper_names_a_kind():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = {**request_data(), "message": "quần nam",
               "state": {"conditions": {"terms": ["váy hoa"], "attributes": {"size": ["M"]}, "maxBudget": None, "productIds": [], "limit": 5},
                         "history": [{"role": "user", "content": "tôi cao 1m6 nặng 50kg mặc size gì"},
                                     {"role": "assistant", "content": "Với cao 160 cm ..."}]}}
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(plan(
        quantity=None, conditionsUpdate={"terms": ["quần nam"]}))]))
    assert out.conditions.attributes == {"size": ["28"]} and out.notice.startswith("Với cao 160 cm")


@pytest.mark.parametrize(
    ("message", "group"),
    [
        ("giày thể thao nam", "giày dép"),
        ("có bán túi xách không", "túi, ví"),
        ("đồng hồ nam đẹp", "phụ kiện"),
        ("áo cho bé trai 5 tuổi", "đồ trẻ em"),
        ("áo lót nữ", "đồ lót, đồ ngủ, đồ bơi"),
        ("giay the thao nam", "giày dép"),  # typed without accents
        ("tui xach nu", "túi, ví"),
        ("ao cho be trai", "đồ trẻ em"),
    ],
)
def test_requests_outside_the_catalog_get_the_store_range(message, group):
    from medusa_ai.shopping_help import STORE_RANGE, out_of_scope

    text = out_of_scope(message)
    assert text is not None and f"chưa bán {group}" in text and STORE_RANGE in text


@pytest.mark.parametrize(
    "message",
    ["tư vấn đồ đẹp", "do dep cho nam", "khi nao nhan hang", "quần jeans và giày", "áo khoác có mũ", "áo sơ mi nam",
     "quan jeans va giay"],
)
def test_requests_the_store_can_serve_are_not_out_of_scope(message):
    from medusa_ai.shopping_help import out_of_scope

    assert out_of_scope(message) is None


@pytest.mark.parametrize(
    ("message", "amount", "operator"),
    [
        ("áo sơ mi nam dưới 500k", "500000", "lt"),
        ("đầm không quá 1,5 triệu", "1500000", "lte"),
        ("quan jeans toi da 300.000d", "300000", "lte"),
        ("váy dưới 2tr", "2000000", "lt"),
    ],
)
def test_budgets_in_dong(message, amount, operator):
    from decimal import Decimal

    from medusa_ai.shopping_help import usd_from_vnd, vnd_budget

    assert vnd_budget(message) == (Decimal(amount), operator)
    assert usd_from_vnd(Decimal("500000")) == "20.00"


def test_budgets_without_a_dong_unit_are_left_to_the_model():
    from medusa_ai.shopping_help import vnd_budget

    assert vnd_budget("áo dưới 30") is None and vnd_budget("áo dưới 30 USD") is None and vnd_budget("2 áo size M") is None


async def test_an_out_of_scope_request_is_answered_without_a_model_call():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest
    from medusa_ai.graph import run_chat

    request = {**request_data(), "message": "giày thể thao nam"}
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[]))
    assert out.branch == "clarify" and out.clarification.startswith("Cửa hàng hiện chưa bán giày dép")
    result = await run_chat(request, make_runtime(steps=[], configuration_id="B2", tool_selection="server"))
    assert result.usage.model_calls == 0 and result.product_ids == []
    assert ("coordinator", "rule", "out_of_scope") in [(s.agent, s.kind, s.name) for s in result.steps]


async def test_a_dong_budget_is_converted_to_the_store_currency_instead_of_asking():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    # The demo store prices in USD; a store priced in dong keeps the budget as the model read it.
    request = {**request_data(), "message": "áo sơ mi nam dưới 500k"}
    request["sales"] = {**request["sales"], "currency": "USD"}
    asked = plan("clarify", clarification="Bạn muốn đặt ngân sách bao nhiêu theo USD?",
                 conditionsUpdate={"terms": ["áo sơ mi nam"]})
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(asked)]))
    assert out.branch == "product" and out.clarification is None
    assert out.conditions.max_budget.wire() == {"amount": "20.00", "currency": "USD", "operator": "lt", "scope": "unit"}
    assert out.notice.startswith("Đã quy đổi 500.000 đ ≈ 20.00 USD")
    # Seen live: the model asks which currency and returns no conditions; the shopper's own words are searched.
    unsure = plan("clarify", clarification="Ngân sách 500k chưa rõ tiền tệ. Bạn muốn tính bằng VND hay USD?")
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(unsure)]))
    assert out.branch == "product" and sorted(out.conditions.terms) == ["nam", "áo sơ mi"]
    assert out.conditions.max_budget.amount == "20.00"
    request["message"] = "đồ dưới 500k"
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(unsure)]))
    assert out.branch == "clarify"
    vague = plan(conditionsUpdate={"terms": ["đồ"]})
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(vague)]))
    assert out.branch == "clarify" and out.clarification == CLARIFY_TEXT  # asking back is not undone by the budget
    request["message"] = "áo sơ mi nam dưới 500k"
    # A dong budget the model wrote itself is converted the same way, not refused as a currency mismatch.
    vnd = plan(conditionsUpdate={"terms": ["áo sơ mi nam"],
                                 "maxBudget": {"amount": "500000", "currency": "VND", "operator": "lte", "scope": "unit"}})
    request["message"] = "áo sơ mi nam năm trăm nghìn đổ lại"
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(vnd)]))
    assert out.branch == "product" and out.conditions.max_budget.amount == "20.00"
    request["sales"]["currency"] = "VND"
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(vnd)]))
    assert out.conditions.max_budget.amount == "500000" and out.notice is None


async def test_cheapest_orders_the_answer_by_price():
    from test_graph import base_case

    from medusa_ai.agents.product import in_stock_first
    from medusa_ai.contracts import ProductFact, VariantQuote
    from medusa_ai.shopping_help import CHEAPEST_NOTICE, wants_cheapest

    assert wants_cheapest("áo thun nam rẻ nhất") and wants_cheapest("ao thun re nhat") and not wants_cheapest("áo rẻ")
    ev = base_case()[0]
    facts = [{**ev["facts"][0], "productId": p, "variantIds": [f"{p}a"]} for p in ("p1", "p2", "p3")]
    quotes = [{**ev["quotes"][0], "productId": p, "variantId": f"{p}a", "amount": a, "availability": s}
              for p, a, s in [("p1", "30", "available"), ("p2", "12.5", "available"), ("p3", "5", "unavailable")]]
    ordered, _ = in_stock_first([ProductFact.model_validate(f) for f in facts],
                                [VariantQuote.model_validate(q) for q in quotes], by_price=True)
    assert [f.product_id for f in ordered] == ["p2", "p1", "p3"]
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = {**request_data(), "message": "áo thun nam rẻ nhất"}
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(plan(
        conditionsUpdate={"terms": ["áo thun nam"]}))]))
    assert out.sort == "price" and out.notice == CHEAPEST_NOTICE and "sort" not in out.model_copy(update={"sort": None}).wire()


@pytest.mark.parametrize(
    ("message", "filters"),
    [
        ("áo sơ mi nam kẻ caro size M", {"pattern": ["kẻ caro"]}),
        ("ao so mi ca ro", {"pattern": ["kẻ caro"]}),
        ("váy hoa", {"pattern": ["in hoa", "in họa tiết"]}),
        ("vay hoa nhi", {"pattern": ["in hoa", "in họa tiết"]}),
        ("áo kiểu nữ họa tiết", {"pattern": ["in họa tiết", "in hoa", "dệt họa tiết"]}),
        ("ao hoa tiet", {"pattern": ["in họa tiết", "in hoa", "dệt họa tiết"]}),
        ("áo thun trơn tay ngắn", {"pattern": ["trơn"], "sleeve": ["tay ngắn"]}),
        ("áo sơ mi dài tay kẻ sọc", {"pattern": ["kẻ sọc"], "sleeve": ["tay dài"]}),
        ("đầm sát nách", {"sleeve": ["sát nách"]}),
        ("váy màu tím hoa cà", {}),
        ("áo hòa bình", {}),
        ("quần jeans nam", {}),
    ],
)
def test_pattern_and_sleeve_words_become_filters(message, filters):
    from medusa_ai.shopping_help import trait_filters

    assert trait_filters(message) == filters


def test_occasions_are_search_words_in_the_catalogs_wording():
    from medusa_ai.shopping_help import occasion

    assert occasion("áo sơ mi nữ đi làm") == "công sở" and occasion("dam nu mau den di tiec") == "dự tiệc"
    assert occasion("quần short đi tập gym") == "thể thao" and occasion("áo thun nam") is None


async def test_coordinator_filters_by_pattern_and_searches_by_occasion_and_can_drop_the_pattern():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = {**request_data(), "message": "áo sơ mi nam kẻ caro đi làm"}
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(plan(
        quantity=None, conditionsUpdate={"terms": ["áo sơ mi", "kẻ caro"]}))]))
    assert out.conditions.attributes == {"pattern": ["kẻ caro"]} and "công sở" in out.conditions.terms
    request = {**request_data(), "message": "bỏ điều kiện họa tiết",
               "state": {"conditions": out.conditions.wire(), "history": [], "shown": []}}
    out = await coordinate(ChatRequest.model_validate(request), make_runtime(steps=[response(plan(
        quantity=None, conditionsUpdate={}))]))
    assert "pattern" not in out.conditions.attributes


def test_trait_values_are_the_catalogs_own_words():
    """The filter values must be values traits.ts writes into ai_attributes, or nothing would ever match."""
    import re
    from pathlib import Path

    from medusa_ai.shopping_help import OCCASIONS, TRAIT_FILTERS

    source = (Path(__file__).resolve().parents[2] / "backend/src/lib/catalog/traits.ts").read_text()
    written = set(re.findall(r':\s*"([^"]+)"', source))
    assert {v for table in TRAIT_FILTERS.values() for _, values in table for v in values} <= written
    assert {value for _, value in OCCASIONS} <= written
