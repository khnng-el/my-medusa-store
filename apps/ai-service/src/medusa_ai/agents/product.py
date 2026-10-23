import json
import time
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


async def product_task(
    plan: CoordinatorPlan, request: ChatRequest, context: RunContext
) -> ProductEvidence:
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
            start = time.monotonic()
            await context.reserve("tool")
            try:
                if call.name in {"catalog_search", "catalog_get"}:
                    if call.name == "catalog_search":
                        raw = await context.catalog.search(
                            query.model_copy(deep=True), request.sales.model_copy(deep=True)
                        )
                        maximum = query.limit
                        allowed_ids = query.product_ids
                    else:
                        ids = parse(CatalogGet, call.arguments, "invalid_input").product_ids
                        raw = await context.catalog.get_products(
                            ids, request.sales.model_copy(deep=True), query.model_copy(deep=True)
                        )
                        maximum, allowed_ids = 20, ids
                    result_facts = TypeAdapter(list[ProductFact]).validate_python(raw, strict=True)
                    if (
                        len(result_facts) > maximum
                        or len({f.product_id for f in result_facts}) != len(result_facts)
                        or (
                            allowed_ids
                            and any(f.product_id not in allowed_ids for f in result_facts)
                        )
                    ):
                        raise AiError("invalid_output")
                    facts.update({f.product_id: f for f in result_facts})
                    output = [f.wire() for f in result_facts]
                else:
                    quote_args = parse(CommerceQuote, call.arguments, "invalid_input")
                    raw = await context.commerce.quote(
                        quote_args.variant_ids,
                        request.sales.model_copy(deep=True),
                        quote_args.quantity,
                    )
                    result_quotes = TypeAdapter(list[VariantQuote]).validate_python(
                        raw, strict=True
                    )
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
                    tool=call.name,
                )
                messages.append(
                    {
                        "role": "tool",
                        "toolCallId": call.id,
                        "content": json.dumps(output, ensure_ascii=False),
                    }
                )
            except Exception as error:
                safe = error if isinstance(error, AiError) else AiError("invalid_output")
                context.record(
                    "tool",
                    "product",
                    PROMPT_VERSIONS["product"],
                    status="error",
                    durationMs=(time.monotonic() - start) * 1000,
                    tool=call.name,
                    code=safe.code,
                )
                raise safe from None
    evidence = ProductEvidence(facts=list(facts.values()), quotes=list(quotes.values()))
    prepare_advisor(evidence, query, request.sales, [])
    return evidence
