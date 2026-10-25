import copy
import json
from pathlib import Path

import pytest
from pydantic import ValidationError


def base_case():
    ref = {
        "sourceId": "catalog",
        "version": "v1",
        "observedAt": "2026-10-07T00:00:00Z",
        "demo": True,
    }
    evidence = {
        "facts": [
            {
                "productId": "p1",
                "variantIds": ["v1"],
                "title": "Áo cotton",
                "attributes": {"size": "M", "color": None},
                "evidence": ref,
            }
        ],
        "quotes": [
            {
                "productId": "p1",
                "variantId": "v1",
                "amount": "500000",
                "currency": "VND",
                "quantity": 2,
                "availability": "unknown",
                "evidence": {**ref, "sourceId": "commerce"},
            }
        ],
    }
    conditions = {
        "terms": ["ao"],
        "attributes": {"size": ["M"], "color": ["đỏ"]},
        "quantity": 2,
        "maxBudget": {"amount": "500000", "currency": "VND", "scope": "total", "operator": "lte"},
        "productIds": [],
        "limit": 5,
    }
    sales = {"regionId": "reg1", "salesChannelId": "sc1", "currency": "VND"}
    policy = {"version": "support-evidence-v1", "status": "insufficient", "claims": []}
    decision = {
        "version": "advisor-evidence-v1",
        "status": "selected",
        "mode": "recommend",
        "products": [
            {
                "productId": "p1",
                "variantId": "v1",
                "factRef": ref,
                "quoteRef": evidence["quotes"][0]["evidence"],
            }
        ],
        "policy": policy,
    }
    return evidence, conditions, sales, decision


def render_case(evidence=None, conditions=None, sales=None, decision=None):
    from medusa_ai.grounding import prepare_advisor, render_advisor

    default = base_case()
    prepared = prepare_advisor(
        evidence or default[0], conditions or default[1], sales or default[2], []
    )
    return render_advisor(decision or default[3], prepared, False)


def test_quantity_unknown_attributes_are_grounded():
    result = render_case()
    assert "500000 VND (tổng cho 2 sản phẩm)" in result["answer"]["reply"]
    assert "color: chưa có dữ liệu" in result["answer"]["reply"]
    assert "Một số yêu cầu chưa đủ dữ liệu đối chiếu" in result["answer"]["reply"]
    assert "Tồn kho: chưa xác minh" in result["answer"]["reply"]


@pytest.mark.parametrize(
    "field,value", [("reply", "chống nước"), ("price", "0"), ("attributes", {"waterproof": "true"})]
)
def test_fabricated_advisor_fields_are_rejected(field, value):
    from medusa_ai.errors import AiError

    decision = base_case()[3]
    decision[field] = value
    with pytest.raises(AiError, match="invalid_output"):
        render_case(decision=decision)


@pytest.mark.parametrize(
    "key,value",
    [
        ("version", "old"),
        ("observedAt", "2026-10-06T00:00:00Z"),
        ("demo", False),
        ("sourceId", "other"),
    ],
)
def test_exact_quote_references(key, value):
    from medusa_ai.errors import AiError

    decision = copy.deepcopy(base_case()[3])
    decision["products"][0]["quoteRef"][key] = value
    with pytest.raises(AiError, match="invalid_output"):
        render_case(decision=decision)


def test_false_no_match_rejected():
    from medusa_ai.errors import AiError

    decision = base_case()[3]
    decision.update(status="no-match", products=[])
    with pytest.raises(AiError, match="invalid_output"):
        render_case(decision=decision)


def test_snapshot_is_copied():
    from medusa_ai.grounding import prepare_advisor, render_advisor

    evidence, conditions, sales, decision = base_case()
    prepared = prepare_advisor(evidence, conditions, sales, [])
    evidence["facts"][0]["title"] = "Injected title"
    conditions["maxBudget"]["amount"] = "1"
    assert "Áo cotton" in render_advisor(decision, prepared, False)["answer"]["reply"]


@pytest.mark.parametrize(
    "amount,quantity,budget,expected",
    [
        (
            "3.702",
            3,
            {"amount": "1.234", "currency": "KWD", "scope": "unit", "operator": "lte"},
            True,
        ),
        (
            "3.702",
            3,
            {"amount": "1.234", "currency": "KWD", "scope": "unit", "operator": "lt"},
            False,
        ),
        ("0", 2, {"amount": "0", "currency": "VND"}, True),
        (None, 2, {"amount": "0", "currency": "VND"}, False),
    ],
)
def test_decimal_money_without_float(amount, quantity, budget, expected):
    from medusa_ai.money import within_budget

    assert within_budget(amount, quantity, budget) is expected


@pytest.mark.parametrize("quantity", [True, "2", 2.0, 0, 101])
def test_quantity_strict_input(quantity):
    from medusa_ai.contracts import ProductQuery

    conditions = base_case()[1]
    conditions["quantity"] = quantity
    with pytest.raises(ValidationError):
        ProductQuery.model_validate(conditions)


def test_utf16_reply_bound_matches_typescript():
    from medusa_ai.contracts import AssistantAnswer

    with pytest.raises(ValidationError):
        AssistantAnswer.model_validate({"reply": "😀" * 2001, "productIds": [], "citations": []})


def test_golden_typescript_outputs_match():
    from medusa_ai.errors import AiError
    from medusa_ai.grounding import prepare_advisor, render_advisor, render_support

    cases = json.loads((Path(__file__).parent / "fixtures/grounding-golden.json").read_text())[
        "cases"
    ]
    assert len(cases) >= 20
    for case in cases:
        try:
            if case["kind"] == "support":
                actual = render_support(case["decision"], case["passages"])
            else:
                prepared = prepare_advisor(
                    case["evidence"], case["conditions"], case["sales"], case["passages"]
                )
                actual = render_advisor(case["decision"], prepared, case["policyRequested"])
            assert actual == case["expected"], case["id"]
        except AiError as error:
            assert {"errorCode": error.code} == case["expected"], case["id"]


@pytest.mark.parametrize("amount", ["1.٢", "1٢", "01", "1.00001", "-1", "1e3", 1.2])
def test_money_wire_is_ascii_decimal_string(amount):
    from medusa_ai.contracts import Budget

    with pytest.raises(ValidationError):
        Budget.model_validate({"amount": amount, "currency": "VND"})


def test_query_filter_strings_are_trimmed():
    from medusa_ai.contracts import ProductQuery

    query = base_case()[1]
    query["attributes"] = {"size": [" M "]}
    assert ProductQuery.model_validate(query).wire()["attributes"] == {"size": ["M"]}


@pytest.mark.parametrize("timestamp", ["2026-10-07T00:00Z", "2026-10-07T00:00:00.123456Z"])
def test_reference_preserves_valid_utc_timestamp_precision(timestamp):
    from medusa_ai.contracts import EvidenceRef

    value = {"sourceId": "s", "version": "v", "observedAt": timestamp, "demo": True}
    assert EvidenceRef.model_validate(value).wire() == value


def test_reply_lists_only_known_or_requested_attributes():
    from medusa_ai.agents.compose import compose_without_advisor
    from medusa_ai.contracts import ProductQuery

    evidence, conditions, sales, _ = base_case()
    evidence["facts"][0]["attributes"] = {"size": None, "color": "đỏ", "brand": "Acme"}
    unasked = ProductQuery.model_validate({**conditions, "attributes": {}})
    reply = compose_without_advisor(evidence, unasked, sales, [], False)["answer"]["reply"]
    assert "brand: Acme; color: đỏ" in reply and "size" not in reply
    asked = ProductQuery.model_validate({**conditions, "attributes": {"size": ["M"]}})
    assert "size: chưa có dữ liệu" in compose_without_advisor(evidence, asked, sales, [], False)["answer"]["reply"]
