import unicodedata
from dataclasses import dataclass
from typing import Any

from pydantic import TypeAdapter, ValidationError

from .contracts import (
    AdvisorEvidence,
    AssistantAnswer,
    EvidenceRef,
    PolicyPassage,
    ProductEvidence,
    ProductFact,
    ProductQuery,
    SalesContext,
    SupportEvidence,
    VariantQuote,
    WireModel,
    query_branches,
)
from .errors import AiError, ErrorCode
from .money import within_budget


def parse[T: WireModel](model: type[T], value: Any, code: ErrorCode = "invalid_output") -> T:
    try:
        return model.model_validate(value.wire() if isinstance(value, model) else value)
    except ValidationError:
        raise AiError(code) from None


def normalize_text(value: str) -> str:
    return (
        "".join(c for c in unicodedata.normalize("NFD", value) if not "\u0300" <= c <= "\u036f")
        .replace("đ", "d")
        .replace("Đ", "D")
        .lower()
        .strip()
    )


def attribute_matches(requested: str, actual: str) -> bool:
    """A requested value matches the product's value or a more specific one ("xanh" matches "xanh navy", not the reverse)."""
    wanted, value = normalize_text(requested), normalize_text(actual)
    return value == wanted or (bool(wanted) and value.startswith(f"{wanted} "))


def assert_passages(value: Any) -> list[PolicyPassage]:
    try:
        raw = [p.wire() if isinstance(p, PolicyPassage) else p for p in value]
        passages = TypeAdapter(list[PolicyPassage]).validate_python(raw, strict=True)
    except (ValidationError, TypeError):
        raise AiError("invalid_output") from None
    if len(passages) > 8 or len({p.passage_id for p in passages}) != len(passages):
        raise AiError("invalid_output")
    sources: dict[str, tuple[str, bool]] = {}
    for passage in passages:
        if not passage.text.strip() or (
            passage.source_id in sources
            and sources[passage.source_id] != (passage.version, passage.demo)
        ):
            raise AiError("invalid_output")
        sources[passage.source_id] = (passage.version, passage.demo)
    return passages


def render_support(value: Any, sources: Any) -> dict[str, Any]:
    evidence = parse(SupportEvidence, value)
    passages = assert_passages(sources)
    verified = []
    for claim in evidence.claims:
        passage = next(
            (
                p
                for p in passages
                if p.passage_id == claim.citation.passage_id
                and p.source_id == claim.citation.source_id
                and p.version == claim.citation.version
            ),
            None,
        )
        if passage is None or claim.text != passage.text:
            raise AiError("invalid_output")
        verified.append(passage)
    reply = "Chưa có đủ nguồn chính sách phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau."
    if verified:
        replies = []
        for index, passage in enumerate(verified, 1):
            label = "chính sách demo" if passage.demo else "chính sách"
            replies.append(
                f"Thông tin từ nguồn {label}:\n{passage.text}"
                if len(verified) == 1
                else f"Nguồn {index} ({label}):\n{passage.text}"
            )
        reply = "\n\n".join(replies)
        if evidence.status == "partial":
            reply += "\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
    answer = parse(
        AssistantAnswer,
        {
            "reply": reply,
            "productIds": [],
            "citations": [c.citation.wire() for c in evidence.claims],
        },
    )
    return {"answer": answer.wire(), "status": evidence.status, "claimCount": len(verified)}


@dataclass(frozen=True)
class PreparedAdvice:
    evidence: ProductEvidence
    conditions: ProductQuery
    sales: SalesContext
    passages: list[PolicyPassage]


def prepare_advisor(value: Any, conditions: Any, sales: Any, sources: Any) -> PreparedAdvice:
    query, context = (
        parse(ProductQuery, conditions, "invalid_input"),
        parse(SalesContext, sales, "invalid_input"),
    )
    evidence = parse(ProductEvidence, value)
    passages = assert_passages(sources)
    if query.max_budget and query.max_budget.currency != context.currency:
        raise AiError("currency_mismatch")
    variants = [v for f in evidence.facts for v in f.variant_ids]
    versions: dict[str, tuple[str, bool]] = {}
    references: list[EvidenceRef | PolicyPassage] = [
        *(f.evidence for f in evidence.facts),
        *(q.evidence for q in evidence.quotes),
        *passages,
    ]
    for source in references:
        current = (source.version, source.demo)
        if source.source_id in versions and versions[source.source_id] != current:
            raise AiError("invalid_output")
        versions[source.source_id] = current
    if (
        len({f.product_id for f in evidence.facts}) != len(evidence.facts)
        or len(set(variants)) != len(variants)
        or len({q.variant_id for q in evidence.quotes}) != len(evidence.quotes)
        or (
            query.product_ids and any(f.product_id not in query.product_ids for f in evidence.facts)
        )
        or any(
            q.currency != context.currency
            or q.quantity != (query.quantity or 1)
            or not any(
                f.product_id == q.product_id
                and q.variant_id in f.variant_ids
                and f.evidence.demo == q.evidence.demo
                for f in evidence.facts
            )
            for q in evidence.quotes
        )
    ):
        raise AiError("invalid_output")
    return PreparedAdvice(evidence, query, context, passages)


def eligible(fact: ProductFact, quote: VariantQuote, query: ProductQuery) -> bool:
    if query.max_budget and not within_budget(quote.amount, quote.quantity, query.max_budget):
        return False
    def fits(attributes: dict[str, list[str]]) -> bool:
        for key, values in attributes.items():
            value = fact.attributes.get(key)
            if (
                value
                and value.strip()
                and not any(attribute_matches(candidate, value) for candidate in values)
            ):
                return False
        return True

    return any(fits(attributes) for _, attributes in query_branches(query))


def known_attribute(fact: ProductFact, key: str) -> str | None:
    value = fact.attributes.get(key)
    return value if value and value.strip() else None


def render_advisor(value: Any, prepared: PreparedAdvice, policy_requested: bool) -> dict[str, Any]:
    decision = parse(AdvisorEvidence, value)
    query, evidence = prepared.conditions, prepared.evidence
    if len(decision.products) > query.limit or (
        not policy_requested and decision.policy.status != "insufficient"
    ):
        raise AiError("invalid_output")
    selections = []
    for selection in decision.products:
        fact = next((f for f in evidence.facts if f.product_id == selection.product_id), None)
        quote = next(
            (
                q
                for q in evidence.quotes
                if q.variant_id == selection.variant_id and q.product_id == selection.product_id
            ),
            None,
        )
        if (
            fact is None
            or quote is None
            or selection.fact_ref != fact.evidence
            or selection.quote_ref != quote.evidence
            or not eligible(fact, quote, query)
        ):
            raise AiError("invalid_output")
        selections.append((fact, quote))
    if decision.status == "no-match" and any(
        eligible(next(f for f in evidence.facts if f.product_id == q.product_id), q, query)
        for q in evidence.quotes
    ):
        raise AiError("invalid_output")
    policy = render_support(decision.policy, prepared.passages)
    reply = (
        "Chưa tìm thấy lựa chọn có báo giá đáp ứng điều kiện hiện tại. Bạn có thể nới điều kiện màu, kích thước hoặc ngân sách."
        if decision.status == "no-match"
        else "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
    )
    if selections:
        cards = []
        for index, (fact, quote) in enumerate(selections, 1):
            # An attribute is listed when the product has a value for it or the shopper asked for it; a size that differs
            # between variants is not "missing" data, so it is not shown as "chưa có dữ liệu" unless requested.
            requested = {k for _, a in query_branches(query) for k in a}
            keys = sorted({k for k in fact.attributes if known_attribute(fact, k)} | requested)
            attrs = "; ".join(
                f"{key}: {known_attribute(fact, key) or 'chưa có dữ liệu'}" for key in keys
            )
            missing = any(known_attribute(fact, key) is None for key in query.attributes)
            price = (
                "Giá: chưa có dữ liệu"
                if quote.amount is None
                else f"Báo giá: {quote.amount} {quote.currency} (tổng cho {quote.quantity} sản phẩm)"
            )
            availability = {
                "available": "đủ số lượng theo dữ liệu nguồn",
                "unavailable": "không đủ số lượng theo dữ liệu nguồn",
                "unknown": "chưa xác minh",
            }[quote.availability]
            cards.append(
                f"{index}. {fact.title}"
                + (" (dữ liệu demo)" if fact.evidence.demo else "")
                + "\n"
                + (f"Thuộc tính từ nguồn: {attrs}\n" if attrs else "Thuộc tính: chưa có dữ liệu\n")
                + ("Một số yêu cầu chưa đủ dữ liệu đối chiếu.\n" if missing else "")
                + f"{price}\nTồn kho: {availability}"
            )
        reply = (
            ("So sánh" if decision.mode == "compare" else "Các lựa chọn có thể cân nhắc")
            + " từ nguồn sản phẩm:\n"
            + "\n\n".join(cards)
            + "\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
        )
    if policy_requested:
        reply += "\n\n" + policy["answer"]["reply"]
    answer = parse(
        AssistantAnswer,
        {
            "reply": reply,
            "productIds": [f.product_id for f, _ in selections],
            "citations": policy["answer"]["citations"] if policy_requested else [],
        },
    )
    return {
        "answer": answer.wire(),
        "status": decision.status,
        "selectionCount": len(selections),
        "supportStatus": policy["status"],
        "claimCount": policy["claimCount"],
    }
