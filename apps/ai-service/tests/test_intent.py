"""vi-intent-v1, mirroring apps/backend/src/lib/catalog/__tests__/intent.unit.spec.ts."""

import pytest
from test_graph import make_runtime, plan, request_data, response

from medusa_ai.intent import keep_shopper_words, read_intent


@pytest.mark.parametrize(
    ("text", "intent"),
    [
        ("áo sơ mi nam kẻ caro", {"audience": "nam"}),
        ("ao so mi nu", {"audience": "nu"}),
        ("áo cho phụ nữ", {"audience": "nu"}),
        ("quần cho đàn ông", {"audience": "nam"}),
        ("áo mới năm nay", {}),
        ("áo nam và nữ", {}),
        ("đầm nữ màu đen đi tiệc", {"audience": "nu", "subcategories": ["dam"]}),
        ("dam nu mau den di tiec", {"audience": "nu", "subcategories": ["dam"]}),
        ("chân váy đen công sở", {"subcategories": ["chan-vay"]}),
        ("chan vay jean", {"subcategories": ["chan-vay"]}),
        ("váy liền thân", {"subcategories": ["dam"]}),
        ("váy hoa", {"subcategories": ["dam", "chan-vay"]}),
        ("chân váy hoặc đầm", {"subcategories": ["chan-vay", "dam"]}),
        ("áo xanh đậm", {}),
        ("ao xanh dam", {}),
        ("áo thun", {}),
    ],
)
def test_read_intent_matches_typescript(text, intent):
    assert read_intent(text) == intent


def test_keep_shopper_words_matches_typescript():
    assert keep_shopper_words(["áo sơ mi", "caro"], "tìm áo sơ mi nam kẻ caro size M") == ["áo sơ mi", "caro", "nam"]
    assert keep_shopper_words(["áo sơ mi"], "ao so mi nu di lam") == ["áo sơ mi", "nữ"]
    assert keep_shopper_words(["váy", "đen"], "chân váy đen công sở") == ["váy", "đen", "chân váy"]
    assert keep_shopper_words(["váy"], "đầm đi tiệc") == ["váy", "đầm"]
    assert keep_shopper_words(["áo sơ mi nam"], "áo sơ mi nam") == ["áo sơ mi nam"]
    assert keep_shopper_words(["đầm", "đen"], "dam den di tiec") == ["đầm", "đen"]
    assert keep_shopper_words(["áo sơ mi", "nam"], "thế còn cho nữ thì sao") == ["áo sơ mi", "nữ"]
    assert keep_shopper_words(["áo"], "size L thì sao") == ["áo"]
    full = list("abcdefgh")
    assert keep_shopper_words(full, "cho nam") == full


async def test_coordinator_adds_the_dropped_gender_word_on_product_turns():
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    request = request_data()
    request["message"] = "tìm áo sơ mi nam kẻ caro"
    steps = [response(plan(conditionsUpdate={"terms": ["áo sơ mi"]}))] + demo_steps("product")[1:]
    result = await run_chat(request, make_runtime(steps=steps))
    assert result.next_state.conditions.terms == ["áo sơ mi", "nam"]
