import json
from decimal import Decimal
from typing import Any, Literal

from ..contracts import ChatRequest, CoordinatorOutput, CoordinatorPlan, ProductQuery
from ..errors import AiError
from ..fastpath import fast_output
from ..followup import apply_followup, is_followup, missing_references, more_from, related
from ..grounding import parse
from ..intent import clean_category, for_new_kind, keep_shopper_words
from ..ports import ModelRequest
from ..prompts import PROMPT_VERSIONS, PROMPTS
from ..runtime import RunContext, call_model, require_final
from ..shopping_help import (
    CHEAPEST_NOTICE,
    CLARIFY_TEXT,
    SIZE_HINT,
    asks_size,
    is_vague,
    is_vague_message,
    occasion,
    out_of_scope,
    size_advice,
    trait_filters,
    usd_from_vnd,
    vnd_budget,
    vnd_notice,
    wants_cheapest,
)

NULLABLE_PLACEHOLDERS = {"terms", "attributes", "alternatives", "productIds", "limit"}


def normalize_coordinator_output(raw: dict[str, Any]) -> dict[str, Any]:
    """Models often fill every key of the output schema with null. For the optional update fields null means "no change",
    exactly like omission, so it is dropped; maxBudget keeps null (it removes the budget). Mirrors normalizeCoordinatorOutput."""
    output = dict(raw)
    if output.get("conditionsUpdate", {}) is None:
        output["conditionsUpdate"] = {}
    if output.get("resetConditions", False) is None:
        output["resetConditions"] = False
    update = output.get("conditionsUpdate")
    if isinstance(update, dict):
        # A policy turn never changes conditions, so there even maxBudget: null is only a placeholder.
        policy = output.get("branch") == "policy"
        output["conditionsUpdate"] = {
            k: v for k, v in update.items() if v is not None or (not policy and k not in NULLABLE_PLACEHOLDERS)
        }
    return output


async def coordinate(request: ChatRequest, context: RunContext) -> CoordinatorPlan:
    scope = out_of_scope(request.message)
    if scope:
        # Shoes, bags, kidswear...: the catalog cannot serve it, so the store's range is the answer and no model is
        # called. Conditions and quantity stay as they were.
        kept = request.state.conditions
        context.record("rule", "coordinator", PROMPT_VERSIONS["coordinator"], status="ok", durationMs=0, rule="out_of_scope")
        context.record("routing", "coordinator", PROMPT_VERSIONS["coordinator"], status="ok", durationMs=0, branch="clarify")
        return CoordinatorPlan(branch="clarify", conditions=kept, quantity=(kept.quantity or 1) if kept else 1,
                               policy_query=None, clarification=scope)
    # A product request the rules read completely needs no model (vi-fastpath-v2, demo server mode only).
    fast = (fast_output(request.message, request.state.conditions, request.state.shown)
            if context.tool_selection == "server" else None)
    if fast:
        output = parse(CoordinatorOutput, fast)
        context.record("rule", "coordinator", PROMPT_VERSIONS["coordinator"], status="ok", durationMs=0, rule="fast_path")
    else:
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
        output = parse(CoordinatorOutput, normalize_coordinator_output(require_final(response)))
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
    def rule(name: str) -> None:
        # Shown in the "Hành trình xử lý" panel: which server rule changed the model's plan this turn.
        context.record("rule", "coordinator", PROMPT_VERSIONS["coordinator"], status="ok", durationMs=0, rule=name)

    # A new kind of product drops the old kind's filters; policy and clarify turns never change conditions.
    trimmed = for_new_kind(previous, request.message) if output.branch in {"product", "combined"} else previous
    if trimmed is not previous and not output.reset_conditions:
        rule("new_kind")
    base = None if output.reset_conditions else (trimmed if trimmed is previous else parse(ProductQuery, trimmed))
    update = output.conditions_update.wire()
    updated_alternatives = update.pop("alternatives", None)
    alternatives = (updated_alternatives if "alternatives" in output.conditions_update.model_fields_set
                    else ([a.wire() for a in base.alternatives] if base and base.alternatives else None))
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
            **({"alternatives": alternatives} if alternatives else {}),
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
        if output.branch in {"product", "combined"}:
            cleaned = clean_category(conditions.wire())
            if cleaned != conditions.wire():
                conditions = parse(ProductQuery, cleaned)
                rule("clean_category")
        # Only adds back words the model dropped: an empty product query stays invalid below, and explicit products
        # (comparisons, "cái này") are read by id, not narrowed by words.
        searchable = conditions.terms or conditions.attributes or conditions.alternatives
        if output.branch in {"product", "combined"} and searchable and not conditions.product_ids:
            terms = keep_shopper_words(conditions.terms, request.message)
            if terms != conditions.terms:
                conditions = parse(ProductQuery, {**conditions.wire(), "terms": terms})
                rule("keep_words")
            # Pattern and sleeve the shopper named become filters; an occasion becomes a search word (vi-traits-v1).
            traits, when = trait_filters(request.message), occasion(request.message)
            if traits or (when and when not in conditions.terms):
                conditions = parse(ProductQuery, {**conditions.wire(), "attributes": {**conditions.attributes, **traits},
                                                  "terms": [*conditions.terms, *([when] if when and when not in conditions.terms else [])]})
                rule("traits")
    # Follow-ups on the products Medusa recorded as shown ("cái thứ 2", "rẻ hơn") and dropped conditions ("bỏ điều kiện
    # màu"). The model cannot know shown ids, so a clarification it asked for such a message becomes a product turn.
    branch, clarification = output.branch, output.clarification
    shown = request.state.shown or []
    notice, exclude = None, None
    look = related(request.message, shown) if branch in {"product", "combined", "clarify"} else None
    if look:
        # "Mẫu tương tự" / "phối với" a shown product: a new search from its verified kind and audience.
        raw = {"terms": look["terms"], "attributes": {}, "maxBudget": None, "productIds": [], "limit": 6,
               **({"alternatives": look["alternatives"]} if look["alternatives"] else {}),
               **({"quantity": quantity} if quantity != 1 else {})}
        conditions = parse(ProductQuery, raw)
        branch, clarification, notice, exclude = "product", None, look["notice"], look["exclude"] or None
        rule(look["rule"])
    elif conditions is None and shown and branch in {"product", "combined", "clarify"} and is_followup(request.message, shown):
        # A first question about a shown product ("mẫu này còn size nào?") has no conditions yet: start from an empty
        # query, which the follow-up below turns into the referenced products.
        conditions = parse(ProductQuery, {"terms": [], "attributes": {}, "maxBudget": None, "productIds": [], "limit": 5})
    # "Cái 7" when five products were shown: say so, instead of answering about "cái 1" alone.
    missing = [] if look or branch not in {"product", "combined", "clarify"} else missing_references(request.message, shown)
    if missing:
        branch = "clarify"
        clarification = (f"Mình mới hiện {len(shown)} sản phẩm (cái 1 đến cái {len(shown)}), chưa có cái {missing[0]}. "
                         "Bạn muốn xem hoặc so sánh cái nào?")
        rule("missing_reference")
    if not look and not missing and conditions is not None and (
        branch in {"product", "combined"} or (branch == "clarify" and is_followup(request.message, shown))
    ):
        followed = apply_followup(conditions.wire(), request.message, shown, request.sales.currency)
        if followed != conditions.wire():
            conditions = parse(ProductQuery, followed)
            rule("followup")
            if branch == "clarify":
                branch, clarification = "product", None
        # "Cho tôi xem váy khác": the same search without the products already shown, over a wider result so that
        # five are left.
        others = more_from(request.message, shown) if branch in {"product", "combined"} and not conditions.product_ids else []
        if others:
            exclude = others
            notice = "Các mẫu khác, ngoài những mẫu đã hiện ở trên."
            conditions = parse(ProductQuery, {**conditions.wire(), "limit": min(20, len(shown) + max(conditions.limit, 5))})
            rule("more")
    # Size advice from height/weight, and asking back when a product request names nothing specific.
    earlier = [turn.content for turn in request.state.history if turn.role == "user"]
    advice = size_advice(request.message, conditions.wire() if conditions else None, earlier) if branch != "policy" else None
    if look:
        pass  # the related search already carries its own notice
    elif advice and branch in {"product", "combined"} and conditions is not None and (
        advice["kinds_known"] or conditions.product_ids
    ):
        if advice["size"] and not conditions.product_ids:
            conditions = parse(ProductQuery, {**conditions.wire(), "attributes": {**conditions.attributes, "size": [advice["size"]]}})
        notice = advice["text"]
        rule("size_advice")
    elif advice and branch in {"product", "clarify"}:
        branch, clarification = "clarify", advice["text"] + " Bạn muốn xem loại nào: áo, quần hay váy & đầm?"
        rule("size_advice")
    elif branch in {"product", "combined"} and asks_size(request.message):
        # "Còn size nào?" lists the sizes (cards) and asks for the measures that size advice needs.
        notice = SIZE_HINT
        rule("size_advice")
    elif branch == "product" and conditions is not None and is_vague(conditions.wire(), request.message):
        branch, clarification = "clarify", CLARIFY_TEXT
        rule("ask_back")
    elif branch == "clarify" and is_vague_message(request.message):
        # The same question (and quick replies) whether the server or the model noticed the request was too general.
        clarification = CLARIFY_TEXT
        rule("ask_back")
    # A budget in dong ("dưới 500k") for a store priced in USD: converted at the stated demo rate instead of asking.
    vnd = vnd_budget(request.message)
    if vnd is None and conditions and conditions.max_budget and conditions.max_budget.currency == "VND":
        vnd = (Decimal(conditions.max_budget.amount), conditions.max_budget.operator)
    def has_query(q: ProductQuery | None) -> bool:
        return q is not None and bool(q.terms or q.attributes or q.product_ids or q.alternatives)

    # Only the model's own question ("VND hay USD?") is replaced; a question a server rule asked (too vague, size
    # advice) stays.
    convertible = branch in {"product", "combined"} or (branch == "clarify" and clarification == output.clarification)
    if request.sales.currency == "USD" and vnd and convertible and branch == "clarify" and not has_query(conditions):
        # Models ask the currency and drop the product; the kind and audience the shopper named are kept instead.
        named = keep_shopper_words(conditions.terms if conditions else [], request.message)
        if named:
            base_raw = conditions.wire() if conditions else {"attributes": {}, "maxBudget": None, "productIds": [], "limit": 5}
            conditions = parse(ProductQuery, {**base_raw, "terms": named})
    if request.sales.currency == "USD" and vnd and convertible and conditions is not None and has_query(conditions):
        usd = usd_from_vnd(vnd[0])
        conditions = parse(ProductQuery, {**conditions.wire(), "maxBudget": {"amount": usd, "currency": "USD",
                                                                              "operator": vnd[1], "scope": "unit"}})
        notice = vnd_notice(vnd[0], usd) + (f" {notice}" if notice else "")
        if branch == "clarify":
            branch, clarification = "product", None
        rule("vnd_budget")
    sort: Literal["price"] | None = "price" if branch in {"product", "combined"} and wants_cheapest(request.message) else None
    if sort:
        notice = f"{notice} {CHEAPEST_NOTICE}" if notice else CHEAPEST_NOTICE
        rule("cheapest")
    plan = CoordinatorPlan(
        branch=branch,
        conditions=conditions,
        quantity=quantity,
        policy_query=output.policy_query,
        clarification=clarification,
        notice=notice,
        exclude=exclude,
        sort=sort,
    )
    if plan.branch in {"product", "combined"}:
        if conditions is None or not (
            conditions.terms or conditions.attributes or conditions.product_ids or conditions.alternatives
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
