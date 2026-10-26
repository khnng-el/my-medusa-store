import asyncio
import copy
import json

import pytest
from test_grounding import base_case


def request_data():
    _, _, sales, _ = base_case()
    return {
        "version": "python-chat-v1",
        # Two pieces: the model plans it (a quantity is not read by the server fast path).
        "message": "Tìm 2 áo size M",
        "traceId": "py01_test",
        "sales": sales,
        "state": {"conditions": None, "history": []},
    }


def plan(branch="product", **updates):
    value = {
        "branch": branch,
        "conditionsUpdate": {"terms": ["ao"], "attributes": {"size": ["M"]}}
        if branch in {"product", "combined"}
        else {},
        "resetConditions": False,
        "quantity": 2 if branch in {"product", "combined"} else None,
        "policyQuery": "Đổi trả?" if branch in {"policy", "combined"} else None,
        "clarification": "Bạn cần tìm sản phẩm gì?" if branch == "clarify" else None,
    }
    return {**value, **updates}


def response(content=None, calls=None):
    return {
        "model": "scripted-offline",
        "content": json.dumps(content, ensure_ascii=False) if content is not None else None,
        "toolCalls": calls or [],
        "finishReason": "tool_calls" if calls else "stop",
        "usage": {"inputTokens": None, "outputTokens": None},
    }


def call(name, arguments, identifier="call1"):
    return {"id": identifier, "name": name, "arguments": arguments}


def make_runtime(branch="product", steps=None, facts=None, quotes=None, passages=None, **kwargs):
    from medusa_ai.runtime import RunContext
    from medusa_ai.testing import DemoTools, ScriptedProvider, demo_steps

    ev, _, _, _ = base_case()
    tools = DemoTools(
        facts if facts is not None else ev["facts"],
        quotes if quotes is not None else ev["quotes"],
        passages
        if passages is not None
        else [
            {
                "sourceId": "policy",
                "version": "v1",
                "passageId": "returns",
                "text": "Đổi trả trong 14 ngày, hàng chưa dùng và còn nhãn.",
                "demo": True,
            }
        ],
    )
    provider = ScriptedProvider(steps if steps is not None else demo_steps(branch))
    return RunContext(provider=provider, catalog=tools, commerce=tools, knowledge=tools, **kwargs)


@pytest.mark.parametrize(
    "branch,model_calls,tool_calls",
    [("clarify", 1, 0), ("product", 4, 2), ("policy", 3, 1), ("combined", 4, 3)],
)
async def test_four_branches_real_langgraph(branch, model_calls, tool_calls):
    from medusa_ai.graph import run_chat

    runtime = make_runtime(branch)
    result = await run_chat(request_data(), runtime)
    assert result.usage.model_calls == model_calls
    assert result.usage.tool_calls == tool_calls
    assert len(result.next_state.history) == 2
    if branch in {"product", "combined"}:
        assert result.product_ids == ["p1"]
        assert "500000 VND (tổng cho 2 sản phẩm)" in result.reply
    if branch in {"policy", "combined"}:
        assert result.citations[0].passage_id == "returns"
        assert "hàng chưa dùng và còn nhãn" in result.reply
    assert runtime.budget.model_calls == model_calls
    assert {e["stage"] for e in runtime.trace} >= {"model", "routing", "validation"}


async def test_graph_is_acyclic_without_checkpointer():
    from medusa_ai.graph import build_graph

    graph = build_graph()
    assert graph.checkpointer is None
    nodes = graph.get_graph().nodes
    assert set(nodes) == {
        "__start__",
        "coordinator",
        "product",
        "support",
        "advisor",
        "finalize",
        "__end__",
    }


@pytest.mark.parametrize("branch,models,tools", [("policy", 2, 1), ("combined", 4, 3)])
async def test_no_policy_source_is_honest(branch, models, tools):
    from medusa_ai.graph import run_chat

    result = await run_chat(request_data(), make_runtime(branch, passages=[]))
    assert result.citations == []
    assert "nguồn" in result.reply
    assert result.usage.model_calls == models
    assert result.usage.tool_calls == tools


async def test_no_catalog_source_no_match():
    from medusa_ai.graph import run_chat

    result = await run_chat(request_data(), make_runtime(facts=[], quotes=[]))
    assert result.product_ids == []
    assert "Chưa tìm thấy" in result.reply


@pytest.mark.parametrize("role", ["coordinator", "advisor", "support"])
async def test_tool_permissions(role):
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    forbidden = response(calls=[call("shell", {"command": "printenv"})])
    if role == "coordinator":
        steps = [forbidden]
        branch = "product"
    elif role == "advisor":
        steps = demo_steps("product")[:-1] + [forbidden]
        branch = "product"
    else:
        steps = [response(plan("policy")), forbidden]
        branch = "policy"
    runtime = make_runtime(branch, steps=steps)
    with pytest.raises(AiError, match="invalid_tool"):
        await run_chat(request_data(), runtime)
    assert all(e.get("tool") != "shell" for e in runtime.trace)


async def test_product_search_uses_the_trusted_query_whatever_the_model_sent():
    # The server fills catalog_search arguments with the trusted query (mirrors agents/product.ts after pilot fix C1).
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    steps = demo_steps("product")
    seen = {}
    quote = steps[2]

    def drifted(request):
        return response(calls=[call("catalog_search", {"terms": ["different"]}, "search1")])

    def checked_quote(request):
        seen["history"] = request.messages[-2]["toolCalls"][0]["arguments"]
        seen["trusted"] = json.loads(request.messages[1]["content"])["trustedQuery"]
        return quote(request)

    steps[1], steps[2] = drifted, checked_quote
    runtime = make_runtime(steps=steps)
    result = await run_chat(request_data(), runtime)
    assert seen["history"] == seen["trusted"]
    assert result.product_ids


async def test_unknown_variant_is_denied_before_commerce_tool():
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    steps = demo_steps("product")[:2] + [
        response(
            calls=[call("commerce_quote", {"variantIds": ["foreign"], "quantity": 2}, "call2")]
        )
    ]
    runtime = make_runtime(steps=steps)
    with pytest.raises(AiError, match="invalid_input"):
        await run_chat(request_data(), runtime)
    assert runtime.budget.tool_calls == 1


async def test_foreign_product_output_rejected():
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat

    _, _, _, decision = base_case()
    runtime = make_runtime()
    runtime.catalog.facts[0]["productId"] = "foreign"
    request = request_data()
    request["state"]["conditions"] = {
        "terms": [],
        "attributes": {},
        "maxBudget": None,
        "productIds": ["p1"],
        "limit": 5,
    }
    with pytest.raises(AiError, match="invalid_output"):
        await run_chat(request, runtime)


async def test_wrong_scope_denied_before_support_model():
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat

    runtime = make_runtime("policy")
    runtime.knowledge.scope = {"salesChannelId": "foreign", "locale": "vi"}
    with pytest.raises(AiError, match="configuration"):
        await run_chat(request_data(), runtime)
    assert runtime.budget.model_calls == 1
    assert runtime.budget.tool_calls == 0


async def test_currency_mismatch_routes_to_clarify():
    from medusa_ai.graph import run_chat

    runtime = make_runtime(
        steps=[
            response(
                plan(
                    conditionsUpdate={
                        "terms": ["ao"],
                        "maxBudget": {"amount": "20", "currency": "USD"},
                    }
                )
            )
        ]
    )
    result = await run_chat(request_data(), runtime)
    assert result.product_ids == []
    assert "VND" in result.reply and "tỷ giá" in result.reply
    assert result.usage.model_calls == 1


async def test_condition_merge_preserves_quantity_and_removes_attribute():
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    request = request_data()
    request["state"]["conditions"] = base_case()[1]
    steps = [
        response(
            plan(quantity=None, conditionsUpdate={"attributes": {"color": None, "size": ["M"]}})
        )
    ] + demo_steps("product")[1:]
    result = await run_chat(request, make_runtime(steps=steps))
    assert result.next_state.conditions.quantity == 2
    assert result.next_state.conditions.attributes == {"size": ["M"]}
    assert result.next_state.conditions.max_budget.amount == "500000"


async def test_policy_cannot_change_quantity():
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat

    with pytest.raises(AiError, match="invalid_output"):
        await run_chat(
            request_data(), make_runtime("policy", steps=[response(plan("policy", quantity=3))])
        )


async def test_retry_consumes_shared_attempt_budget():
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat

    runtime = make_runtime("clarify", steps=[AiError("network"), response(plan("clarify"))])
    result = await run_chat(request_data(), runtime)
    assert result.usage.model_calls == 2 and result.usage.retries == 1
    assert result.usage.input_tokens is None and result.usage.cost_usd is None


async def test_retry_cannot_create_extra_model_budget():
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    runtime = make_runtime(steps=[AiError("rate_limit")] + demo_steps("product"))
    with pytest.raises(AiError, match="budget_exceeded"):
        await run_chat(request_data(), runtime)
    assert runtime.budget.model_calls == 4


async def test_deadline_cancels_slow_provider():
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat
    from medusa_ai.runtime import BudgetConfig, BudgetController

    async def slow(request):
        await asyncio.sleep(0.1)
        return response(plan("clarify"))

    runtime = make_runtime(
        "clarify", steps=[slow], budget=BudgetController(BudgetConfig(deadline_ms=5))
    )
    with pytest.raises(AiError, match="timeout"):
        await run_chat(request_data(), runtime)


async def test_context_cannot_be_reused_for_another_request():
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat

    runtime = make_runtime("clarify")
    await run_chat(request_data(), runtime)
    with pytest.raises(AiError, match="configuration"):
        await run_chat(request_data(), runtime)


async def test_concurrent_contexts_do_not_mix_sales_or_state():
    from medusa_ai.graph import run_chat

    left = request_data()
    right = copy.deepcopy(left)
    right.update(message="Chào bạn", traceId="other")
    right["sales"]["salesChannelId"] = "other"
    a, b = await asyncio.gather(
        run_chat(left, make_runtime()), run_chat(right, make_runtime("clarify"))
    )
    assert a.product_ids == ["p1"] and b.product_ids == []
    assert a.trace_id != b.trace_id
    assert a.next_state.history[0].content != b.next_state.history[0].content


async def test_trace_is_metadata_only():
    from medusa_ai.graph import run_chat

    runtime = make_runtime("combined")
    await run_chat(request_data(), runtime)
    raw = json.dumps(runtime.trace, ensure_ascii=False)
    assert "Áo cotton" not in raw and "Đổi trả" not in raw and "Tìm áo" not in raw
    assert "handoff" in raw and "advisor-v4" in raw


async def test_user_state_snapshot_not_changed_during_model():
    from medusa_ai.graph import run_chat

    request = request_data()

    async def mutate(model_request):
        request["sales"]["currency"] = "USD"
        request["state"]["history"].append({"role": "user", "content": "Injected"})
        return response(plan("clarify"))

    result = await run_chat(request, make_runtime("clarify", steps=[mutate]))
    assert len(result.next_state.history) == 2


@pytest.mark.parametrize("bad", ['{"__proto__":{}}', '{"constructor":{}}', "NaN", "[]"])
async def test_malformed_model_json_is_safe(bad):
    from medusa_ai.errors import AiError
    from medusa_ai.graph import run_chat

    reply = response(plan("clarify"))
    reply["content"] = bad
    with pytest.raises(AiError, match="invalid_output"):
        await run_chat(request_data(), make_runtime(steps=[reply]))


async def test_external_tracing_is_disabled_even_when_inherited_environment_enables_it(monkeypatch):
    from langsmith import get_tracing_context

    from medusa_ai.graph import run_chat

    monkeypatch.setenv("LANGSMITH_TRACING", "true")
    captured = []

    def check(request):
        captured.append(get_tracing_context().get("enabled"))
        return response(plan("clarify"))

    await run_chat(request_data(), make_runtime("clarify", steps=[check]))
    assert captured == [False]


async def test_smoke_report_contains_four_graph_runs_and_explicit_evidence_level():
    from medusa_ai.smoke import build_report

    report = await build_report()
    assert report["cases"] == 4 and report["llmApiCalls"] == 0 and report["heldOutRead"] is False
    assert report["level"] == "real-langgraph-scripted-model-test-double-tools"
    assert [r["branch"] for r in report["records"]] == ["clarify", "product", "policy", "combined"]
    assert report["records"][-1]["result"]["usage"]["toolCalls"] == 3


@pytest.mark.parametrize(
    "done", [{"done": 1}, {"done": False}, {"done": True, "extra": "field"}, {}]
)
async def test_product_final_message_content_is_not_used(done):
    # The final Product message only signals "enough evidence"; its content is never used (pilot fix, product-v3).
    from medusa_ai.graph import run_chat
    from medusa_ai.testing import demo_steps

    advisor = demo_steps("product")[3]
    result = await run_chat(request_data(), make_runtime(steps=[response(plan()), response(done), advisor]))
    assert result.product_ids == []