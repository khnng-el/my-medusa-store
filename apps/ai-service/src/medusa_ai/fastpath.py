"""vi-fastpath-v1: a first product request that the rules read completely is planned without the Coordinator model.

Conservative on purpose: every word of the message must be recognised (a kind, nam/nữ, a colour, a size, a budget in
USD or dong, a pattern, sleeve or occasion, "rẻ nhất", or a filler word such as "tìm", "cho", "mình"). One unknown word,
a number that is not a size or a budget, a second kind, a negation or an earlier conversation, and the model plans the
turn as before. The output is what the model would have returned; every server rule after it runs unchanged.
"""

import re
from typing import Any

from .intent import (
    KINDS,
    MEN,
    MEN_FOR,
    WEAK,
    WOMEN,
    WOMEN_FOR,
    find,
    keep_shopper_words,
    kinds_of,
    read_intent,
    words,
)
from .shopping_help import CHEAPEST, OCCASIONS, TRAIT_FILTERS, vnd_budget

FASTPATH_VERSION = "vi-fastpath-v1"

# The store's colour words (ai_attributes.color, from COLORS_VI); two-word colours first. Matched with diacritics only:
# "do" may be đỏ or đó.
COLORS = ["xanh dương", "xanh navy", "xanh lá", "xanh ô liu", "xám than", "đỏ đô", "trắng ngà", "nhiều màu", "đen",
          "trắng", "xám", "đỏ", "xanh", "tím", "hồng", "be", "kem", "vàng", "nâu", "cam", "kaki"]
SIZES = {"xs", "s", "m", "l", "xl", "xxl", *(str(n) for n in range(26, 51))}
GENERIC = ["áo", "quần", "váy"]
FILLER = ["tìm", "tìm kiếm", "cho", "tôi", "mình", "em", "anh", "chị", "bạn", "muốn", "mua", "cần", "xem", "có", "nào",
          "một", "cái", "chiếc", "mẫu", "màu", "giúp", "với", "nhé", "nha", "ạ", "ơi", "shop", "các", "những", "loại",
          "gợi ý", "tư vấn", "đẹp", "hợp", "dành", "mặc", "để", "đi", "được", "hãy", "quà", "tặng", "làm"]
USD = re.compile(r"(dưới|không quá|tối đa)\s*\$?\s*(\d{1,4}(?:[.,]\d{1,2})?)\s*(đô la|đô|usd|dollar|\$)", re.IGNORECASE)


def _cover(tokens: list[str], covered: set[int], phrase: str, exact: bool = False) -> bool:
    """Marks every occurrence of the phrase; exact means the words must carry the same diacritics."""
    parts, found = words(phrase), False
    for i in range(len(tokens) - len(parts) + 1):
        window = tokens[i: i + len(parts)]
        if (window == parts if exact else find(window, phrase) == 0) and not covered & set(range(i, i + len(parts))):
            covered.update(range(i, i + len(parts)))
            found = True
    return found


def fast_output(message: str) -> dict[str, Any] | None:
    """The Coordinator output for a fully recognised first product request, or None."""
    text = message.strip()
    budget: dict[str, Any] | None = None
    usd = USD.search(text)
    if usd:
        budget = {"amount": usd.group(2).replace(",", "."), "currency": "USD",
                  "operator": "lt" if usd.group(1).lower() == "dưới" else "lte", "scope": "unit"}
        text = text[: usd.start()] + " " + text[usd.end():]
    elif vnd_budget(text):
        # The dong budget is converted by the coordinator's own rule; here its words only need to be recognised.
        text = re.sub(r"(dưới|không quá|tối đa)\s*\d+(?:[.,]\d+)*\s*(k|nghìn|ngàn|tr|triệu|đ|đồng|vnd)\b", " ", text,
                      flags=re.IGNORECASE)
    tokens = words(text)
    if not tokens or "không" in tokens[:-1] or "khong" in tokens[:-1]:
        return None  # "không" only as the closing question word ("có ... không"), never a negation
    specific, generic, _ = kinds_of(tokens)
    if len(specific) + (0 if specific else len(generic)) != 1 or not read_intent(message).get("subcategories"):
        return None  # exactly one kind
    covered: set[int] = set()
    for _, phrases in KINDS + WEAK:
        for phrase in phrases:
            _cover(tokens, covered, phrase)
    for phrase in [*GENERIC, *MEN, *WOMEN, *MEN_FOR, *WOMEN_FOR, *CHEAPEST]:
        _cover(tokens, covered, phrase)
    for table in TRAIT_FILTERS.values():
        for phrases, _ in table:
            for phrase in phrases:
                _cover(tokens, covered, phrase)
    for phrases, _ in OCCASIONS:
        for phrase in phrases:
            _cover(tokens, covered, phrase)
    colors = [c for c in COLORS if _cover(tokens, covered, c, exact=True)]
    sizes = []
    for i, token in enumerate(tokens[:-1]):
        if token in {"size", "cỡ", "co"} and tokens[i + 1] in SIZES:
            covered.update({i, i + 1})
            sizes.append(tokens[i + 1].upper())
    for phrase in FILLER:
        _cover(tokens, covered, phrase, exact=True)
    if tokens[-1] in {"không", "khong"}:
        covered.add(len(tokens) - 1)
    if len(covered) != len(tokens):
        return None
    attributes = {**({"color": colors[:1]} if len(colors) == 1 else {}), **({"size": sizes} if sizes else {})}
    if len(colors) > 1:
        return None  # "đen hoặc trắng", "áo đen quần trắng": the model decides
    # The kind and nam/nữ words, as the model is asked to write them ("áo sơ mi", "nam").
    update: dict[str, Any] = {"terms": keep_shopper_words([], message), **({"attributes": attributes} if attributes else {}),
                              **({"maxBudget": budget} if budget else {})}
    return {"branch": "product", "conditionsUpdate": update, "resetConditions": False, "quantity": None,
            "policyQuery": None, "clarification": None}
