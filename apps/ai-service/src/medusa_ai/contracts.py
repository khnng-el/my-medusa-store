import re
from datetime import datetime
from typing import Annotated, Any, Literal, Self

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    SerializerFunctionWrapHandler,
    model_serializer,
    model_validator,
)
from pydantic.alias_generators import to_camel


def utf16_length(value: str) -> int:
    return len(value.encode("utf-16-le", errors="surrogatepass")) // 2


def trim_string(value: Any) -> Any:
    return value.strip() if isinstance(value, str) else value


Id = Annotated[str, Field(min_length=1, max_length=128, pattern=r"^[a-zA-Z0-9_-]+$")]
Currency = Annotated[str, Field(pattern=r"^[A-Z]{3}$")]
Amount = Annotated[str, Field(pattern=r"^(0|[1-9][0-9]{0,11})(\.[0-9]{1,4})?$")]
Trimmed = Annotated[str, BeforeValidator(trim_string), Field(min_length=1, max_length=128)]
Quantity = Annotated[int, Field(ge=1, le=100)]
Branch = Literal["clarify", "product", "policy", "combined"]
Role = Literal["coordinator", "product", "support", "advisor"]
Nonnegative = Annotated[int, Field(ge=0)]


class WireModel(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        alias_generator=to_camel,
        populate_by_name=True,
        revalidate_instances="always",
    )

    def wire(self) -> dict[str, Any]:
        return self.model_dump(by_alias=True, exclude_unset=True)


def unique(values: list[str]) -> list[str]:
    if len(set(values)) != len(values):
        raise ValueError("Duplicate IDs")
    return values


Ids = Annotated[list[Id], Field(max_length=20), AfterValidator(unique)]


class Budget(WireModel):
    amount: Amount
    currency: Currency
    operator: Literal["lt", "lte"] = "lte"
    scope: Literal["unit", "total"] = "unit"


class SalesContext(WireModel):
    region_id: Id
    sales_channel_id: Id
    currency: Currency


QueryTerms = Annotated[
    list[
        Annotated[
            str,
            BeforeValidator(lambda v: v.strip() if isinstance(v, str) else v),
            Field(min_length=1, max_length=128),
        ]
    ],
    Field(max_length=8),
]


class QueryAlternative(WireModel):
    """One product of a multi-product request; mirrors QueryAlternativeSchema in apps/backend/src/lib/ai/contracts.ts."""

    terms: QueryTerms
    attributes: dict[str, list[Trimmed]]

    @model_validator(mode="after")
    def bounds(self) -> Self:
        validate_attributes(self.attributes, filters=True)
        if any(key in {"__proto__", "constructor", "prototype"} for key in self.attributes):
            raise ValueError("Reserved attribute")
        if not self.terms and not self.attributes:
            raise ValueError("Empty alternative")
        return self


class ProductQuery(WireModel):
    terms: QueryTerms
    attributes: dict[str, list[Trimmed]]
    alternatives: Annotated[list[QueryAlternative], Field(min_length=1, max_length=3)] | None = None
    max_budget: Budget | None
    quantity: Quantity | None = None
    product_ids: Ids
    limit: Annotated[int, Field(ge=1, le=20)]

    @model_serializer(mode="wrap")
    def omit_absent_alternatives(self, handler: SerializerFunctionWrapHandler) -> dict[str, Any]:
        # Medusa's schema has no null for alternatives, and native checkpoints return results through model_dump()
        # (not wire()), so an absent value must never be written as null.
        data: dict[str, Any] = handler(self)
        if self.alternatives is None:
            data.pop("alternatives", None)
        return data

    @model_validator(mode="before")
    @classmethod
    def absent_alternatives(cls, value: Any) -> Any:
        # Checkpoints round-trip state through model_dump(), which writes alternatives=None; treat it as absent so the
        # wire form (sent to Medusa, whose schema has no null here) still omits the key.
        if isinstance(value, dict) and "alternatives" in value and value["alternatives"] is None:
            return {k: v for k, v in value.items() if k != "alternatives"}
        return value

    @model_validator(mode="after")
    def bounds(self) -> Self:
        validate_attributes(self.attributes, filters=True)
        for term in self.terms:
            if utf16_length(term) > 128:
                raise ValueError("Term too long")
        if "quantity" in self.model_fields_set and self.quantity is None:
            raise ValueError("Quantity cannot be null")
        if self.max_budget and self.max_budget.scope == "total" and self.quantity is None:
            raise ValueError("Total budget requires quantity")
        return self


def query_branches(query: ProductQuery) -> list[tuple[list[str], dict[str, list[str]]]]:
    """Each entry is a complete conjunctive filter; a product matches the query when it matches any entry."""
    if not query.alternatives:
        return [(list(query.terms), dict(query.attributes))]
    return [([*query.terms, *a.terms], {**query.attributes, **a.attributes}) for a in query.alternatives]


def validate_attributes(values: dict[str, Any], filters: bool = False) -> None:
    if len(values) > 16:
        raise ValueError("Too many attributes")
    for key, value in values.items():
        if not 1 <= utf16_length(key) <= 32:
            raise ValueError("Invalid attribute key")
        items = value if filters else [value]
        if filters and (not isinstance(items, list) or not 1 <= len(items) <= 8):
            raise ValueError("Invalid attribute filter")
        for item in items:
            if item is None and not filters:
                continue
            if (
                not isinstance(item, str)
                or utf16_length(item) > 128
                or (filters and not item.strip())
            ):
                raise ValueError("Invalid attribute value")


class EvidenceRef(WireModel):
    source_id: Id
    version: Id
    observed_at: str
    demo: bool

    @model_validator(mode="after")
    def timestamp(self) -> Self:
        if not re.fullmatch(
            r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(?::[0-9]{2}(?:\.[0-9]+)?)?Z",
            self.observed_at,
        ):
            raise ValueError("UTC timestamp required")
        datetime.fromisoformat(self.observed_at.replace("Z", "+00:00"))
        return self


class ProductFact(WireModel):
    product_id: Id
    variant_ids: Annotated[Ids, Field(min_length=1)]
    title: str
    attributes: dict[str, str | None]
    evidence: EvidenceRef

    @model_validator(mode="after")
    def bounds(self) -> Self:
        if not 1 <= utf16_length(self.title) <= 200:
            raise ValueError("Invalid title")
        validate_attributes(self.attributes)
        return self


class VariantQuote(WireModel):
    product_id: Id
    variant_id: Id
    amount: Amount | None
    currency: Currency
    quantity: Quantity
    availability: Literal["available", "unavailable", "unknown"]
    evidence: EvidenceRef


class PolicyPassage(WireModel):
    source_id: Id
    version: Id
    passage_id: Id
    text: str
    demo: bool

    @model_validator(mode="after")
    def bounds(self) -> Self:
        if not 1 <= utf16_length(self.text) <= 1500:
            raise ValueError("Invalid passage text")
        return self


class Citation(WireModel):
    passage_id: Id
    source_id: Id
    version: Id


class AssistantAnswer(WireModel):
    reply: str
    product_ids: Annotated[Ids, Field(max_length=10)]
    citations: Annotated[list[Citation], Field(max_length=8)]

    @model_validator(mode="after")
    def bounds(self) -> Self:
        if not 1 <= utf16_length(self.reply) <= 4000:
            raise ValueError("Invalid reply length")
        unique([c.passage_id for c in self.citations])
        return self


class Turn(WireModel):
    role: Literal["user", "assistant"]
    content: str

    @model_validator(mode="after")
    def bounds(self) -> Self:
        if not 1 <= utf16_length(self.content) <= 4000:
            raise ValueError("Invalid history length")
        return self


class ShownProduct(WireModel):
    """A product the last product answer showed, with its lowest verified price; written by Medusa, never by a model."""

    product_id: Id
    amount: Amount | None
    currency: Currency
    # Store sub category, audience collection and Vietnamese colour from Medusa; absent when unknown.
    kind: Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9-]{0,199}$")] | None = None
    audience: Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9-]{0,199}$")] | None = None
    color: Annotated[str, Field(min_length=1, max_length=40)] | None = None

    @model_serializer(mode="wrap")
    def omit_absent_traits(self, handler: SerializerFunctionWrapHandler) -> dict[str, Any]:
        # Medusa omits unknown traits (no null), so they must be omitted here too for identical digests.
        data: dict[str, Any] = handler(self)
        for key in ("kind", "audience", "color"):
            if data.get(key) is None:
                data.pop(key, None)
        return data


class ConversationState(WireModel):
    conditions: ProductQuery | None
    history: Annotated[list[Turn], Field(max_length=12)]
    shown: Annotated[list[ShownProduct], Field(max_length=10)] | None = None

    @model_serializer(mode="wrap")
    def omit_absent_shown(self, handler: SerializerFunctionWrapHandler) -> dict[str, Any]:
        # Medusa's schema has no null for shown (optional), like ProductQuery.alternatives.
        data: dict[str, Any] = handler(self)
        if self.shown is None:
            data.pop("shown", None)
        return data


class Usage(WireModel):
    input_tokens: Nonnegative | None
    output_tokens: Nonnegative | None
    model_calls: Nonnegative
    tool_calls: Nonnegative
    retries: Nonnegative
    total_ms: Annotated[float, Field(ge=0)]
    cost_usd: None


class Step(WireModel):
    """One display-only step of a turn for the "Hành trình xử lý" panel: fixed vocabulary and whole milliseconds, so
    nothing a model wrote can appear here, and Python and Medusa canonicalise it identically for receipts."""

    agent: Literal["coordinator", "product", "support", "advisor", "compose", "medusa"]
    kind: Literal["model", "tool", "rule", "route", "compose", "verify"]
    name: Id | None
    ms: Annotated[int, Field(ge=0, le=60000)]
    status: Literal["ok", "error"]


class ChatResult(AssistantAnswer):
    next_state: ConversationState
    trace_id: Id
    usage: Usage
    steps: Annotated[list[Step], Field(max_length=24)] | None = None

    @model_serializer(mode="wrap")
    def omit_absent_steps(self, handler: SerializerFunctionWrapHandler) -> dict[str, Any]:
        data: dict[str, Any] = handler(self)
        if self.steps is None:
            data.pop("steps", None)
        return data


class ChatRequest(WireModel):
    version: Literal["python-chat-v1"]
    message: str
    trace_id: Id
    sales: SalesContext
    state: ConversationState

    @model_validator(mode="after")
    def bounds(self) -> Self:
        if not 1 <= utf16_length(self.message.strip()) <= 2000:
            raise ValueError("Invalid message")
        self.message = self.message.strip()
        return self


class Claim(WireModel):
    text: str
    citation: Citation

    @model_validator(mode="after")
    def bounds(self) -> Self:
        if not 1 <= utf16_length(self.text) <= 1500:
            raise ValueError("Invalid claim")
        return self


class SupportEvidence(WireModel):
    version: Literal["support-evidence-v1"]
    status: Literal["supported", "partial", "insufficient"]
    claims: Annotated[list[Claim], Field(max_length=8)]

    @model_validator(mode="after")
    def coverage(self) -> Self:
        if (self.status == "insufficient") != (len(self.claims) == 0):
            raise ValueError("Invalid coverage")
        unique([c.citation.passage_id for c in self.claims])
        return self


class Selection(WireModel):
    product_id: Id
    variant_id: Id
    fact_ref: EvidenceRef
    quote_ref: EvidenceRef


class AdvisorEvidence(WireModel):
    version: Literal["advisor-evidence-v1"]
    mode: Literal["recommend", "compare"]
    status: Literal["selected", "no-match", "insufficient"]
    products: Annotated[list[Selection], Field(max_length=10)]
    policy: SupportEvidence

    @model_validator(mode="after")
    def coverage(self) -> Self:
        if (self.status == "selected") != (len(self.products) > 0):
            raise ValueError("Invalid selections/status")
        unique([p.product_id for p in self.products])
        return self


class ProductEvidence(WireModel):
    facts: Annotated[list[ProductFact], Field(max_length=20)]
    quotes: Annotated[list[VariantQuote], Field(max_length=20)]


class ConditionsUpdate(WireModel):
    terms: list[Trimmed] | None = None
    attributes: dict[str, list[Trimmed] | None] | None = None
    alternatives: Annotated[list[QueryAlternative], Field(max_length=3)] | None = None
    max_budget: Budget | None = None
    product_ids: Ids | None = None
    limit: Annotated[int, Field(ge=1, le=20)] | None = None

    @model_validator(mode="after")
    def bounds(self) -> Self:
        for key in self.model_fields_set - {"max_budget"}:
            if getattr(self, key) is None:
                raise ValueError("Update field cannot be null")
        if self.attributes:
            validate_attributes(
                {k: v for k, v in self.attributes.items() if v is not None}, filters=True
            )
            if len(self.attributes) > 16 or any(
                not 1 <= utf16_length(k) <= 32 for k in self.attributes
            ):
                raise ValueError("Invalid attributes")
        if self.terms is not None and (
            len(self.terms) > 8 or any(not 1 <= utf16_length(t.strip()) <= 128 for t in self.terms)
        ):
            raise ValueError("Invalid terms")
        return self


class CoordinatorOutput(WireModel):
    branch: Branch
    conditions_update: ConditionsUpdate
    reset_conditions: bool
    quantity: Quantity | None
    policy_query: str | None
    clarification: str | None

    @model_validator(mode="after")
    def routing(self) -> Self:
        if (
            (self.branch == "clarify") != (self.clarification is not None)
            or (self.branch in {"policy", "combined"}) != (self.policy_query is not None)
            or (
                self.branch == "policy"
                and (self.conditions_update.model_fields_set or self.reset_conditions)
            )
        ):
            raise ValueError("Inconsistent routing")
        if self.policy_query is not None:
            if not 1 <= utf16_length(self.policy_query.strip()) <= 500:
                raise ValueError("Invalid policy query")
            self.policy_query = self.policy_query.strip()
        if self.clarification is not None:
            if not 1 <= utf16_length(self.clarification.strip()) <= 1000:
                raise ValueError("Invalid clarification")
            self.clarification = self.clarification.strip()
        return self


class CoordinatorPlan(WireModel):
    branch: Branch
    conditions: ProductQuery | None
    quantity: Quantity
    policy_query: str | None
    clarification: str | None
    # Server-written advice placed before the product answer (size advice); never model text.
    notice: str | None = None
    # Products to leave out of the answer ("mẫu tương tự" should not repeat the product it is like).
    exclude: Annotated[list[Id], Field(max_length=10)] | None = None
    # "rẻ nhất": order the answer by price instead of relevance.
    sort: Literal["price"] | None = None

    @model_serializer(mode="wrap")
    def omit_absent_notice(self, handler: SerializerFunctionWrapHandler) -> dict[str, Any]:
        data: dict[str, Any] = handler(self)
        for key in ("notice", "exclude", "sort"):
            if data.get(key) is None:
                data.pop(key, None)
        return data


class ToolCall(WireModel):
    id: Id
    name: Id
    arguments: dict[str, Any]


class TokenUsage(WireModel):
    input_tokens: Nonnegative | None
    output_tokens: Nonnegative | None


class ModelResponse(WireModel):
    model: Id
    content: str | None
    tool_calls: Annotated[list[ToolCall], Field(max_length=6)]
    finish_reason: Literal["stop", "tool_calls"]
    usage: TokenUsage

    @model_validator(mode="after")
    def bounds(self) -> Self:
        if self.content is not None and utf16_length(self.content) > 16000:
            raise ValueError("Invalid model content")
        unique([t.id for t in self.tool_calls])
        if (self.finish_reason == "tool_calls") != bool(self.tool_calls):
            raise ValueError("Invalid finish reason")
        if not self.tool_calls and not (self.content and self.content.strip()):
            raise ValueError("Empty model content")
        return self


class CatalogGet(WireModel):
    product_ids: Annotated[Ids, Field(min_length=1)]


class CommerceQuote(WireModel):
    variant_ids: Annotated[Ids, Field(min_length=1)]
    quantity: Quantity


class KnowledgeRetrieve(WireModel):
    query: str
    limit: Annotated[int, Field(ge=1, le=8)]

    @model_validator(mode="after")
    def bounds(self) -> Self:
        if not 1 <= utf16_length(self.query.strip()) <= 500:
            raise ValueError("Invalid knowledge query")
        self.query = self.query.strip()
        return self
