"""vi-fastpath-v1/v2: a product request that the rules read completely is planned without the Coordinator model.

Conservative on purpose: every word of the message must be recognised (a kind, nam/nữ, a colour, a size, a budget in
USD or dong, a pattern, sleeve or occasion, "rẻ nhất", or a filler word such as "tìm", "cho", "mình"). One unknown word,
a number that is not a size, a budget or a shown product, a second kind, a negation, and the model plans the turn as
before. The output is what the model would have returned; every server rule after it runs unchanged.

v2 adds follow-ups on the current conditions: the server's own follow-up words ("cái thứ 2", "so sánh", "rẻ hơn",
"bỏ điều kiện màu", "tương tự", "phối đồ", "thế còn ... thì sao"), a new kind (the old kind's filters are dropped by
for_new_kind, nam/nữ stays), another nam/nữ, and colour, size or budget merged into the conditions, as the prompt asks.
"""

import re
from typing import Any

from .contracts import ProductQuery, ShownProduct
from .followup import CHEAPER, ORDINALS, OUTFIT, POINTERS, RELAX, SIMILAR, THIS, referenced
from .intent import (
    KINDS,
    MEN,
    MEN_FOR,
    WEAK,
    WOMEN,
    WOMEN_FOR,
    find,
    for_new_kind,
    keep_shopper_words,
    kinds_of,
    read_intent,
    words,
)
from .shopping_help import CHEAPEST, OCCASIONS, TRAIT_FILTERS, vnd_budget

FASTPATH_VERSION = "vi-fastpath-v2"

# The store's colour words (ai_attributes.color, from COLORS_VI); two-word colours first. Matched with diacritics only:
# "do" may be đỏ or đó.
COLORS = ["xanh dương", "xanh navy", "xanh lá", "xanh ô liu", "xám than", "đỏ đô", "trắng ngà", "nhiều màu", "đen",
          "trắng", "xám", "đỏ", "xanh", "tím", "hồng", "be", "kem", "vàng", "nâu", "cam", "kaki"]
SIZES = {"xs", "s", "m", "l", "xl", "xxl", *(str(n) for n in range(26, 51))}
GENERIC = ["áo", "quần", "váy"]
FILLER = ["tìm", "tìm kiếm", "cho", "tôi", "mình", "em", "anh", "chị", "bạn", "muốn", "mua", "cần", "xem", "có", "nào",
          "một", "cái", "chiếc", "mẫu", "màu", "giúp", "với", "nhé", "nha", "ạ", "ơi", "shop", "các", "những", "loại",
          "gợi ý", "tư vấn", "đẹp", "hợp", "dành", "mặc", "để", "đi", "được", "hãy", "quà", "tặng", "làm"]
# Follow-up words of the server rules (followup.py) and of asking again ("thế còn cho nữ thì sao").
# Longest first, so "số" (unaccented "so") does not take the "so" of "so sánh".
FOLLOWUP = sorted([*THIS, *CHEAPER, *SIMILAR, *OUTFIT, *(p for phrases in RELAX.values() for p in phrases), *POINTERS,
                   *ORDINALS, "so sánh", "và", "đầu tiên", "cuối cùng", "đầu", "cuối", "còn", "thế", "thì", "sao", "đồ"],
                  key=lambda p: -len(words(p)))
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


def fast_output(message: str, previous: ProductQuery | None = None,
                shown: list[ShownProduct] | None = None) -> dict[str, Any] | None:
    """The Coordinator output for a fully recognised product request, or None (the model plans it)."""
    shown = shown or []
    if previous is not None and previous.alternatives:
        return None  # several kinds at once: the model keeps track of them
    first = previous is None and not shown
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
    if not tokens:
        return None
    specific, generic, _ = kinds_of(tokens)
    kinds = len(specific) + (0 if specific else len(generic))
    if kinds > 1 or (first and (kinds != 1 or not read_intent(message).get("subcategories"))):
        return None  # a first request names exactly one kind; a follow-up at most one
    covered: set[int] = set()
    if not first:
        # Relax phrases first ("không cần màu" is not a negation of a product), then the other follow-up words.
        for phrase in FOLLOWUP:
            _cover(tokens, covered, phrase)
        if referenced(message, shown):
            covered.update(i for i, t in enumerate(tokens) if t.isdigit() and 1 <= int(t) <= 10)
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
        covered.add(len(tokens) - 1)  # "không" only as the closing question word ("có ... không"), never a negation
    if len(covered) != len(tokens) or len(colors) > 1:
        return None  # an unknown word, or "đen hoặc trắng": the model decides
    attributes = {**({"color": colors} if colors else {}), **({"size": sizes} if sizes else {})}
    update: dict[str, Any] = {**({"attributes": attributes} if attributes else {}), **({"maxBudget": budget} if budget else {})}
    if first:
        # The kind and nam/nữ words, as the model is asked to write them ("áo sơ mi", "nam").
        update["terms"] = keep_shopper_words([], message)
    else:
        # A new kind starts from the old audience only; otherwise only a changed nam/nữ rewrites the terms. Without
        # conditions yet (products shown from a product page), the kind and nam/nữ named here, if any.
        trimmed = for_new_kind(previous, message)
        old = previous.terms if previous else []
        terms = keep_shopper_words(list(trimmed["terms"] if isinstance(trimmed, dict) else old), message)
        if terms != old:
            update["terms"] = terms
    return {"branch": "product", "conditionsUpdate": update, "resetConditions": False, "quantity": None,
            "policyQuery": None, "clarification": None}
