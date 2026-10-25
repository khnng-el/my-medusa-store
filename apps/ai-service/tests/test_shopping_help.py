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

    request = {**request_data(), "message": "áo cao 1m70 nặng 65kg"}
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
