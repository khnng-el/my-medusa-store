"""vi-compare-v1: a short comparison of the products in a "so sánh" answer, built only from Medusa's facts and quotes
(price difference, stock, attributes that are the same or differ). No model call; nothing that the cards do not show."""

from decimal import Decimal

from .contracts import ProductEvidence, ProductFact, ProductQuery, VariantQuote
from .grounding import eligible

# Attributes worth comparing, in the order they are named; brand and category are left out (always differ / the same).
LABELS = {"color": "màu", "pattern": "họa tiết", "sleeve": "tay áo", "material": "chất liệu", "usage": "dịp"}


def _chosen(evidence: ProductEvidence, product_ids: list[str], query: ProductQuery) -> list[tuple[ProductFact, VariantQuote]]:
    """The fact and the quote each card shows: the first eligible quote of the product, as the composer picks it."""
    out = []
    for product_id in product_ids:
        fact = next((f for f in evidence.facts if f.product_id == product_id), None)
        quote = next((q for q in evidence.quotes if fact and q.product_id == product_id
                      and q.variant_id in fact.variant_ids and eligible(fact, q, query)), None)
        if fact and quote:
            out.append((fact, quote))
    return out


def compare_note(evidence: ProductEvidence, product_ids: list[str], query: ProductQuery) -> str | None:
    """"So sánh nhanh: ..." for two or three compared products, or None when there is nothing grounded to say."""
    chosen = _chosen(evidence, product_ids, query)
    if not 2 <= len(chosen) <= 3 or len(chosen) != len(product_ids):
        return None
    parts: list[str] = []
    priced = [(i, Decimal(q.amount), q.currency) for i, (_, q) in enumerate(chosen, 1) if q.amount is not None]
    if len(priced) == len(chosen) and len({c for _, _, c in priced}) == 1:
        currency = priced[0][2]
        low, high = min(priced, key=lambda p: p[1]), max(priced, key=lambda p: p[1])
        if low[1] == high[1]:
            parts.append(f"Giá như nhau ({low[1]} {currency}).")
        elif len(chosen) == 2:
            parts.append(f"Cái {low[0]} rẻ hơn cái {high[0]} {high[1] - low[1]} {currency} ({low[1]} so với {high[1]} {currency}).")
        else:
            parts.append(f"Rẻ nhất là cái {low[0]} ({low[1]} {currency}), đắt nhất là cái {high[0]} ({high[1]} {currency}).")
    short = [i for i, (_, q) in enumerate(chosen, 1) if q.availability != "available"]
    if short:
        parts.append(f"Cái {', '.join(map(str, short))} chưa xác nhận đủ hàng cho lựa chọn đã báo giá.")
    same, differ = [], []
    for key, label in LABELS.items():
        values = [f.attributes.get(key) for f, _ in chosen]
        known = [v.strip() for v in values if v and v.strip()]
        if len(known) == len(values) and len(set(known)) == 1:
            same.append(f"{label} {known[0]}")
        elif len(known) >= 2 and len(set(known)) > 1:
            each = ", ".join(f"cái {i} {v.strip() if v and v.strip() else 'chưa có dữ liệu'}" for i, v in enumerate(values, 1))
            differ.append(f"{label} ({each})")
    if differ:
        parts.append(f"Khác nhau ở {'; '.join(differ)}.")
    if same:
        parts.append(f"Giống nhau: {', '.join(same)}.")
    return f"So sánh nhanh: {' '.join(parts)}" if parts else None


def searched_line(query: ProductQuery) -> str | None:
    """"Đang tìm: áo sơ mi nữ; màu đỏ; size M; dưới 10 USD." for an answer without products, so the shopper sees which
    conditions to loosen (the storefront offers a button for each)."""
    labels = {"color": "màu", "size": "size", "pattern": "họa tiết", "sleeve": "tay áo", "material": "chất liệu"}
    parts = [" ".join(query.terms)] if query.terms else []
    parts += [f"{labels[k]} {' hoặc '.join(v)}" for k, v in query.attributes.items() if k in labels]
    budget = query.max_budget
    if budget:
        word = "dưới" if budget.operator == "lt" else "không quá"
        parts.append(f"{word} {budget.amount} {budget.currency}{' tổng' if budget.scope == 'total' else ''}")
    return f"Đang tìm: {'; '.join(p for p in parts if p)}." if parts else None
