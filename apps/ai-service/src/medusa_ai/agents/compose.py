from typing import Any, Literal

from ..contracts import PolicyPassage, ProductQuery, SalesContext
from ..grounding import eligible, prepare_advisor, render_advisor

COMPOSER_VERSION = "no-advisor-composer-v1"


def choose_mode(conditions: ProductQuery) -> Literal["recommend", "compare"]:
    """Several explicit product ids mean a comparison; anything else is a recommendation."""
    return "compare" if len(conditions.product_ids) > 1 else "recommend"


def compose_without_advisor(
    evidence: Any,
    conditions: ProductQuery,
    sales: SalesContext | dict[str, Any],
    passages: list[PolicyPassage] | list[dict[str, Any]],
    policy_requested: bool,
) -> dict[str, Any]:
    """B2: replace the Advisor model call with a deterministic decision, then reuse the Advisor's renderer.

    Mirrors apps/backend/src/lib/ai/no-advisor.ts. Selection: eligible products in Product's evidence order, the
    first eligible quote per product, at most `limit`. Policy: retrieved passages become `partial` claims, never
    `supported`, because no agent judged whether they answer the question. Every reply still goes through the
    Advisor's own evidence/eligibility checks.
    """
    prepared = prepare_advisor(evidence, conditions, sales, passages)
    products: list[dict[str, Any]] = []
    for fact in prepared.evidence.facts:
        if len(products) >= conditions.limit:
            break
        quote = next(
            (
                q
                for q in prepared.evidence.quotes
                if q.product_id == fact.product_id
                and q.variant_id in fact.variant_ids
                and eligible(fact, q, conditions)
            ),
            None,
        )
        if quote:
            products.append(
                {
                    "productId": fact.product_id,
                    "variantId": quote.variant_id,
                    "factRef": fact.evidence.wire(),
                    "quoteRef": quote.evidence.wire(),
                }
            )
    status = "selected" if products else "no-match" if prepared.evidence.quotes else "insufficient"
    claims = (
        [
            {
                "text": p.text,
                "citation": {"passageId": p.passage_id, "sourceId": p.source_id, "version": p.version},
            }
            for p in prepared.passages
        ]
        if policy_requested
        else []
    )
    decision = {
        "version": "advisor-evidence-v1",
        "mode": choose_mode(conditions),
        "status": status,
        "products": products,
        "policy": {
            "version": "support-evidence-v1",
            "status": "partial" if claims else "insufficient",
            "claims": claims,
        },
    }
    return render_advisor(decision, prepared, policy_requested)
