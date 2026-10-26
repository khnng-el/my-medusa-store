"""vi-fastpath-v1: first product requests the rules read completely skip the Coordinator model (demo server mode)."""

import pytest
from test_graph import make_runtime, request_data
from test_grounding import base_case

from medusa_ai.contracts import ProductQuery, ShownProduct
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
        "áo sơ mi nam giống cái hôm trước",  # unknown words
        "đổi trả áo sơ mi nam thế nào",  # policy with a product: combined, for the model
        "đổi trả trong 14 ngày đúng không",  # a number and "đúng"
        "ao thun do",  # still: "do" without "màu" may be đỏ or đó
        "khong cần màu đen",  # not corrected into a kind
        "đồ đẹp cho nam",  # no kind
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


async def test_the_model_still_plans_unread_follow_ups_and_measured_configurations():
    from test_graph import plan, response

    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = {**request_data(), "message": "áo sơ mi nam"}
    model = make_runtime(steps=[response(plan(quantity=None, conditionsUpdate={"terms": ["áo sơ mi nam"]}))])
    assert (await coordinate(ChatRequest.model_validate(request), model)).conditions.terms == ["áo sơ mi nam"]
    later = {**request, "message": "áo sơ mi nam giống hôm qua mình xem",
             "state": {"conditions": {"terms": ["đầm"], "attributes": {}, "maxBudget": None, "productIds": [], "limit": 5},
                       "history": []}}
    server = make_runtime(steps=[response(plan(quantity=None, conditionsUpdate={"terms": ["áo sơ mi nam"]}))],
                          tool_selection="server")
    await coordinate(ChatRequest.model_validate(later), server)
    assert server.budget.summary().model_calls == 1


PREVIOUS = ProductQuery.model_validate({"terms": ["áo sơ mi", "nam"], "attributes": {"size": ["M"]}, "maxBudget": None,
                                        "productIds": [], "limit": 5})
SHOWN = [ShownProduct.model_validate({"productId": f"p{i}", "amount": "10", "currency": "USD"}) for i in (1, 2, 3)]


@pytest.mark.parametrize(
    ("message", "update"),
    [
        ("còn màu xanh không", {"attributes": {"color": ["xanh"]}}),
        ("thế còn cho nữ thì sao", {"terms": ["áo sơ mi", "nữ"]}),
        ("quần jeans nam", {"terms": ["nam", "quần jeans"]}),
        ("quần jeans", {"terms": ["nam", "quần jeans"]}),  # nam/nữ stays on a new kind
        ("áo sơ mi nữ size S", {"terms": ["áo sơ mi", "nữ"], "attributes": {"size": ["S"]}}),
        ("cái thứ 2 còn size L không", {"attributes": {"size": ["L"]}}),
        ("so sánh cái 1 và 3", {}),
        ("có mẫu nào rẻ hơn không", {}),
        ("bỏ điều kiện màu", {}),
        ("màu nào cũng được", {}),
        ("có mẫu nào tương tự cái 1 không", {}),
        ("phối đồ với cái 2", {}),
        ("dưới 20 đô thôi", None),  # "thôi" is not read
        ("cái thứ 9", None),  # no such shown product: the number is not read
        ("còn màu khác không", None),  # "khác" is for the model
        ("áo sơ mi không màu đen", None),
    ],
)
def test_follow_ups_on_current_conditions(message, update):
    out = fast_output(message, PREVIOUS, SHOWN)
    assert (out["conditionsUpdate"] if out else None) == update


def test_a_follow_up_without_conditions_after_shown_products_and_several_kinds():
    assert fast_output("so sánh cái 1 và 2", None, SHOWN) == fast_output("so sánh cái 1 và 2", PREVIOUS, SHOWN)
    two = ProductQuery.model_validate({**PREVIOUS.wire(), "alternatives": [{"terms": ["áo"], "attributes": {}},
                                                                          {"terms": ["quần"], "attributes": {}}]})
    assert fast_output("còn màu xanh không", two, SHOWN) is None


@pytest.mark.parametrize(
    ("message", "out"),
    [
        ("dam nu mau den di tiec", {"terms": ["nữ", "đầm"], "attributes": {"color": ["đen"]}}),
        ("ao thunn nam", {"terms": ["nam", "áo thun"]}),
        ("quan jeanss nu size 28", {"terms": ["nữ", "quần jeans"], "attributes": {"size": ["28"]}}),
        ("áo khoác nam có mũ", {"terms": ["nam", "áo khoác", "có mũ"]}),
        ("áo sơ mi nam cho người cao 1m70 nặng 65kg", {"terms": ["nam", "áo sơ mi"]}),
        ("tôi cao 1m6 nặng 50kg thì mặc size gì", {}),
    ],
)
def test_v3_unaccented_colour_typo_hood_and_measures(message, out):
    assert fast_output(message)["conditionsUpdate"] == out


def test_v3_vague_first_message_and_policy_questions():
    from medusa_ai.shopping_help import CLARIFY_TEXT

    vague = fast_output("tư vấn cho tôi đồ đẹp")
    assert vague["branch"] == "clarify" and vague["clarification"] == CLARIFY_TEXT
    assert fast_output("tư vấn thêm đồ đẹp", PREVIOUS, SHOWN) is None  # later in a conversation: the model
    for message in ["chính sách đổi trả thế nào", "mua rồi có được đổi trả không", "phí ship bao nhiêu", "bảo hành ra sao"]:
        out = fast_output(message, PREVIOUS, SHOWN)
        assert out["branch"] == "policy" and out["policyQuery"] == message and out["conditionsUpdate"] == {}


async def test_measures_without_a_kind_get_size_advice_and_no_model_call():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = {**request_data(), "message": "tôi cao 1m6 nặng 50kg thì mặc size gì"}
    runtime = make_runtime(steps=[], tool_selection="server")
    out = await coordinate(ChatRequest.model_validate(request), runtime)
    assert out.branch == "clarify" and out.clarification.startswith("Với cao 160 cm và nặng 50 kg")
    assert runtime.budget.summary().model_calls == 0


@pytest.mark.parametrize(
    ("message", "out"),
    [
        ("tim ao so mi nam ke caro size m duoi 30 do", {"terms": ["nam", "áo sơ mi"], "attributes": {"size": ["M"]},
         "maxBudget": {"amount": "30", "currency": "USD", "operator": "lt", "scope": "unit"}}),
        ("chan vay den cong so", {"terms": ["chân váy"], "attributes": {"color": ["đen"]}}),
        ("tim ao tim nu", {"terms": ["nữ", "áo"], "attributes": {"color": ["tím"]}}),  # tìm áo tím
        ("cho toi xem dam nu mau hong", {"terms": ["nữ", "đầm"], "attributes": {"color": ["hồng"]}}),
        ("quan jeans nu toi da 25 do la", {"terms": ["nữ", "quần jeans"],
         "maxBudget": {"amount": "25", "currency": "USD", "operator": "lte", "scope": "unit"}}),
        ("ao so mi nam duoi 500k", {"terms": ["nam", "áo sơ mi"]}),
        ("sari di du tiec", {"terms": ["sari"]}),
        ("toi cao 1m6 nang 50kg mac size gi", {}),
    ],
)
def test_v4_messages_typed_without_accents(message, out):
    assert fast_output(message)["conditionsUpdate"] == out


@pytest.mark.parametrize(
    "message",
    [
        "ao thun do",  # đỏ or đó
        "ao thun nam hong",  # a closing "hong" may be "hông"
        "ao so mi nhung nam",  # nhung is velvet, not "những"
        "ao thun nam hay quan",  # hay is "or"
        "ao den hoac trang",  # two colours
        "ao thun nam đen dep",  # one accented word: not a message typed without accents
    ],
)
def test_v4_unaccented_words_that_may_mean_something_else_go_to_the_model(message):
    assert fast_output(message) is None


def test_v4_unaccented_colour_in_a_follow_up():
    assert fast_output("con mau den khong", PREVIOUS, SHOWN)["conditionsUpdate"] == {"attributes": {"color": ["đen"]}}
    assert fast_output("quan jeans den", PREVIOUS, SHOWN)["conditionsUpdate"] == {
        "terms": ["nam", "quần jeans"], "attributes": {"color": ["đen"]}}
    assert fast_output("ao so mi nu di lam", PREVIOUS, SHOWN)["conditionsUpdate"] == {"terms": ["áo sơ mi", "nữ"]}
    assert fast_output("con mau do khong", PREVIOUS, SHOWN) is None  # màu đỏ or mẫu đó
    assert fast_output("còn mẫu đó không", PREVIOUS, SHOWN)["conditionsUpdate"] == {}


def test_v4_first_turns_of_the_ui_eval_read_the_same_without_accents():
    import json
    from pathlib import Path

    from medusa_ai.grounding import normalize_text

    cases = json.loads((Path(__file__).resolve().parents[3] / "ai-evals/cases/catalog-ui-fpi-v1.json").read_text("utf-8"))
    read, same, model = 0, 0, []
    for conversation in cases["conversations"]:
        message = conversation["turns"][0]["message"]
        accented = fast_output(message)
        if accented is None:
            continue
        read += 1
        plain = fast_output(normalize_text(message))
        if plain is None:
            model.append(normalize_text(message))
        elif (plain["branch"], plain["conditionsUpdate"]) == (accented["branch"], accented["conditionsUpdate"]):
            same += 1
    # Every first turn read with accents is read the same without them, except "dam do duoi 10 do" (left to the
    # model: a bare "do" may be đỏ or đó). Not counts: the case set grows.
    assert read >= 35 and set(model) == {"dam do duoi 10 do"} and same == read - len(model)
