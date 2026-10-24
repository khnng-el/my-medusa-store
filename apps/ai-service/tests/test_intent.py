"""vi-intent-v1, mirroring apps/backend/src/lib/catalog/__tests__/intent.unit.spec.ts."""

import pytest
from test_graph import make_runtime, plan, request_data, response

from medusa_ai.intent import keep_shopper_words, read_intent

AO = ["ao-thun", "ao-so-mi", "ao-kieu", "ao-khoac-ao-ni"]


@pytest.mark.parametrize(
    ("text", "intent"),
    [
        ("quần cho đàn ông", {"audience": "nam", "subcategories": ["quan-jeans", "quan-dai", "quan-short"]}),
        ("ao so mi nu", {"audience": "nu", "subcategories": ["ao-so-mi"]}),
        ("đồ cho phụ nữ", {"audience": "nu"}),
        ("đồ mới năm nay", {}),
        ("đồ nam và nữ", {}),
        ("đầm nữ màu đen đi tiệc", {"audience": "nu", "subcategories": ["dam"]}),
        ("dam nu mau den di tiec", {"audience": "nu", "subcategories": ["dam"]}),
        ("chân váy đen công sở", {"subcategories": ["chan-vay"]}),
        ("váy liền thân", {"subcategories": ["dam"]}),
        ("váy hoa", {"subcategories": ["dam", "chan-vay"]}),
        ("chân váy hoặc đầm", {"subcategories": ["chan-vay", "dam"]}),
        ("áo phông trắng", {"subcategories": ["ao-thun"]}),
        ("áo hoodie có mũ", {"subcategories": ["ao-khoac-ao-ni"]}),
        ("quần bò nữ", {"audience": "nu", "subcategories": ["quan-jeans"]}),
        ("quần tây công sở", {"subcategories": ["quan-dai"]}),
        ("quan dui the thao", {"subcategories": ["quan-short"]}),
        ("tunic họa tiết", {"subcategories": ["ao-kieu"]}),
        ("sari lụa", {"subcategories": ["sari"]}),
        ("áo thun và quần short", {"subcategories": ["ao-thun", "quan-short"]}),
        ("áo xanh", {"subcategories": AO}),
        ("quần áo đi biển", {}),
        ("tôi quan tâm giá", {}),
        ("áo xanh đậm", {"subcategories": AO}),
        ("ao xanh dam", {"subcategories": AO}),
    ],
)
def test_read_intent_matches_typescript(text, intent):
    assert read_intent(text) == intent


def test_keep_shopper_words_matches_typescript():
    assert keep_shopper_words(["caro"], "tìm áo sơ mi nam kẻ caro size M") == ["caro", "nam", "áo sơ mi"]
    assert keep_shopper_words(["áo sơ mi"], "ao so mi nu di lam") == ["áo sơ mi", "nữ"]
    assert keep_shopper_words(["váy", "đen"], "chân váy đen công sở") == ["váy", "đen", "chân váy"]
    assert keep_shopper_words(["váy"], "đầm đi tiệc") == ["váy", "đầm"]
    assert keep_shopper_words(["màu xanh"], "áo màu xanh") == ["màu xanh", "áo"]
    assert keep_shopper_words(["áo sơ mi nam"], "áo sơ mi nam") == ["áo sơ mi nam"]
    assert keep_shopper_words(["áo thun"], "áo cho mùa hè") == ["áo thun"]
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


def test_for_new_kind_matches_typescript():
    from medusa_ai.contracts import ProductQuery
    from medusa_ai.intent import for_new_kind

    before = ProductQuery.model_validate({"terms": ["đầm", "nữ"], "attributes": {"color": ["đen"], "size": ["M"]}, "maxBudget": None,
                                          "productIds": ["p1"], "limit": 5, "alternatives": [{"terms": ["chân váy"], "attributes": {}}]})
    assert for_new_kind(before, "áo sơ mi đi làm") == {"terms": ["nữ"], "attributes": {"size": ["M"]}, "maxBudget": None,
                                                     "productIds": [], "limit": 5}
    for message in ["đầm này còn size L không", "váy khác màu", "rẻ hơn thì sao"]:
        assert for_new_kind(before, message) is before
    assert for_new_kind(None, "áo thun") is None


async def test_coordinator_drops_the_previous_kinds_colour_on_a_new_kind():
    from medusa_ai.agents.coordinator import coordinate
    from medusa_ai.contracts import ChatRequest

    request = request_data()
    request["message"] = "áo sơ mi nữ đi làm"
    request["state"]["conditions"] = {"terms": ["đầm nữ"], "attributes": {"color": ["đen"], "size": ["M"]}, "maxBudget": None,
                                      "productIds": [], "limit": 5}
    runtime = make_runtime(steps=[response(plan(quantity=None, conditionsUpdate={"terms": ["áo sơ mi"]}))])
    out = await coordinate(ChatRequest.model_validate(request), runtime)
    assert out.conditions.terms == ["áo sơ mi", "nữ"] and out.conditions.attributes == {"size": ["M"]}
