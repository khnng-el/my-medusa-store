"""vi-fastpath-v1/v2: a product request that the rules read completely is planned without the Coordinator model.

Conservative on purpose: every word of the message must be recognised (a kind, nam/nữ, a colour, a size, a budget in
USD or dong, a pattern, sleeve or occasion, "rẻ nhất", or a filler word such as "tìm", "cho", "mình"). One unknown word,
a number that is not a size, a budget or a shown product, a second kind, a negation, and the model plans the turn as
before. The output is what the model would have returned; every server rule after it runs unchanged.

v3: an unaccented colour right after "màu" ("mau den"), one mistyped letter in a kind word ("thunn"), "có mũ", body
measures and size questions (answered by the size advice rule), a too general first message (asked back) and a
policy-only question (routed to Support, which still answers with the model).

v4 (vi-unaccented-v1): a message typed without any diacritics, as many shoppers type. Filler words are read without
accents too (except "tim", tìm or tím, past the first word, and "nhung", "hay"), a USD budget in "duoi 30 do", and a
colour right after the kind or nam/nữ ("chan vay den"); "do" (đỏ or đó) and a closing "hong" (hồng or "hông") are not.

v2 adds follow-ups on the current conditions: the server's own follow-up words ("cái thứ 2", "so sánh", "rẻ hơn",
"bỏ điều kiện màu", "tương tự", "phối đồ", "thế còn ... thì sao"), a new kind (the old kind's filters are dropped by
for_new_kind, nam/nữ stays), another nam/nữ, and colour, size or budget merged into the conditions, as the prompt asks.
"""

import re
from typing import Any

from .contracts import ProductQuery, ShownProduct
from .followup import CHEAPER, ORDINALS, OUTFIT, POINTERS, RELAX, SIMILAR, THIS, referenced
from .grounding import normalize_text
from .intent import (
    KINDS,
    MEN,
    MEN_FOR,
    WEAK,
    WOMEN,
    WOMEN_FOR,
    find,
    for_new_kind,
    has,
    keep_shopper_words,
    kinds_of,
    read_intent,
    words,
)
from .shopping_help import (
    CHEAPEST,
    CLARIFY_TEXT,
    OCCASIONS,
    SIZE_QUESTION,
    TRAIT_FILTERS,
    body_measure,
    is_vague_message,
    unaccented,
    vnd_budget,
)

FASTPATH_VERSION = "vi-fastpath-v4"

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
# Body measures as size_advice reads them ("1m70", "1.7m", "170cm", "65kg"); the number after "cao"/"nặng" too.
MEASURES = re.compile(r"\b[12]\s*m\s*\d{1,2}\b|\b[12][.,]\d{1,2}\s*m\b|\b(?:1\d{2}|20\d)\s*cm\b"
                      r"|\b\d{2,3}\s*(?:kg|ký|kí|ky|ki|kilo|cân|can)\b|(?<=cao )\d{3}\b|(?<=nặng )\d{2,3}\b", re.IGNORECASE)
MEASURE_WORDS = ["cao", "nặng", "người", "thì", "gì", "nào", "vừa"]
HOOD = ["có mũ", "có nón", "trùm đầu"]  # a search word: the catalog synonyms read "áo khoác có mũ" as a hoodie
# Kind words (without accents) that a doubled letter is corrected to: "thunn" -> thun, "jeanss" -> jeans, "aoo" -> áo.
TYPO_VOCAB = {normalize_text(w) for _, phrases in KINDS + WEAK for p in phrases for w in words(p)} | {"ao", "quan", "vay"}
POLICY = ["chính sách", "đổi trả", "đổi hàng", "trả hàng", "hoàn tiền", "hoàn hàng", "bảo hành", "giao hàng",
          "vận chuyển", "phí ship", "phí giao hàng", "thanh toán", "đổi size"]
POLICY_WORDS = ["như thế nào", "thế nào", "ra sao", "bao lâu", "mấy ngày", "bao nhiêu", "mua rồi", "là gì", "cửa hàng",
                "sản phẩm", "rồi", "gì", "nếu", "khi", "của", "hàng", "không", "phải", "trong", "sao", "thì", "mất", "phí",
                "ở", "đâu", "về", "như", "thế"]
USD = re.compile(r"(dưới|duoi|không quá|khong qua|tối đa|toi da)\s*\$?\s*(\d{1,4}(?:[.,]\d{1,2})?)\s*"
                 r"(đô la|do la|đô|do|usd|dollar|\$)(?!\w)", re.IGNORECASE)
# Unaccented words that are not filler: "tim" past the first word is tím, "nhung" is velvet, "hay" is "or".
PLAIN_NOT_FILLER = {"tim", "nhung", "hay"}


def _cover(tokens: list[str], covered: set[int], phrase: str, exact: bool = False) -> bool:
    """Marks every occurrence of the phrase; exact means the words must carry the same diacritics."""
    parts, found = words(phrase), False
    for i in range(len(tokens) - len(parts) + 1):
        window = tokens[i: i + len(parts)]
        if (window == parts if exact else find(window, phrase) == 0) and not covered & set(range(i, i + len(parts))):
            covered.update(range(i, i + len(parts)))
            found = True
    return found


def corrected(message: str) -> str:
    """The message with a kind word typed with one doubled letter corrected ("ao thunn nam" -> "ao thun nam"). Only
    this typo: a looser correction turns ordinary words into kinds ("khong" is one letter from "phong")."""
    out = []
    for token in words(message):
        plain = normalize_text(token)
        fixed = {plain[:i] + plain[i + 1:] for i in range(len(plain) - 1) if plain[i] == plain[i + 1]} & TYPO_VOCAB
        out.append(fixed.pop() if plain not in TYPO_VOCAB and len(fixed) == 1 else token)
    return " ".join(out)


def _policy_output(message: str) -> dict[str, Any] | None:
    """A question only about the store's policies: routed to Support (which retrieves and answers with citations)."""
    tokens = words(message)
    if not has(tokens, POLICY) or read_intent(message):
        return None  # with a product it is a combined question: the model plans it
    covered: set[int] = set()
    for phrase in sorted([*POLICY, *POLICY_WORDS, *FILLER], key=lambda p: -len(words(p))):
        _cover(tokens, covered, phrase)
    if len(covered) != len(tokens):
        return None
    return {"branch": "policy", "conditionsUpdate": {}, "resetConditions": False, "quantity": None,
            "policyQuery": message.strip()[:500], "clarification": None}


def fast_output(message: str, previous: ProductQuery | None = None,
                shown: list[ShownProduct] | None = None) -> dict[str, Any] | None:
    """The Coordinator output for a fully recognised request, or None (the model plans it)."""
    shown = shown or []
    policy = _policy_output(message)
    if policy:
        return policy
    if previous is None and not shown and is_vague_message(message):
        # "tư vấn cho tôi đồ đẹp": the store's question back, as the ask-back rule would put it.
        return {"branch": "clarify", "conditionsUpdate": {}, "resetConditions": False, "quantity": None,
                "policyQuery": None, "clarification": CLARIFY_TEXT}
    return _product_output(message, previous, shown)


def _product_output(message: str, previous: ProductQuery | None, shown: list[ShownProduct]) -> dict[str, Any] | None:
    if previous is not None and previous.alternatives:
        return None  # several kinds at once: the model keeps track of them
    first = previous is None and not shown
    text = message.strip()
    budget: dict[str, Any] | None = None
    usd = USD.search(text)
    if usd:
        budget = {"amount": usd.group(2).replace(",", "."), "currency": "USD",
                  "operator": "lt" if usd.group(1).lower() in {"dưới", "duoi"} else "lte", "scope": "unit"}
        text = text[: usd.start()] + " " + text[usd.end():]
    elif vnd_budget(text):
        # The dong budget is converted by the coordinator's own rule; here its words only need to be recognised.
        text = re.sub(r"(dưới|duoi|không quá|khong qua|tối đa|toi da)\s*\d+(?:[.,]\d+)*\s*"
                      r"(k|nghìn|nghin|ngàn|ngan|tr|triệu|trieu|đ|d|đồng|dong|vnd)(?!\w)", " ", text,
                      flags=re.IGNORECASE)
    # Height and weight go to the size advice rule, which reads them from the original message.
    measured = body_measure(message) != (None, None)
    if measured:
        text = MEASURES.sub(" ", text)
    text = corrected(text)
    message = corrected(message)
    tokens = words(text)
    if not tokens:
        return None
    plain = unaccented(tokens)
    if not first and find(tokens, "mau do") >= 0:
        return None  # "con mau do khong": màu đỏ or mẫu đó, the model decides
    specific, generic, _ = kinds_of(tokens)
    kinds = len(specific) + (0 if specific else len(generic))
    if kinds > 1 or (first and not measured and (kinds != 1 or not read_intent(message).get("subcategories"))):
        return None  # a first request names exactly one kind (or gives measures); a follow-up at most one
    covered: set[int] = set()
    for phrase in SIZE_QUESTION:
        _cover(tokens, covered, phrase)
    hood = any(_cover(tokens, covered, phrase) for phrase in HOOD)
    if measured:
        for phrase in MEASURE_WORDS:
            _cover(tokens, covered, phrase)
    # Kinds of several words before the follow-up words, so "số" does not take the "so" of "ao so mi".
    before = set(covered)
    for _, phrases in KINDS + WEAK:
        for phrase in phrases:
            if len(words(phrase)) > 1:
                _cover(tokens, covered, phrase)
    named = covered - before  # the kind and nam/nữ words
    if not first:
        # Relax phrases first ("không cần màu" is not a negation of a product), then the other follow-up words.
        for phrase in FOLLOWUP:
            _cover(tokens, covered, phrase)
        if referenced(message, shown):
            covered.update(i for i, t in enumerate(tokens) if t.isdigit() and 1 <= int(t) <= 10)
    before = set(covered)
    for _, phrases in KINDS + WEAK:
        for phrase in phrases:
            _cover(tokens, covered, phrase)
    for phrase in [*GENERIC, *MEN, *WOMEN]:
        _cover(tokens, covered, phrase)
    named |= covered - before
    for phrase in [*MEN_FOR, *WOMEN_FOR, *CHEAPEST]:
        _cover(tokens, covered, phrase)
    for table in TRAIT_FILTERS.values():
        for phrases, _ in table:
            for phrase in phrases:
                _cover(tokens, covered, phrase)
    for phrases, _ in OCCASIONS:
        for phrase in phrases:
            _cover(tokens, covered, phrase)
    colors = [c for c in COLORS if _cover(tokens, covered, c, exact=True)]
    # Without accents a colour is read right after "màu" ("mau den" is đen) or, in a message typed without any accents,
    # right after the kind or nam/nữ ("chan vay den"). A "mau" that a follow-up already read as "mẫu" ("con mau den
    # khong") still introduces a colour, but then, as after a kind, a bare "do" may be đỏ or đó and a closing "hong"
    # may be "hông".
    for i in range(len(tokens)):
        after_mau = i > 0 and tokens[i - 1] in {"màu", "mau"}
        if i in covered or not (after_mau or (plain and i - 1 in named)):
            continue
        own = after_mau and i - 1 not in covered  # "màu" is read together with the colour
        for color in COLORS:
            parts = [normalize_text(p) for p in words(color)]
            span = set(range(i - own, i + len(parts)))
            if tokens[i: i + len(parts)] != parts or covered & span:
                continue
            if not own and (parts == ["do"] or (parts == ["hong"] and i == len(tokens) - 1)):
                break
            covered.update(span)
            colors.append(color)
            break
    sizes = []
    for i, token in enumerate(tokens[:-1]):
        if token in {"size", "cỡ", "co"} and tokens[i + 1] in SIZES:
            covered.update({i, i + 1})
            sizes.append(tokens[i + 1].upper())
    for phrase in FILLER:
        _cover(tokens, covered, phrase, exact=True)
        if plain and normalize_text(phrase) not in PLAIN_NOT_FILLER:
            _cover(tokens, covered, normalize_text(phrase), exact=True)
    if plain and tokens[0] == "tim":
        covered.add(0)  # "tim ..." at the start is tìm
    if tokens[-1] in {"không", "khong"}:
        covered.add(len(tokens) - 1)  # "không" only as the closing question word ("có ... không"), never a negation
    if len(covered) != len(tokens) or len(colors) > 1:
        return None  # an unknown word, or "đen hoặc trắng": the model decides
    attributes = {**({"color": colors} if colors else {}), **({"size": sizes} if sizes else {})}
    update: dict[str, Any] = {**({"attributes": attributes} if attributes else {}), **({"maxBudget": budget} if budget else {})}
    if first:
        # The kind and nam/nữ words, as the model is asked to write them ("áo sơ mi", "nam").
        terms = keep_shopper_words([], message) + (["có mũ"] if hood else [])
        if terms:
            update["terms"] = terms
    else:
        # A new kind starts from the old audience only; otherwise only a changed nam/nữ rewrites the terms. Without
        # conditions yet (products shown from a product page), the kind and nam/nữ named here, if any.
        trimmed = for_new_kind(previous, message)
        old = previous.terms if previous else []
        terms = keep_shopper_words(list(trimmed["terms"] if isinstance(trimmed, dict) else old), message)
        terms += ["có mũ"] if hood and "có mũ" not in terms else []
        if terms != old:
            update["terms"] = terms
    return {"branch": "product", "conditionsUpdate": update, "resetConditions": False, "quantity": None,
            "policyQuery": None, "clarification": None}
