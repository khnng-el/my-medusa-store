import json

from ..contracts import ChatRequest, CoordinatorOutput, CoordinatorPlan, ProductQuery
from ..errors import AiError
from ..grounding import parse
from ..ports import ModelRequest
from ..prompts import PROMPT_VERSIONS, PROMPTS
from ..runtime import RunContext, call_model, require_final


async def coordinate(request: ChatRequest, context: RunContext) -> CoordinatorPlan:
    response = await call_model(
        ModelRequest(
            "coordinator",
            PROMPT_VERSIONS["coordinator"],
            [
                {"role": "system", "content": PROMPTS["coordinator"]},
                {
                    "role": "system",
                    "content": json.dumps(
                        {
                            "trustedSalesContext": request.sales.wire(),
                            "trustedConditions": request.state.conditions.wire()
                            if request.state.conditions
                            else None,
                            "trustedQuantity": request.state.conditions.quantity or 1
                            if request.state.conditions
                            else 1,
                            "semanticVersion": "commerce-semantics-v2",
                            "outputSchema": CoordinatorOutput.model_json_schema(by_alias=True),
                        },
                        ensure_ascii=False,
                    ),
                },
                {
                    "role": "user",
                    "content": json.dumps(
                        {
                            "message": request.message,
                            "userHistory": [
                                t.wire() for t in request.state.history if t.role == "user"
                            ],
                        },
                        ensure_ascii=False,
                    ),
                },
            ],
            [],
        ),
        context,
    )
    output = parse(CoordinatorOutput, require_final(response))
    previous = request.state.conditions
    previous_quantity = previous.quantity or 1 if previous else 1
    if (
        output.branch == "policy"
        and output.quantity is not None
        and output.quantity != previous_quantity
    ):
        raise AiError("invalid_output")
    quantity = (
        output.quantity
        if output.quantity is not None
        else (1 if output.reset_conditions else previous_quantity)
    )
    base = None if output.reset_conditions else previous
    update = output.conditions_update.wire()
    conditions = None
    if base or update or quantity != 1:
        attrs = dict(base.attributes) if base else {}
        for key, value in (output.conditions_update.attributes or {}).items():
            if value is None:
                attrs.pop(key, None)
            else:
                attrs[key] = list(value)
        raw = {
            "terms": base.terms if base else [],
            "maxBudget": base.max_budget.wire() if base and base.max_budget else None,
            "productIds": base.product_ids if base else [],
            "limit": base.limit if base else 5,
            **update,
            "attributes": attrs,
        }
        if (
            quantity != 1
            or (base and base.quantity is not None)
            or (
                output.conditions_update.max_budget
                and output.conditions_update.max_budget.scope == "total"
            )
        ):
            raw["quantity"] = quantity
        conditions = parse(ProductQuery, raw)
    plan = CoordinatorPlan(
        branch=output.branch,
        conditions=conditions,
        quantity=quantity,
        policy_query=output.policy_query,
        clarification=output.clarification,
    )
    if plan.branch in {"product", "combined"}:
        if conditions is None or not (
            conditions.terms or conditions.attributes or conditions.product_ids
        ):
            raise AiError("invalid_output")
        if conditions.max_budget and conditions.max_budget.currency != request.sales.currency:
            plan = CoordinatorPlan(
                branch="clarify",
                conditions=conditions,
                quantity=quantity,
                policy_query=None,
                clarification=f"Cửa hàng đang dùng {request.sales.currency}. Bạn muốn đặt ngân sách bao nhiêu theo {request.sales.currency}? Tôi chưa có dữ liệu tỷ giá.",
            )
    context.record(
        "routing",
        "coordinator",
        PROMPT_VERSIONS["coordinator"],
        status="ok",
        durationMs=0,
        branch=plan.branch,
    )
    return plan
