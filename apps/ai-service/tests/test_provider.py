import json

import httpx
import pytest

from medusa_ai.errors import AiError
from medusa_ai.ports import ModelRequest
from medusa_ai.provider import DeepSeekProvider
from medusa_ai.runtime import BudgetConfig, BudgetController, RunContext, call_model
from medusa_ai.testing import DemoTools

KEY = "ephemeral-provider-test-only"
REQUEST = ModelRequest("support", "test", [{"role": "user", "content": "Đổi trả?"}], [])


def payload():
    return {
        "id": "chat-id", "object": "chat.completion", "created": 1,
        "model": "deepseek-flash",
        "choices": [{"index": 0, "finish_reason": "stop", "message": {
            "role": "assistant", "content": '{"ok":true}',
        }}],
        "usage": {"prompt_tokens": 3, "completion_tokens": 5, "total_tokens": 8},
    }


async def test_provider_fixed_endpoint_payload_and_usage():
    def handle(request):
        assert str(request.url) == "https://api.deepseek.com/chat/completions"
        assert request.headers["authorization"] == f"Bearer {KEY}"
        body = json.loads(request.content)
        assert body["stream"] is False and body["tool_choice"] == "none"
        assert body["thinking"] == {"type": "disabled"}
        assert "role" not in body and "prompt_version" not in body
        return httpx.Response(200, json=payload())

    provider = DeepSeekProvider(KEY, "deepseek-flash", transport=httpx.MockTransport(handle))
    try:
        result = await provider.complete(REQUEST)
        assert result["content"] == '{"ok":true}'
        assert result["usage"] == {"inputTokens": 3, "outputTokens": 5}
    finally:
        await provider.aclose()


async def test_tool_calls_preserve_arguments_and_translate_history():
    raw = payload()
    raw["choices"][0].update(finish_reason="tool_calls")
    raw["choices"][0]["message"].update(content=None, tool_calls=[{
        "id": "call1", "type": "function", "function": {
            "name": "knowledge_retrieve", "arguments": '{"query":"đổi trả","limit":1}',
        },
    }])
    request = ModelRequest("support", "test", [
        {"role": "assistant", "content": None, "toolCalls": [
            {"id": "old", "name": "knowledge_retrieve", "arguments": {"query": "x", "limit": 1}},
        ]},
        {"role": "tool", "toolCallId": "old", "content": "[]"},
    ], [{"name": "knowledge_retrieve", "description": "test", "parameters": {"type": "object"}}])

    def handle(wire):
        messages = json.loads(wire.content)["messages"]
        assert messages[0]["tool_calls"][0]["function"]["arguments"] == '{"query":"x","limit":1}'
        assert messages[1]["tool_call_id"] == "old"
        return httpx.Response(200, json=raw)

    provider = DeepSeekProvider(KEY, "deepseek-flash", transport=httpx.MockTransport(handle))
    try:
        assert (await provider.complete(request))["toolCalls"] == [
            {"id": "call1", "name": "knowledge_retrieve", "arguments": {"query": "đổi trả", "limit": 1}},
        ]
    finally:
        await provider.aclose()


@pytest.mark.parametrize("status,code", [(401, "auth"), (403, "auth"), (429, "rate_limit"), (500, "upstream"), (302, "upstream")])
async def test_safe_http_errors(status, code):
    provider = DeepSeekProvider(KEY, "deepseek-flash", transport=httpx.MockTransport(
        lambda _: httpx.Response(status, text="private provider diagnostic")))
    try:
        with pytest.raises(AiError, match=code) as caught:
            await provider.complete(REQUEST)
        assert "private" not in str(caught.value) and KEY not in str(caught.value)
    finally:
        await provider.aclose()


@pytest.mark.parametrize("change,code", [
    (lambda p: p["choices"][0].update(finish_reason="length"), "truncated"),
    (lambda p: p["choices"][0].update(finish_reason="content_filter"), "invalid_response"),
    (lambda p: p["choices"].append(p["choices"][0]), "invalid_response"),
    (lambda p: p["choices"][0]["message"].update(content=" "), "invalid_response"),
    (lambda p: p["choices"][0]["message"].update(content="😀" * 8001), "invalid_response"),
    (lambda p: p["usage"].update(prompt_tokens=True), "invalid_response"),
    (lambda p: p.update(model="arbitrary-model"), "invalid_response"),
])
async def test_rejects_truncation_and_malformed_provider_result(change, code):
    raw = payload()
    change(raw)
    provider = DeepSeekProvider(KEY, "deepseek-flash", transport=httpx.MockTransport(
        lambda _: httpx.Response(200, json=raw)))
    try:
        with pytest.raises(AiError, match=code):
            await provider.complete(REQUEST)
    finally:
        await provider.aclose()


@pytest.mark.parametrize("arguments,name", [
    ('{"a":1,"a":2}', "knowledge_retrieve"), ('{"constructor":1}', "knowledge_retrieve"),
    ('{"a":NaN}', "knowledge_retrieve"), ('[]', "knowledge_retrieve"),
    ('{"query":"x"}', "shell"), ('{"query":"x"}', "knowledge_retrieve"),
])
async def test_invalid_or_unrequested_tool_is_denied(arguments, name):
    raw = payload()
    raw["choices"][0].update(finish_reason="tool_calls")
    raw["choices"][0]["message"].update(content=None, tool_calls=[{
        "id": "call1", "type": "function", "function": {"name": name, "arguments": arguments},
    }])
    # Even a known tool is forbidden when this request provided no tools.
    provider = DeepSeekProvider(KEY, "deepseek-flash", transport=httpx.MockTransport(
        lambda _: httpx.Response(200, json=raw)))
    try:
        with pytest.raises(AiError):
            await provider.complete(REQUEST)
    finally:
        await provider.aclose()


@pytest.mark.parametrize("body", [b"x" * 262145, b"not-json", b'{"model":"x","model":"y"}', b'\xff'])
async def test_bounded_strict_provider_body(body):
    provider = DeepSeekProvider(KEY, "deepseek-flash", transport=httpx.MockTransport(
        lambda _: httpx.Response(200, content=body)))
    try:
        with pytest.raises(AiError, match="invalid_response"):
            await provider.complete(REQUEST)
    finally:
        await provider.aclose()


@pytest.mark.parametrize("key,model", [("", "deepseek-flash"), ("x\nsecret", "deepseek-flash"), (KEY, "other")])
def test_config_rejects_empty_header_injection_and_unknown_model(key, model):
    with pytest.raises(AiError, match="configuration"):
        DeepSeekProvider(key, model)


async def test_only_runtime_retries_provider_429_with_shared_usage_budget():
    attempts = []

    def handle(_):
        attempts.append(True)
        return httpx.Response(429 if len(attempts) == 1 else 200, json=payload())

    provider = DeepSeekProvider(KEY, "deepseek-flash", transport=httpx.MockTransport(handle))
    tools = DemoTools([], [], [])
    ctx = RunContext(provider, tools, tools, tools, BudgetController(BudgetConfig()))
    try:
        result = await call_model(REQUEST, ctx)
        assert result.content == '{"ok":true}'
        assert (ctx.budget.model_calls, ctx.budget.retries) == (2, 1)
        assert ctx.budget.summary().input_tokens is None
    finally:
        await provider.aclose()


@pytest.mark.parametrize("arguments", ['{"a":1,"a":2}', '{"constructor":1}', '{"a":NaN}', '[]', '{"text":"' + '😀' * 6001 + '"}'])
async def test_requested_tool_arguments_still_require_bounded_strict_json(arguments):
    raw = payload()
    raw["choices"][0].update(finish_reason="tool_calls")
    raw["choices"][0]["message"].update(content=None, tool_calls=[{
        "id": "call1", "type": "function", "function": {"name": "knowledge_retrieve", "arguments": arguments},
    }])
    request = ModelRequest("support", "test", REQUEST.messages, [{
        "name": "knowledge_retrieve", "description": "test", "parameters": {"type": "object"},
    }])
    provider = DeepSeekProvider(KEY, "deepseek-flash", transport=httpx.MockTransport(lambda _: httpx.Response(200, json=raw)))
    try:
        with pytest.raises(AiError, match="invalid_response"):
            await provider.complete(request)
    finally:
        await provider.aclose()


@pytest.mark.parametrize("exception,code", [(httpx.ReadTimeout("private"), "timeout"), (httpx.ConnectError("private"), "network")])
async def test_transport_error_does_not_leak_diagnostics(exception, code):
    def handle(_):
        raise exception

    provider = DeepSeekProvider(KEY, "deepseek-flash", transport=httpx.MockTransport(handle))
    try:
        with pytest.raises(AiError, match=code) as caught:
            await provider.complete(REQUEST)
        assert "private" not in str(caught.value)
    finally:
        await provider.aclose()
