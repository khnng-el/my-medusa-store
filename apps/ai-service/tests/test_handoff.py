import copy

import pytest
from test_graph import make_runtime, request_data

from medusa_ai.contracts import ChatRequest, CoordinatorPlan
from medusa_ai.errors import AiError


def boundary():
    from medusa_ai.handoff import create_handoff

    context = make_runtime("product")
    request = ChatRequest.model_validate(request_data())
    plan = CoordinatorPlan(
        branch="product",
        conditions={
            "terms": ["ao"],
            "attributes": {},
            "maxBudget": None,
            "productIds": [],
            "limit": 5,
        },
        quantity=1,
        policy_query=None,
        clarification=None,
    )
    handoff = create_handoff("coordinator", "product", plan, request, context)
    return handoff, plan, request, context


@pytest.mark.parametrize(
    "field,value",
    [
        ("traceId", "foreign"),
        ("parentTaskId", "foreign"),
        ("budgetRef", "foreign"),
        ("semanticVersion", "wrong"),
        ("sender", "advisor"),
        ("status", "empty"),
    ],
)
def test_handoff_rejects_foreign_correlation_and_edge(field, value):
    from medusa_ai.handoff import receive_handoff

    handoff, plan, request, context = boundary()
    raw = handoff.wire()
    raw[field] = value
    with pytest.raises(AiError, match="invalid_output"):
        receive_handoff(raw, "coordinator", "product", plan, request, context)


def test_handoff_rejects_sales_or_plan_mutation():
    from medusa_ai.handoff import receive_handoff

    handoff, plan, request, context = boundary()
    for raw in [handoff.wire(), handoff.wire()]:
        if raw["sales"]["currency"] == "VND":
            raw["sales"]["currency"] = "USD"
        else:
            raw["sales"]["currency"] = "VND"
        with pytest.raises(AiError, match="invalid_output"):
            receive_handoff(raw, "coordinator", "product", plan, request, context)
    raw = handoff.wire()
    raw["plan"]["quantity"] = 2
    with pytest.raises(AiError, match="invalid_output"):
        receive_handoff(raw, "coordinator", "product", plan, request, context)


def test_graph_handoff_parent_is_correlated_and_versions_explicit():
    from medusa_ai.graph import run_chat

    async def execute():
        context = make_runtime("product")
        await run_chat(request_data(), context)
        events = [e for e in context.trace if e["stage"] == "handoff"]
        assert events[0]["parentTaskId"] is None
        assert events[1]["parentTaskId"] == events[0]["taskId"]
        assert events[1]["taskId"] != events[0]["taskId"]
        assert events[1]["handoffVersion"] == "ai-handoff-v1"
        assert events[1]["semanticVersion"] == "commerce-semantics-v2"

    import asyncio

    asyncio.run(execute())


def test_handoff_quote_must_have_parent_fact_and_matching_quantity():
    from medusa_ai.contracts import VariantQuote
    from medusa_ai.handoff import create_handoff

    _, plan, request, context = boundary()
    quote = VariantQuote(
        product_id="foreign",
        variant_id="v_foreign",
        amount="100",
        currency=request.sales.currency,
        quantity=1,
        availability="available",
        evidence={
            "sourceId": "s1",
            "version": "v1",
            "demo": True,
            "observedAt": "2026-10-07T00:00:00Z",
        },
    )
    with pytest.raises(AiError, match="invalid_output"):
        create_handoff(
            "product", "advisor", plan, request, context, quotes=[quote], parent_task_id="parent1"
        )


def test_handoff_rejects_conflicting_versions_and_duplicate_facts():
    from medusa_ai.contracts import ProductFact
    from medusa_ai.handoff import create_handoff

    _, plan, request, context = boundary()
    fact = ProductFact(
        product_id="p1",
        variant_ids=["v1"],
        title="Ao",
        attributes={},
        evidence={
            "sourceId": "src",
            "version": "one",
            "demo": True,
            "observedAt": "2026-10-07T00:00:00Z",
        },
    )
    second = copy.deepcopy(fact)
    second.product_id = "p2"
    second.variant_ids = ["v2"]
    second.evidence.version = "two"
    for facts in [[fact, fact], [fact, second]]:
        with pytest.raises(AiError, match="invalid_output"):
            create_handoff(
                "product", "advisor", plan, request, context, facts=facts, parent_task_id="parent1"
            )


def test_handoff_rejects_oversized_trusted_policy_query():
    from medusa_ai.handoff import create_handoff

    _, _, request, context = boundary()
    invalid_plan = CoordinatorPlan(
        branch="policy", conditions=None, quantity=1, policy_query="x" * 501, clarification=None
    )
    with pytest.raises(AiError, match="invalid_output"):
        create_handoff("coordinator", "support", invalid_plan, request, context)
