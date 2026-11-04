"""Shopper intent read from Vietnamese words (vi-intent-v1). Mirrors apps/backend/src/lib/catalog/rag/intent.ts."""

import re
import unicodedata
from typing import Any

from .grounding import normalize_text

INTENT_VERSION = "vi-intent-v1"

MEN = ["nam", "đàn ông", "con trai", "men"]
WOMEN = ["nữ", "phụ nữ", "con gái", "women", "ladies"]
# Who the gift is for. Matched with diacritics only: unaccented "bo" in "quan bo" (quần bò) is not "bố".
MEN_FOR = ["chồng", "bố", "bạn trai", "anh trai", "em trai", "ông xã"]
WOMEN_FOR = ["vợ", "mẹ", "bạn gái", "chị gái", "em gái", "bà xã"]
COLOR_WORDS = {"xanh", "do", "den", "tim", "nau", "vang", "hong", "xam", "mau", "cam", "be"}
AUDIENCE_WORDS = {"nam", "nu"}
# Specific words per store sub category, in a fixed order; the first phrase is the canonical one added to the terms.
KINDS: list[tuple[str, list[str]]] = [
    ("chan-vay", ["chân váy"]),
    ("dam", ["đầm", "váy liền", "váy đầm"]),
    ("ao-thun", ["áo thun", "áo phông", "áo pull", "t shirt", "tshirt"]),
    ("ao-so-mi", ["áo sơ mi", "sơ mi", "somi"]),
    ("ao-kieu", ["áo kiểu", "áo blouse", "blouse", "tunic", "áo hai dây", "áo ba lỗ", "croptop"]),
    ("ao-khoac-ao-ni", ["áo khoác", "áo nỉ", "hoodie", "áo len", "sweater", "jacket", "áo gió"]),
    ("quan-jeans", ["quần jeans", "quần jean", "quần bò"]),
    ("quan-dai", ["quần dài", "quần tây", "quần âu", "quần kaki", "quần vải"]),
    ("quan-short", ["quần short", "quần shorts", "quần sooc", "quần soóc", "quần đùi"]),
    ("kurta", ["kurta"]),
    ("sari", ["sari", "saree"]),
]
# Bare words that name a kind only when no other kind is named: "jeans nam" is jeans, "chân váy jean" a skirt.
WEAK: list[tuple[str, list[str]]] = [("quan-jeans", ["jeans", "jean"]), ("quan-short", ["shorts", "short"])]
# Generic words, used only when no specific kind is named.
GENERIC: list[tuple[str, list[str]]] = [
    ("áo", ["ao-thun", "ao-so-mi", "ao-kieu", "ao-khoac-ao-ni"]),
    ("quần", ["quan-jeans", "quan-dai", "quan-short"]),
    ("váy", ["dam", "chan-vay"]),
]
NOT_KINDS = ["quần áo", "quan tâm", "quan trọng", "liên quan"]


def words(text: str) -> list[str]:
    return [w for w in re.split(r"[\W_]+", unicodedata.normalize("NFC", text).lower()) if w]


def find(tokens: list[str], phrase: str, start: int = 0) -> int:
    """A word with diacritics must match exactly; one typed without them matches the unaccented form."""
    parts = words(phrase)
    for i in range(start, len(tokens) - len(parts) + 1):
        if all(
            tokens[i + j] == p or (tokens[i + j] == normalize_text(tokens[i + j]) and tokens[i + j] == normalize_text(p))
            for j, p in enumerate(parts)
        ):
            return i
    return -1


def has_exact(tokens: list[str], phrase: str) -> bool:
    parts = words(phrase)
    return any(tokens[i : i + len(parts)] == parts for i in range(len(tokens) - len(parts) + 1))


def has(tokens: list[str], phrases: list[str]) -> bool:
    return any(find(tokens, p) >= 0 for p in phrases)


def without(tokens: list[str], phrase: str) -> list[str]:
    n, out = len(words(phrase)), tokens
    i = find(out, phrase)
    while i >= 0:
        out = out[:i] + out[i + n :]
        i = find(out, phrase, i)
    return out


def dress_word(tokens: list[str]) -> bool:
    """"dam" right after a colour word, typed without diacritics, is "đậm" (dark)."""
    i = find(tokens, "đầm")
    while i >= 0:
        if tokens[i] == "đầm" or i == 0 or normalize_text(tokens[i - 1]) not in COLOR_WORDS:
            return True
        i = find(tokens, "đầm", i + 1)
    return False


def kinds_of(tokens: list[str]) -> tuple[list[str], list[str], list[str]]:
    """(specific kinds, generic words found, sub categories)."""
    rest = without(tokens, "chân váy")
    specific = [
        sub
        for sub, phrases in KINDS
        if (len(rest) != len(tokens) if sub == "chan-vay" else (has(rest, phrases[1:]) or dress_word(rest)) if sub == "dam" else has(rest, phrases))
    ]
    specific = specific or [sub for sub, phrases in WEAK if has(rest, phrases)]
    if specific:
        return specific, [], specific
    plain_rest = rest
    for phrase in NOT_KINDS:
        plain_rest = without(plain_rest, phrase)
    generic = [(word, subs) for word, subs in GENERIC if find(plain_rest, word) >= 0]
    subs = list(dict.fromkeys(s for _, group in generic for s in group))
    return [], [word for word, _ in generic], subs


def read_intent(text: str) -> dict[str, Any]:
    tokens = words(text)
    # "nma"/"anm": the two letters of "nam" typed in the wrong order, the commonest slip on this word.
    men = has(tokens, MEN) or any(has_exact(tokens, p) for p in MEN_FOR) or any(t in {"nma", "anm"} for t in tokens)
    women = has(tokens, WOMEN) or any(has_exact(tokens, p) for p in WOMEN_FOR)
    intent: dict[str, Any] = {}
    if men != women:
        intent["audience"] = "nam" if men else "nu"
    _, _, subs = kinds_of(tokens)
    if subs:
        intent["subcategories"] = subs
    return intent


# Store categories the catalog's "category" attribute can hold (CATEGORY_LABELS in catalog/schema.ts), without diacritics.
KNOWN_CATEGORIES = {"quan ao", "giay", "tui", "dong ho", "trang suc", "phu kien"}


def clean_category(conditions: dict[str, Any]) -> dict[str, Any]:
    """Category values that are not store categories (the model sometimes writes "nữ" or "kurta" there) would be an
    exact filter matching nothing; they become search words instead, where gender and kind rules read them."""
    attributes = conditions.get("attributes") or {}
    values = attributes.get("category")
    if not values:
        return conditions
    kept = [v for v in values if normalize_text(v) in KNOWN_CATEGORIES]
    moved = [v for v in values if normalize_text(v) not in KNOWN_CATEGORIES]
    if not moved:
        return conditions
    rest = {k: v for k, v in attributes.items() if k != "category"}
    terms = list(conditions.get("terms") or [])
    terms += [v for v in moved if normalize_text(v) not in {normalize_text(t) for t in terms}]
    return {**conditions, "attributes": {**rest, **({"category": kept} if kept else {})}, "terms": terms[:8]}


def keep_shopper_words(terms: list[str], message: str) -> list[str]:
    """Adds back the gender and kind words the Coordinator dropped from the terms (see intent.ts)."""
    wanted = read_intent(message)
    out = list(terms)

    def current() -> dict[str, Any]:
        return read_intent(" ".join(out))

    if wanted.get("audience") and current().get("audience") != wanted["audience"]:
        out = [t for t in out if normalize_text(t) not in AUDIENCE_WORDS]
        if current().get("audience") != wanted["audience"]:
            out.append("nam" if wanted["audience"] == "nam" else "nữ")
    specific, generic, subs = kinds_of(words(message))
    now = current().get("subcategories", [])
    if subs and not (now and all(k in subs for k in now)):
        named_specific, named_generic, _ = kinds_of(words(" ".join(out)))
        out += [phrases[0] for sub, phrases in KINDS if sub in specific and sub not in named_specific]
        out += [word for word in generic if word not in named_generic]
    return terms if len(out) > 8 else out


def for_new_kind(previous: Any, message: str) -> Any:
    """Moving to a disjoint kind drops the old kind's terms (except the audience), attributes (size included), product
    ids and alternatives; budget and quantity stay (see forNewKind in intent.ts). Returns a wire dict or the input."""
    if previous is None:
        return previous
    alternatives = previous.alternatives or []
    before = read_intent(" ".join([*previous.terms, *(t for a in alternatives for t in a.terms)]))
    wanted, had = read_intent(message).get("subcategories", []), before.get("subcategories", [])
    if not wanted or not had or any(k in had for k in wanted):
        return previous
    wire = previous.wire()
    wire.pop("alternatives", None)
    audience = before.get("audience")
    return {**wire, "terms": [("nam" if audience == "nam" else "nữ")] if audience else [], "attributes": {}, "productIds": []}
