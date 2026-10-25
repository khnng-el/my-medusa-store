"""Asking back on vague requests (vi-clarify-v1) and size advice from height/weight (vi-size-chart-v1).

Deterministic, no model call. The size chart is a store reference for Asian fits, not a measurement; replies say so.
"""

import re
import unicodedata
from typing import Any

from .grounding import normalize_text
from .intent import find, read_intent, words

CLARIFY_VERSION = "vi-clarify-v1"
SIZE_CHART_VERSION = "vi-size-chart-v1"

CLARIFY_TEXT = (
    "Bạn muốn tìm đồ cho nam hay nữ, và loại nào: áo, quần, váy & đầm hay trang phục truyền thống? "
    "Nếu có, cho mình biết thêm size hoặc ngân sách nhé."
)
# Words that say nothing about the product itself (plain, without diacritics).
VAGUE = {
    "do", "quan", "ao", "dep", "moi", "gi", "nao", "tu", "van", "goi", "y", "hot", "xu", "huong", "thoi", "trang",
    "mac", "di", "choi", "tiec", "bien", "lam", "hen", "ho", "du", "lich", "san", "pham", "hang", "mon", "cho", "toi",
    "minh", "em", "anh", "chi", "mot", "vai", "cai", "mau", "bo", "set", "outfit", "can", "tim", "muon", "mua", "xem",
    "co", "khong", "nhe", "a", "voi", "nhat", "ban", "chay", "phu", "hop", "duoc", "la", "va", "the",
}
LETTER_KINDS = {"ao-thun", "ao-so-mi", "ao-kieu", "ao-khoac-ao-ni", "dam", "kurta"}
WAIST_KINDS = {"quan-jeans", "quan-dai", "quan-short", "chan-vay"}
# (max height cm, max weight kg, size); above the last row is the next size up.
LETTER: dict[str, list[tuple[int, int, str]]] = {
    "nam": [(165, 58, "S"), (172, 66, "M"), (178, 75, "L"), (184, 85, "XL")],
    "nu": [(150, 42, "XS"), (157, 48, "S"), (163, 55, "M"), (168, 62, "L"), (173, 70, "XL")],
}
LETTER_TOP = {"nam": "XXL", "nu": "XXL"}
WAIST = {"nam": [(58, "28"), (65, "30"), (72, "32"), (80, "34")], "nu": [(45, "26"), (52, "28"), (59, "30"), (66, "32")]}
WAIST_TOP = {"nam": "36", "nu": "34"}


def is_vague(conditions: dict[str, Any] | None, message: str) -> bool:
    """A product request that names no kind, audience, attribute, budget or product: only general words."""
    if conditions is None:
        return False
    if conditions.get("attributes") or conditions.get("maxBudget") or conditions.get("productIds") or conditions.get("alternatives"):
        return False
    text = " ".join([*conditions.get("terms", []), message])
    intent = read_intent(text)
    if intent.get("audience") or intent.get("subcategories"):
        return False
    return all(normalize_text(w) in VAGUE for w in words(" ".join(conditions.get("terms", []))))


SIZE_QUESTION = ["size nào", "size gì", "cỡ nào", "cỡ gì", "mặc size", "size bao nhiêu", "size mấy"]
SIZE_HINT = "Bạn cho mình chiều cao và cân nặng (ví dụ: cao 1m60 nặng 50kg), mình gợi ý size hợp nhé."


def asks_size(message: str) -> bool:
    """A question about which size, without height or weight to answer it from."""
    tokens = words(message)
    return any(find(tokens, p) >= 0 for p in SIZE_QUESTION) and body_measure(message) == (None, None)


def is_vague_message(message: str) -> bool:
    """A message that names no kind or audience and only uses general words ("tư vấn cho tôi đồ đẹp")."""
    tokens = words(message)
    intent = read_intent(message)
    return bool(tokens) and not intent and all(normalize_text(w) in VAGUE for w in tokens)


def body_measure(message: str) -> tuple[int | None, int | None]:
    """Height (cm) and weight (kg) written as "1m70", "1m7", "1.7m", "170cm", "cao 170", "65kg", "nặng 65" (any accents)."""
    text = normalize_text(unicodedata.normalize("NFC", message))
    height = None
    if m := re.search(r"\b([12])\s*m\s*(\d{1,2})\b", text):
        height = int(m[1]) * 100 + (int(m[2]) * 10 if len(m[2]) == 1 else int(m[2]))
    elif m := re.search(r"\b([12])[.,](\d{1,2})\s*m\b", text):
        height = int(m[1]) * 100 + (int(m[2]) * 10 if len(m[2]) == 1 else int(m[2]))
    elif m := re.search(r"\b(1\d{2}|20\d)\s*cm\b", text) or re.search(r"\bcao\s*(1\d{2}|20\d)\b", text):
        height = int(m[1])
    weight = None
    if m := re.search(r"\b(\d{2,3})\s*(kg|ky|ki|kilo|can)\b", text) or re.search(r"\bnang\s*(\d{2,3})\b", text):
        weight = int(m[1])
    return (height if height and 130 <= height <= 210 else None, weight if weight and 30 <= weight <= 150 else None)


def letter_size(audience: str, height: int | None, weight: int | None) -> str | None:
    rows = LETTER[audience]

    def index(value: int | None, limits: list[int]) -> int | None:
        if value is None:
            return None
        return next((i for i, limit in enumerate(limits) if value <= limit), len(rows))

    found = [i for i in (index(height, [r[0] for r in rows]), index(weight, [r[1] for r in rows])) if i is not None]
    if not found:
        return None
    i = max(found)
    return rows[i][2] if i < len(rows) else LETTER_TOP[audience]


def waist_size(audience: str, weight: int | None) -> str | None:
    if weight is None:
        return None
    return next((size for limit, size in WAIST[audience] if weight <= limit), WAIST_TOP[audience])


def size_advice(message: str, conditions: dict[str, Any] | None, earlier: list[str] | None = None) -> dict[str, Any] | None:
    """Suggested sizes for the measures in the message: {text, size (to filter by, or None), kinds_known}.

    Measures the shopper gave in one of their last three messages are remembered ("cao 1m6 nặng 50kg" then "quần nam"),
    but only to search in the suggested size once audience and kind are known; general advice is not repeated."""
    height, weight = body_measure(message)
    remembered = False
    if height is None and weight is None:
        for previous in reversed((earlier or [])[-3:]):
            height, weight = body_measure(previous)
            if height is not None or weight is not None:
                remembered = True
                break
        else:
            return None
    intent = read_intent(" ".join([*(conditions or {}).get("terms", []), message]))
    audiences = [intent["audience"]] if intent.get("audience") else ["nam", "nu"]
    kinds = set(intent.get("subcategories", []))
    if remembered and not (len(audiences) == 1 and kinds and (kinds <= LETTER_KINDS or kinds <= WAIST_KINDS)):
        return None
    measured = " và ".join(p for p in [f"cao {height} cm" if height else "", f"nặng {weight} kg" if weight else ""] if p)
    parts = []
    for audience in audiences:
        label = "nam" if audience == "nam" else "nữ"
        letter, waist = letter_size(audience, height, weight), waist_size(audience, weight)
        # Dresses and skirts only for women.
        tops, bottoms = ("áo", "quần") if audience == "nam" else ("áo/đầm", "quần/chân váy")
        sizes = [f"{tops} size {letter}" if letter else "", f"{bottoms} size {waist}" if waist else ""]
        parts.append(f"{label}: " + ", ".join(s for s in sizes if s))
    size = None
    if len(audiences) == 1 and kinds:
        if kinds <= LETTER_KINDS:
            size = letter_size(audiences[0], height, weight)
        elif kinds <= WAIST_KINDS:
            size = waist_size(audiences[0], weight)
    text = (
        f"Với {measured}, size gợi ý theo bảng size tham khảo của cửa hàng là {'; '.join(parts)}"
        " (có thể chênh tùy dáng sản phẩm)."
    )
    return {"text": text, "size": size, "kinds_known": bool(kinds)}
