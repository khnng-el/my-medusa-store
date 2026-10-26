"""vi-compare-v1: the grounded comparison paragraph of a "so sánh" answer."""

from test_graph import make_runtime, plan, request_data, response
from test_grounding import base_case

from medusa_ai.compare import compare_note
from medusa_ai.contracts import ProductEvidence, ProductQuery

REF = base_case()[0]["facts"][0]["evidence"]
QUERY = ProductQuery.model_validate({"terms": [], "attributes": {}, "maxBudget": None, "productIds": ["p1", "p2"], "limit": 5})


def evidence(rows):
    """rows: (product id, amount, availability, attributes)."""
    return ProductEvidence.model_validate({
        "facts": [{"productId": p, "variantIds": [f"{p}v"], "title": p, "attributes": attrs, "evidence": REF} for p, _, _, attrs in rows],
        "quotes": [{"productId": p, "variantId": f"{p}v", "amount": a, "currency": "USD", "quantity": 1, "availability": s,
                    "evidence": {**REF, "sourceId": "commerce"}} for p, a, s, _ in rows],
    })


def test_two_products_price_difference_same_and_different_attributes():
    ev = evidence([("p1", "18.06", "available", {"color": "xám", "pattern": "in họa tiết", "brand": "A", "material": None}),
                   ("p2", "42.11", "unavailable", {"color": "xám", "pattern": "trơn", "brand": "B"})])
    assert compare_note(ev, ["p1", "p2"], QUERY) == (
        "So sánh nhanh: Cái 1 rẻ hơn cái 2 24.05 USD (18.06 so với 42.11 USD). Cái 2 chưa xác nhận đủ hàng cho lựa chọn"
        " đã báo giá. Khác nhau ở họa tiết (cái 1 in họa tiết, cái 2 trơn). Giống nhau: màu xám.")
    # Card order is the reply's order, so "cái 1" is the first card.
    assert compare_note(ev, ["p2", "p1"], QUERY).startswith("So sánh nhanh: Cái 2 rẻ hơn cái 1")


def test_three_products_and_unknown_values():
    ev = evidence([("p1", "10", "available", {"sleeve": "tay dài"}), ("p2", "7.5", "available", {"sleeve": "tay ngắn"}),
                   ("p3", "12", "available", {})])
    note = compare_note(ev, ["p1", "p2", "p3"], QUERY)
    assert note == ("So sánh nhanh: Rẻ nhất là cái 2 (7.5 USD), đắt nhất là cái 3 (12 USD). "
                    "Khác nhau ở tay áo (cái 1 tay dài, cái 2 tay ngắn, cái 3 chưa có dữ liệu).")


def test_nothing_to_say_or_not_a_comparison():
    ev = evidence([("p1", "10", "available", {}), ("p2", "10", "available", {})])
    assert compare_note(ev, ["p1", "p2"], QUERY) == "So sánh nhanh: Giá như nhau (10 USD)."
    assert compare_note(ev, ["p1"], QUERY) is None
    # No price comparison without every price; stock is still worth saying.
    assert compare_note(evidence([("p1", None, "unknown", {}), ("p2", "3", "available", {})]), ["p1", "p2"], QUERY) == (
        "So sánh nhanh: Cái 1 chưa xác nhận đủ hàng cho lựa chọn đã báo giá.")
    assert compare_note(evidence([("p1", None, "available", {}), ("p2", "3", "available", {})]), ["p1", "p2"], QUERY) is None


async def test_a_comparison_turn_starts_with_the_paragraph():
    from medusa_ai.graph import run_chat

    facts = [{"productId": p, "variantIds": [f"{p}v"], "title": f"Áo {p}", "attributes": {"color": "xám"}, "evidence": REF}
             for p in ("p1", "p2")]
    quotes = [{"productId": p, "variantId": f"{p}v", "amount": a, "currency": "VND", "quantity": 1, "availability": "available",
               "evidence": {**REF, "sourceId": "commerce"}} for p, a in (("p1", "200000"), ("p2", "150000"))]
    shown = [{"productId": "p1", "amount": "200000", "currency": "VND"}, {"productId": "p2", "amount": "150000", "currency": "VND"}]
    request = {**request_data(), "message": "so sánh cái 1 và 2", "state": {"conditions": None, "history": [], "shown": shown}}
    runtime = make_runtime(steps=[response(plan(quantity=None, conditionsUpdate={}))], facts=facts, quotes=quotes,
                           configuration_id="B2", tool_selection="server")
    result = await run_chat(request, runtime)
    assert result.reply.startswith("So sánh nhanh: Cái 2 rẻ hơn cái 1 50000 VND") and "Giống nhau: màu xám." in result.reply
    assert ("compose", "rule", "compare") in [(s.agent, s.kind, s.name) for s in result.steps]


def test_an_empty_answer_names_what_was_searched():
    from medusa_ai.compare import searched_line

    query = ProductQuery.model_validate({"terms": ["áo sơ mi", "nữ"], "attributes": {"color": ["đỏ"], "pattern": ["kẻ caro"],
        "size": ["M", "L"], "category": ["quần áo"]}, "productIds": [], "limit": 5,
        "maxBudget": {"amount": "10", "currency": "USD", "operator": "lt", "scope": "unit"}})
    assert searched_line(query) == "Đang tìm: áo sơ mi nữ; màu đỏ; họa tiết kẻ caro; size M hoặc L; dưới 10 USD."
    assert searched_line(ProductQuery.model_validate({"terms": [], "attributes": {"category": ["quần áo"]},
                                                       "productIds": [], "limit": 5, "maxBudget": None})) is None


async def test_a_turn_without_products_starts_with_the_searched_conditions():
    from medusa_ai.graph import run_chat

    runtime = make_runtime(steps=[response(plan(quantity=None, conditionsUpdate={"terms": ["đầm"], "attributes": {"color": ["đỏ"]}}))],
                           facts=[], quotes=[], configuration_id="B2", tool_selection="server")
    result = await run_chat({**request_data(), "message": "đầm đỏ"}, runtime)
    assert result.product_ids == [] and result.reply.startswith("Đang tìm: đầm; màu đỏ.\n\n")
