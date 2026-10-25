import json
import time
from decimal import Decimal
from typing import Any

from pydantic import TypeAdapter

from ..contracts import (
    CatalogGet,
    ChatRequest,
    CommerceQuote,
    CoordinatorPlan,
    ProductEvidence,
    ProductFact,
    ProductQuery,
    VariantQuote,
    WireModel,
)
from ..errors import AiError
from ..grounding import parse, prepare_advisor
from ..ports import ModelRequest
from ..prompts import PROMPT_VERSIONS, PROMPTS
from ..runtime import RunContext, call_model, parse_json

TOOL_MODELS: list[tuple[str, str, type[WireModel]]] = [
    (
        "catalog_search",
        "Search with the exact trusted query, sales scope fixed by server.",
        ProductQuery,
    ),
    ("catalog_get", "Get requested products by ID; no filters or budget.", CatalogGet),
    (
        "commerce_quote",
        "Quote trusted variants, total amount for requested quantity.",
        CommerceQuote,
    ),
]
TOOLS = [
    {"name": name, "description": description, "parameters": model.model_json_schema(by_alias=True)}
    for name, description, model in TOOL_MODELS
]


async def execute(
    name: str,
    arguments: Any,
    plan: CoordinatorPlan,
    request: ChatRequest,
    context: RunContext,
    facts: dict[str, ProductFact],
    quotes: dict[str, VariantQuote],
) -> list[dict[str, Any]]:
    """Runs one validated tool call against Medusa and checks its result; shared by both selection modes."""
    query = plan.conditions
    assert query is not None
    start = time.monotonic()
    await context.reserve("tool")
    try:
        if name in {"catalog_search", "catalog_get"}:
            if name == "catalog_search":
                raw = await context.catalog.search(
                    query.model_copy(deep=True), request.sales.model_copy(deep=True)
                )
                maximum = query.limit
                allowed_ids = query.product_ids
            else:
                ids = parse(CatalogGet, arguments, "invalid_input").product_ids
                raw = await context.catalog.get_products(
                    ids, request.sales.model_copy(deep=True), query.model_copy(deep=True)
                )
                maximum, allowed_ids = 20, ids
            result_facts = TypeAdapter(list[ProductFact]).validate_python(raw, strict=True)
            if (
                len(result_facts) > maximum
                or len({f.product_id for f in result_facts}) != len(result_facts)
                or (allowed_ids and any(f.product_id not in allowed_ids for f in result_facts))
            ):
                raise AiError("invalid_output")
            facts.update({f.product_id: f for f in result_facts})
            output = [f.wire() for f in result_facts]
        else:
            quote_args = parse(CommerceQuote, arguments, "invalid_input")
            raw = await context.commerce.quote(
                quote_args.variant_ids,
                request.sales.model_copy(deep=True),
                quote_args.quantity,
            )
            result_quotes = TypeAdapter(list[VariantQuote]).validate_python(raw, strict=True)
            if (
                len(result_quotes) > 20
                or len({q.variant_id for q in result_quotes}) != len(result_quotes)
                or any(
                    q.variant_id not in quote_args.variant_ids
                    or q.quantity != plan.quantity
                    or q.currency != request.sales.currency
                    or not any(
                        f.product_id == q.product_id and q.variant_id in f.variant_ids
                        for f in facts.values()
                    )
                    for q in result_quotes
                )
            ):
                raise AiError("invalid_output")
            quotes.update({q.variant_id: q for q in result_quotes})
            output = [q.wire() for q in result_quotes]
        context.record(
            "tool",
            "product",
            PROMPT_VERSIONS["product"],
            status="ok",
            durationMs=(time.monotonic() - start) * 1000,
            tool=name,
        )
        return output
    except Exception as error:
        safe = error if isinstance(error, AiError) else AiError("invalid_output")
        context.record(
            "tool",
            "product",
            PROMPT_VERSIONS["product"],
            status="error",
            durationMs=(time.monotonic() - start) * 1000,
            tool=name,
            code=safe.code,
        )
        raise safe from None


def lookup_only(query: ProductQuery) -> bool:
    """Explicit product ids without any filter are read with catalog_get; everything else is a search."""
    return bool(query.product_ids) and not (
        query.terms or query.attributes or query.alternatives or query.max_budget
    )


def spread_variants(facts: list[ProductFact], limit: int = 20) -> list[str]:
    """Up to `limit` variants taken round-robin across products, so every product gets a quote before any gets two."""
    chosen: list[str] = []
    for depth in range(max((len(f.variant_ids) for f in facts), default=0)):
        for fact in facts:
            if depth < len(fact.variant_ids) and len(chosen) < limit:
                chosen.append(fact.variant_ids[depth])
    return chosen


def in_stock_first(facts: list[ProductFact], quotes: list[VariantQuote],
                   by_price: bool = False) -> tuple[list[ProductFact], list[VariantQuote]]:
    """Products with an available size before sold-out ones, and available sizes before others (stable otherwise),
    so the answer leads with what the shopper can buy. With by_price ("rẻ nhất"), the lowest quoted price comes first
    within each group. Only the order changes; nothing is dropped."""
    available = {q.product_id for q in quotes if q.availability == "available"}
    lowest: dict[str, Decimal] = {}
    for q in quotes:
        if by_price and q.amount is not None:
            lowest[q.product_id] = min(lowest.get(q.product_id, Decimal(q.amount)), Decimal(q.amount))
    return (sorted(facts, key=lambda f: (f.product_id not in available, lowest.get(f.product_id, Decimal("Infinity")))),
            sorted(quotes, key=lambda q: q.availability != "available"))


async def product_task_server(
    plan: CoordinatorPlan, request: ChatRequest, context: RunContext
) -> ProductEvidence:
    """Server tool selection: the same search-then-quote the Product agent performs, without its two model calls.
    The Product agent only decided to search (arguments were already server-filled) and to quote the found variants."""
    query = plan.conditions
    if query is None or plan.branch not in {"product", "combined"}:
        raise AiError("invalid_input")
    facts: dict[str, ProductFact] = {}
    quotes: dict[str, VariantQuote] = {}
    if lookup_only(query):
        await execute("catalog_get", {"productIds": query.product_ids}, plan, request, context, facts, quotes)
    else:
        await execute("catalog_search", query.wire(), plan, request, context, facts, quotes)
    for product_id in plan.exclude or []:
        facts.pop(product_id, None)  # "mẫu tương tự" leaves out the product it is like
    variants = spread_variants(list(facts.values()))
    if variants:
        arguments = {"variantIds": variants, "quantity": plan.quantity}
        await execute("commerce_quote", arguments, plan, request, context, facts, quotes)
    ordered_facts, ordered_quotes = in_stock_first(list(facts.values()), list(quotes.values()), plan.sort == "price")
    evidence = ProductEvidence(facts=ordered_facts, quotes=ordered_quotes)
    prepare_advisor(evidence, query, request.sales, [])
    return evidence


async def product_task(
    plan: CoordinatorPlan, request: ChatRequest, context: RunContext
) -> ProductEvidence:
    if context.tool_selection == "server":
        return await product_task_server(plan, request, context)
    query = plan.conditions
    if query is None or plan.branch not in {"product", "combined"}:
        raise AiError("invalid_input")
    messages: list[dict[str, Any]] = [
        {"role": "system", "content": PROMPTS["product"]},
        {
            "role": "system",
            "content": json.dumps(
                {
                    "trustedQuery": query.wire(),
                    "trustedQuantity": plan.quantity,
                    "trustedSalesContext": request.sales.wire(),
                    "toolRounds": 2,
                },
                ensure_ascii=False,
            ),
        },
    ]
    facts: dict[str, ProductFact] = {}
    quotes: dict[str, VariantQuote] = {}
    seen: set[str] = set()
    for _ in range(2):
        response = await call_model(
            ModelRequest("product", PROMPT_VERSIONS["product"], messages, TOOLS), context
        )
        if not response.tool_calls:
            # The final message only signals "enough evidence"; its content is never used, so its format does not matter.
            if response.finish_reason != "stop":
                raise AiError("invalid_output")
            break
        # Validate the whole batch against facts from earlier rounds, before executing any call.
        for call in response.tool_calls:
            if call.name not in {"catalog_search", "catalog_get", "commerce_quote"}:
                raise AiError("invalid_tool")
            if call.id in seen:
                raise AiError("invalid_response")
            seen.add(call.id)
            parse_json(json.dumps(call.arguments))
            if call.name == "catalog_search":
                # The server, not the model, fills catalog_search arguments with the trusted query (below): the model
                # only decides to search, so formulation drift can no longer fail the turn. Mirrors agents/product.ts.
                pass
            elif call.name == "catalog_get":
                ids = parse(CatalogGet, call.arguments, "invalid_input").product_ids
                if (
                    query.terms
                    or query.attributes
                    or query.alternatives
                    or query.max_budget
                    or any(i not in query.product_ids for i in ids)
                ):
                    raise AiError("invalid_input")
            else:
                quote_args = parse(CommerceQuote, call.arguments, "invalid_input")
                if quote_args.quantity != plan.quantity or any(
                    v not in {v for f in facts.values() for v in f.variant_ids}
                    for v in quote_args.variant_ids
                ):
                    raise AiError("invalid_input")
        calls = [
            c.wire() if c.name != "catalog_search" else {**c.wire(), "arguments": query.wire()}
            for c in response.tool_calls
        ]
        messages.append({"role": "assistant", "content": response.content, "toolCalls": calls})
        for call in response.tool_calls:
            output = await execute(call.name, call.arguments, plan, request, context, facts, quotes)
            messages.append(
                {
                    "role": "tool",
                    "toolCallId": call.id,
                    "content": json.dumps(output, ensure_ascii=False),
                }
            )
    evidence = ProductEvidence(facts=list(facts.values()), quotes=list(quotes.values()))
    prepare_advisor(evidence, query, request.sales, [])
    return evidence
