from typing import Annotated, Any, Literal, Self
from uuid import uuid4

from pydantic import Field, model_validator

from .contracts import (
    ChatRequest,
    CoordinatorPlan,
    EvidenceRef,
    Id,
    PolicyPassage,
    ProductFact,
    Role,
    SalesContext,
    VariantQuote,
    WireModel,
    unique,
    utf16_length,
)
from .errors import AiError, ErrorCode
from .grounding import parse
from .prompts import PROMPT_VERSIONS
from .runtime import RunContext


class HandoffEvidence(WireModel):
    facts: Annotated[list[ProductFact], Field(max_length=20)]
    quotes: Annotated[list[VariantQuote], Field(max_length=20)]
    passages: Annotated[list[PolicyPassage], Field(max_length=8)]


class Handoff(WireModel):
    version: Literal["ai-handoff-v1"]
    semantic_version: Literal["commerce-semantics-v2"]
    task_id: Id
    trace_id: Id
    sender: Role
    recipient: Role
    parent_task_id: Id | None
    status: Literal["ok", "empty", "error"]
    error_code: ErrorCode | None
    deadline_at: Annotated[int, Field(gt=0)]
    budget_ref: Id
    sales: SalesContext
    plan: CoordinatorPlan
    evidence: HandoffEvidence

    @model_validator(mode="after")
    def boundary(self) -> Self:
        plan, evidence = self.plan, self.evidence
        if (
            plan.policy_query is not None
            and not 1 <= utf16_length(plan.policy_query.strip()) <= 500
        ) or (
            plan.clarification is not None
            and not 1 <= utf16_length(plan.clarification.strip()) <= 1000
        ):
            raise ValueError("Invalid plan text bounds")
        product = plan.branch in {"product", "combined"}
        policy = plan.branch in {"policy", "combined"}
        edge = (
            self.sender == "coordinator"
            and (
                (self.recipient == "product" and product)
                or (self.recipient == "support" and policy)
            )
            or self.sender == "product"
            and self.recipient == "advisor"
            and product
            or self.sender == "support"
            and (
                (self.recipient == "advisor" and plan.branch == "combined")
                or (self.recipient == "coordinator" and plan.branch == "policy")
            )
        )
        count = len(evidence.facts) + len(evidence.quotes) + len(evidence.passages)
        expected = (
            "error"
            if self.error_code
            else "ok"
            if self.sender == "coordinator" or count
            else "empty"
        )
        invalid = (
            not edge
            or self.status != expected
            or (self.error_code is not None and count != 0)
            or self.task_id == self.parent_task_id
            or (self.sender == "coordinator" and count != 0)
            or (self.sender == "product" and bool(evidence.passages))
            or (self.sender == "support" and bool(evidence.facts or evidence.quotes))
            or ((plan.branch == "clarify") != (plan.clarification is not None))
            or (policy != (plan.policy_query is not None))
            or (
                product
                and (
                    plan.conditions is None
                    or not (
                        plan.conditions.terms
                        or plan.conditions.attributes
                        or plan.conditions.product_ids
                        or plan.conditions.alternatives
                    )
                )
            )
            or (
                plan.conditions is not None
                and plan.conditions.quantity is not None
                and plan.conditions.quantity != plan.quantity
            )
            or (
                product
                and plan.conditions is not None
                and plan.conditions.max_budget is not None
                and plan.conditions.max_budget.currency != self.sales.currency
            )
        )
        if invalid:
            raise ValueError("Invalid handoff boundary")
        unique([f.product_id for f in evidence.facts])
        unique([v for f in evidence.facts for v in f.variant_ids])
        unique([q.variant_id for q in evidence.quotes])
        unique([p.passage_id for p in evidence.passages])
        versions: dict[str, tuple[str, bool]] = {}
        sources: list[EvidenceRef | PolicyPassage] = [
            *(f.evidence for f in evidence.facts),
            *(q.evidence for q in evidence.quotes),
            *evidence.passages,
        ]
        for source in sources:
            version = (source.version, source.demo)
            if source.source_id in versions and versions[source.source_id] != version:
                raise ValueError("Conflicting source")
            versions[source.source_id] = version
        if (
            plan.conditions
            and plan.conditions.product_ids
            and any(f.product_id not in plan.conditions.product_ids for f in evidence.facts)
        ):
            raise ValueError("Foreign requested product")
        if any(
            q.currency != self.sales.currency
            or q.quantity != plan.quantity
            or not any(
                f.product_id == q.product_id and q.variant_id in f.variant_ids
                for f in evidence.facts
            )
            for q in evidence.quotes
        ):
            raise ValueError("Foreign quote")
        return self


def receive_handoff(
    value: Any,
    sender: Role,
    recipient: Role,
    plan: CoordinatorPlan,
    request: ChatRequest,
    context: RunContext,
    parent_task_id: str | None = None,
) -> Handoff:
    result = parse(Handoff, value)
    if (
        result.trace_id != request.trace_id
        or result.budget_ref != request.trace_id
        or result.sender != sender
        or result.recipient != recipient
        or result.parent_task_id != parent_task_id
        or result.deadline_at != context.budget.deadline_at
        or result.sales != request.sales
        or result.plan.wire() != plan.wire()
    ):
        raise AiError("invalid_output")
    if not context.budget.remaining_seconds():
        raise AiError("timeout")
    return result


def create_handoff(
    sender: Role,
    recipient: Role,
    plan: CoordinatorPlan,
    request: ChatRequest,
    context: RunContext,
    *,
    facts: list[ProductFact] | None = None,
    quotes: list[VariantQuote] | None = None,
    passages: list[PolicyPassage] | None = None,
    parent_task_id: str | None = None,
    error_code: ErrorCode | None = None,
) -> Handoff:
    facts, quotes, passages = facts or [], quotes or [], passages or []
    result = receive_handoff(
        {
            "version": "ai-handoff-v1",
            "semanticVersion": "commerce-semantics-v2",
            "taskId": str(uuid4()),
            "traceId": request.trace_id,
            "sender": sender,
            "recipient": recipient,
            "parentTaskId": parent_task_id,
            "status": "error"
            if error_code
            else "ok"
            if sender == "coordinator" or facts or quotes or passages
            else "empty",
            "errorCode": error_code,
            "deadlineAt": context.budget.deadline_at,
            "budgetRef": request.trace_id,
            "sales": request.sales.wire(),
            "plan": plan.wire(),
            "evidence": {
                "facts": [f.wire() for f in facts],
                "quotes": [q.wire() for q in quotes],
                "passages": [p.wire() for p in passages],
            },
        },
        sender,
        recipient,
        plan,
        request,
        context,
        parent_task_id,
    )
    context.record(
        "handoff",
        recipient,
        PROMPT_VERSIONS[recipient],
        status="error" if error_code else "ok",
        durationMs=0,
        sender=sender,
        traceId=result.trace_id,
        taskId=result.task_id,
        parentTaskId=parent_task_id,
        handoffStatus=result.status,
        branch=plan.branch,
        handoffVersion=result.version,
        semanticVersion=result.semantic_version,
        factCount=len(facts),
        quoteCount=len(quotes),
        passageCount=len(passages),
        **({"code": error_code} if error_code else {}),
    )
    return result
