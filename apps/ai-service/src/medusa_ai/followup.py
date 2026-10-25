"""Follow-ups on the products the last answer showed (vi-followup-v1): "cái thứ 2", "so sánh cái 1 và 3", "rẻ hơn".

`shown` is written by Medusa from the verified previous answer, so resolving a reference here never trusts the model.
Deterministic, no model call. Everything stays one search query per turn, as Medusa's tool lease requires.
"""

from decimal import Decimal
from typing import Any

from .contracts import ShownProduct
from .intent import find, words

FOLLOWUP_VERSION = "vi-followup-v1"

ORDINALS = {"một": 1, "nhất": 1, "hai": 2, "ba": 3, "tư": 4, "bốn": 4, "năm": 5, "sáu": 6, "bảy": 7, "tám": 8, "chín": 9, "mười": 10}
POINTERS = ["cái", "mẫu", "sản phẩm", "chiếc", "bộ", "món", "số", "thứ"]
CHEAPER = ["rẻ hơn", "giá thấp hơn", "giá rẻ hơn", "tiết kiệm hơn"]
THIS = ["cái này", "cái đó", "mẫu này", "mẫu đó", "sản phẩm này", "sản phẩm đó", "nó"]
# "Bỏ điều kiện ..." suggestions after an empty result, and the ways shoppers say the same thing.
RELAX = {
    "color": ["bỏ điều kiện màu", "bỏ màu", "màu nào cũng được", "không cần màu", "màu gì cũng được"],
    "size": ["bỏ điều kiện size", "bỏ size", "size nào cũng được", "không cần size", "size khác", "cỡ khác"],
    "maxBudget": ["bỏ giới hạn giá", "bỏ ngân sách", "giá nào cũng được", "không giới hạn giá", "bỏ điều kiện giá"],
}


def _number(token: str) -> int | None:
    if token.isdigit() and 1 <= int(token) <= 10:
        return int(token)
    for word, value in ORDINALS.items():
        if find([token], word) == 0:
            return value
    return None


def referenced(message: str, shown: list[ShownProduct]) -> list[str]:
    """Product ids the message points at, in the order mentioned; empty when it points at none."""
    if not shown:
        return []
    tokens = words(message)
    picked: list[int] = []

    def add(index: int) -> None:
        if 1 <= index <= len(shown) and index not in picked:
            picked.append(index)

    for i, token in enumerate(tokens):
        # "đầu tiên"/"đầu" after a pointer is the first; "cuối"/"cuối cùng" the last.
        after_pointer = i > 0 and any(find(tokens[max(0, i - 2) : i], p) >= 0 for p in POINTERS)
        if after_pointer and find([token], "đầu") == 0:
            add(1)
        elif after_pointer and find([token], "cuối") == 0:
            add(len(shown))
        elif after_pointer and (n := _number(token)) is not None:
            add(n)
        elif token.isdigit() and picked and i > 0 and find(tokens[i - 1 : i], "và") == 0:
            add(int(token))  # "so sánh cái 1 và 3"
    if not picked and len(shown) == 1 and any(find(tokens, p) >= 0 for p in THIS):
        picked = [1]
    return [shown[i - 1].product_id for i in picked]


def cheaper_budget(message: str, shown: list[ShownProduct], currency: str) -> dict[str, Any] | None:
    """A unit budget strictly below the cheapest shown product, when the message asks for cheaper ones."""
    if not shown or not any(find(words(message), p) >= 0 for p in CHEAPER):
        return None
    prices = [Decimal(s.amount) for s in shown if s.amount is not None and s.currency == currency]
    if not prices:
        return None
    return {"amount": str(min(prices)), "currency": currency, "operator": "lt", "scope": "unit"}


def relaxed(message: str) -> list[str]:
    """Conditions the shopper asks to drop ("bỏ điều kiện màu", "giá nào cũng được")."""
    tokens = words(message)
    return [key for key, phrases in RELAX.items() if any(find(tokens, p) >= 0 for p in phrases)]


def apply_followup(conditions: dict[str, Any], message: str, shown: list[ShownProduct], currency: str) -> dict[str, Any]:
    """Returns the conditions to search with: dropped conditions removed, then the referenced products by id or a
    cheaper budget; unchanged when the message is none of these."""
    drop = relaxed(message)
    if drop:
        conditions = {**conditions, "attributes": {k: v for k, v in conditions.get("attributes", {}).items() if k not in drop}}
        if "maxBudget" in drop:
            conditions["maxBudget"] = None
    ids = referenced(message, shown)
    if ids:
        out = {**conditions, "productIds": ids, "terms": []}
        out.pop("alternatives", None)
        return out
    budget = cheaper_budget(message, shown, currency)
    if budget:
        return {**conditions, "maxBudget": budget}
    return conditions


def is_followup(message: str, shown: list[ShownProduct]) -> bool:
    return (bool(relaxed(message)) or bool(referenced(message, shown))
            or (bool(shown) and any(find(words(message), p) >= 0 for p in CHEAPER)))
