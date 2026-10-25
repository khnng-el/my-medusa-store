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
    assert shirt["size"] == "M" and shirt["kinds_known"] and "nam: áo/đầm size M, quần/chân váy size 30" in shirt["text"]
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
