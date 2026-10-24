"""Shopper intent read from Vietnamese words (vi-intent-v1). Mirrors apps/backend/src/lib/catalog/rag/intent.ts."""

import re
import unicodedata
from typing import Any

from .grounding import normalize_text

INTENT_VERSION = "vi-intent-v1"

MEN = ["nam", "đàn ông", "con trai", "men"]
WOMEN = ["nữ", "phụ nữ", "con gái", "women", "ladies"]
COLOR_WORDS = {"xanh", "do", "den", "tim", "nau", "vang", "hong", "xam", "mau", "cam", "be"}
AUDIENCE_WORDS = {"nam", "nu"}


def words(text: str) -> list[str]:
    return [w for w in re.split(r"[^\w]+|_", unicodedata.normalize("NFC", text).lower()) if w]


def find(tokens: list[str], phrase: str) -> int:
    """A word with diacritics must match exactly; one typed without them matches the unaccented form."""
    parts = words(phrase)
    for i in range(len(tokens) - len(parts) + 1):
        if all(
            tokens[i + j] == p or (tokens[i + j] == normalize_text(tokens[i + j]) and tokens[i + j] == normalize_text(p))
            for j, p in enumerate(parts)
        ):
            return i
    return -1


def has(tokens: list[str], phrases: list[str]) -> bool:
    return any(find(tokens, p) >= 0 for p in phrases)


def read_intent(text: str) -> dict[str, Any]:
    tokens = words(text)
    men, women = has(tokens, MEN), has(tokens, WOMEN)
    intent: dict[str, Any] = {}
    if men != women:
        intent["audience"] = "nam" if men else "nu"
    skirt = find(tokens, "chân váy")
    rest = tokens[:skirt] + tokens[skirt + 2 :] if skirt >= 0 else tokens
    d = find(rest, "đầm")
    dark = d > 0 and rest[d] != "đầm" and normalize_text(rest[d - 1]) in COLOR_WORDS
    dress = has(rest, ["váy liền", "váy đầm"]) or (d >= 0 and not dark)
    subcategories: list[str] = []
    if skirt >= 0:
        subcategories.append("chan-vay")
    if dress:
        subcategories.append("dam")
    if not subcategories and find(rest, "váy") >= 0:
        subcategories = ["dam", "chan-vay"]
    if subcategories:
        intent["subcategories"] = subcategories
    return intent


def keep_shopper_words(terms: list[str], message: str) -> list[str]:
    """Adds back the gender and dress/skirt words the Coordinator dropped from the terms (see intent.ts)."""
    wanted = read_intent(message)
    out = list(terms)

    def current() -> dict[str, Any]:
        return read_intent(" ".join(out))

    if wanted.get("audience") and current().get("audience") != wanted["audience"]:
        out = [t for t in out if normalize_text(t) not in AUDIENCE_WORDS]
        if current().get("audience") != wanted["audience"]:
            out.append("nam" if wanted["audience"] == "nam" else "nữ")
    for sub, word in (("dam", "đầm"), ("chan-vay", "chân váy")):
        now = current().get("subcategories", [])
        if wanted.get("subcategories") == [sub] and now != [sub]:
            out.append(word)
    return terms if len(out) > 8 else out
