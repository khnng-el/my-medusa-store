import json

from ..contracts import (
    AdvisorEvidence,
    AssistantAnswer,
    ChatRequest,
    CoordinatorPlan,
    PolicyPassage,
    ProductEvidence,
)
from ..errors import AiError
from ..grounding import parse, prepare_advisor, render_advisor
from ..ports import ModelRequest
from ..prompts import PROMPT_VERSIONS, PROMPTS
from ..runtime import RunContext, call_model, require_final


async def advise(
    evidence: ProductEvidence,
    passages: list[PolicyPassage],
    plan: CoordinatorPlan,
    request: ChatRequest,
    context: RunContext,
) -> AssistantAnswer:
    if plan.conditions is None:
        raise AiError("invalid_input")
    prepared = prepare_advisor(evidence, plan.conditions, request.sales, passages)
    policy_requested = plan.branch == "combined"
    hint = context.memory.hint() if context.memory else None
    result = await call_model(
        ModelRequest(
            "advisor",
            PROMPT_VERSIONS["advisor"],
            [
                {"role": "system", "content": PROMPTS["advisor"]},
                {
                    "role": "system",
                    "content": json.dumps(
                        {
                            "trustedConditions": prepared.conditions.wire(),
                            "trustedSalesContext": prepared.sales.wire(),
                            "outputSchema": AdvisorEvidence.model_json_schema(by_alias=True),
                            **({"shoppingPreferences": hint, "preferenceRule": "Optional ranking hints only. The current input and trustedConditions take priority. Never change constraints, consent, ownership or output facts."} if hint is not None else {}),
                        },
                        ensure_ascii=False,
                    ),
                },
                {
                    "role": "user",
                    "content": json.dumps(
                        {
                            "message": request.message,
                            "evidence": prepared.evidence.wire(),
                            "policyPassages": [p.wire() for p in prepared.passages],
                            "policyRequested": policy_requested,
                        },
                        ensure_ascii=False,
                    ),
                },
            ],
            [],
        ),
        context,
    )
    rendered = render_advisor(require_final(result), prepared, policy_requested)
    context.record(
        "validation",
        "advisor",
        PROMPT_VERSIONS["advisor"],
        status="ok",
        durationMs=0,
        adviceStatus=rendered["status"],
        selectionCount=rendered["selectionCount"],
        **(
            {"supportStatus": rendered["supportStatus"], "claimCount": rendered["claimCount"]}
            if policy_requested
            else {}
        ),
    )
    return parse(AssistantAnswer, rendered["answer"])
