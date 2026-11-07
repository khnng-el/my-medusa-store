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
COMPARE = ["so sánh", "khác nhau", "khác gì"]  # about the products themselves, not a search for cheaper ones
# "Cho tôi xem váy khác", "xem thêm": other products than the shown ones. "màu khác" or "size khác" is about an attribute.
MORE = ["xem thêm", "thêm mẫu", "mẫu nữa", "xem nữa", "nữa không"]
ATTRIBUTE_WORDS = ["màu", "size", "cỡ", "tiết", "liệu", "tay"]
THIS = ["cái này", "cái đó", "mẫu này", "mẫu đó", "sản phẩm này", "sản phẩm đó", "nó"]
# "Bỏ điều kiện ..." suggestions after an empty result, and the ways shoppers say the same thing.
RELAX = {
    "color": ["bỏ điều kiện màu", "bỏ màu", "màu nào cũng được", "không cần màu", "màu gì cũng được"],
    "size": ["bỏ điều kiện size", "bỏ size", "size nào cũng được", "không cần size", "size khác", "cỡ khác"],
    "pattern": ["bỏ điều kiện họa tiết", "bỏ họa tiết", "họa tiết nào cũng được", "không cần họa tiết"],
    "sleeve": ["bỏ điều kiện tay áo", "tay nào cũng được", "không cần tay dài", "không cần tay ngắn"],
    "maxBudget": ["bỏ giới hạn giá", "bỏ ngân sách", "giá nào cũng được", "không giới hạn giá", "bỏ điều kiện giá"],
}


def _number(token: str) -> int | None:
    if token.isdigit() and 1 <= int(token) <= 10:
        return int(token)
    for word, value in ORDINALS.items():
        if find([token], word) == 0:
            return value
    return None


STRICT_POINTERS = [p for p in POINTERS if p != "thứ"]  # "thứ 7" alone is a weekday, not "the 7th product"


def _scan(message: str, count: int) -> tuple[list[int], list[int]]:
    """(1-based positions within `count` shown products, positions asked for beyond them), in the order mentioned."""
    tokens = words(message)
    picked: list[int] = []
    missing: list[int] = []

    def add(index: int, strict: bool) -> None:
        if 1 <= index <= count:
            if index not in picked:
                picked.append(index)
        elif strict and index not in missing:
            missing.append(index)

    for i, token in enumerate(tokens):
        window = tokens[max(0, i - 2) : i]
        # "đầu tiên"/"đầu" after a pointer is the first; "cuối"/"cuối cùng" the last.
        after_pointer = i > 0 and any(find(window, p) >= 0 for p in POINTERS)
        strict = i > 0 and any(find(window, p) >= 0 for p in STRICT_POINTERS)
        if after_pointer and find([token], "đầu") == 0:
            add(1, False)
        elif after_pointer and find([token], "cuối") == 0:
            add(count, False)
        elif after_pointer and (n := _number(token)) is not None:
            add(n, strict)
        elif token.isdigit() and picked and i > 0 and find(tokens[i - 1 : i], "và") == 0:
            add(int(token), False)  # "so sánh cái 1 và 3"
    return picked, missing


def referenced(message: str, shown: list[ShownProduct]) -> list[str]:
    """Product ids the message points at, in the order mentioned; empty when it points at none."""
    if not shown:
        return []
    tokens = words(message)
    picked, _ = _scan(message, len(shown))
    if not picked and len(shown) == 1 and any(find(tokens, p) >= 0 for p in THIS):
        picked = [1]
    return [shown[i - 1].product_id for i in picked]


def missing_references(message: str, shown: list[ShownProduct]) -> list[int]:
    """Positions the message asks for that were not shown ("cái 7" after five products); empty when none, or when
    nothing was shown."""
    return _scan(message, len(shown))[1] if shown else []


def more_from(message: str, shown: list[ShownProduct]) -> list[str]:
    """The shown product ids to leave out when the shopper asks for other ones ("xem váy khác", "xem thêm")."""
    if not shown:
        return []
    tokens = words(message)
    if any(find(tokens, p) >= 0 for p in COMPARE):
        return []
    others = any(
        find([token], "khác") == 0 and not (i > 0 and any(find([tokens[i - 1]], w) == 0 for w in ATTRIBUTE_WORDS))
        for i, token in enumerate(tokens)
    )
    if others or any(find(tokens, p) >= 0 for p in MORE):
        return [s.product_id for s in shown]
    return []


def cheaper_budget(message: str, shown: list[ShownProduct], currency: str) -> dict[str, Any] | None:
    """A unit budget strictly below the cheapest shown product, when the message asks for cheaper ones."""
    if not shown or not any(find(words(message), p) >= 0 for p in CHEAPER):
        return None
    # "Rẻ hơn cái đầu" is cheaper than that product; with none (or several) named it is cheaper than the cheapest shown.
    ids = referenced(message, shown)
    base = [s for s in shown if s.product_id in ids] if len(ids) == 1 else shown
    prices = [Decimal(s.amount) for s in base if s.amount is not None and s.currency == currency]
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
    budget = cheaper_budget(message, shown, currency)
    compare = any(find(words(message), p) >= 0 for p in COMPARE)
    if budget and len(ids) <= 1 and not compare:
        return {**conditions, "maxBudget": budget}  # "rẻ hơn cái đầu": search again below that price
    if ids:
        out = {**conditions, "productIds": ids, "terms": []}
        out.pop("alternatives", None)
        return out
    return conditions


def is_followup(message: str, shown: list[ShownProduct]) -> bool:
    return (bool(relaxed(message)) or bool(referenced(message, shown)) or bool(more_from(message, shown))
            or (bool(shown) and any(find(words(message), p) >= 0 for p in CHEAPER)))


# "Mẫu tương tự" and a basic outfit rule (vi-related-v1): a search derived from a shown product's verified kind and
# audience. Deterministic; a light step towards the Advisor agent planned for the graduation project.
SIMILAR = ["tương tự", "giống", "kiểu như", "na ná", "mẫu khác giống"]
OUTFIT = ["phối", "mặc với", "mặc cùng", "đi với", "kết hợp", "đi kèm", "mix"]
TOPS = {"ao-thun", "ao-so-mi", "ao-kieu", "ao-khoac-ao-ni", "kurta"}
BOTTOMS = {"quan-jeans", "quan-dai", "quan-short", "chan-vay"}


def related(message: str, shown: list[ShownProduct]) -> dict[str, Any] | None:
    """{rule, terms, alternatives, exclude, notice} for "tương tự"/"phối" about a shown product, else None.
    The product is the one referenced ("cái thứ 2"), else the first shown."""
    from .intent import KINDS

    tokens = words(message)
    similar, outfit = any(find(tokens, p) >= 0 for p in SIMILAR), any(find(tokens, p) >= 0 for p in OUTFIT)
    if not shown or not (similar or outfit):
        return None
    ids = referenced(message, shown)
    base = next((s for s in shown if s.product_id == ids[0]), shown[0]) if ids else shown[0]
    if not base.kind:
        return None
    who = {"nam": "nam", "nu": "nữ"}.get(base.audience or "")
    label = next((phrases[0] for sub, phrases in KINDS if sub == base.kind), "mẫu này")
    audience_terms = [who] if who else []
    if outfit:
        if base.kind in TOPS:
            goes = [["quần"], ["chân váy"]] if who == "nữ" else [["quần"]]
            text = "quần hoặc chân váy" if who == "nữ" else "quần"
        elif base.kind in BOTTOMS:
            goes, text = [["áo"]], "áo"
        elif base.kind == "dam":
            goes, text = [["áo khoác"]], "áo khoác"
        else:
            return None
        notice = (f"Gợi ý {text}{' ' + who if who else ''} để phối với {label} bạn chọn "
                  "(luật phối đồ cơ bản: áo đi với quần/chân váy, đầm đi với áo khoác).")
        if len(goes) == 1:
            return {"rule": "outfit", "terms": [*goes[0], *audience_terms], "alternatives": None, "exclude": [], "notice": notice}
        return {"rule": "outfit", "terms": audience_terms, "exclude": [], "notice": notice,
                "alternatives": [{"terms": g, "attributes": {}} for g in goes]}
    # The colour only ranks (search words are matched by meaning), so other colours still appear.
    notice = f"Mẫu tương tự: {label}{' ' + who if who else ''}{', ưu tiên màu ' + base.color if base.color else ''}."
    return {"rule": "similar", "terms": [label, *audience_terms, *([base.color] if base.color else [])],
            "alternatives": None, "exclude": [base.product_id], "notice": notice}
