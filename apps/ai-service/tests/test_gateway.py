import json
from pathlib import Path

import httpx
import pytest

from medusa_ai.errors import AiError
from medusa_ai.gateway import GATEWAY_MODELS, GatewayLedger, GatewayProvider, gateway_endpoint
from medusa_ai.ports import ModelRequest
from medusa_ai.production import ProductionConfig

KEY = "ephemeral-gateway-test-only"
BASE = "https://router.example.test/v1"
MODEL = "alitp-intl/deepseek-v4.1-flash"
REQUEST = ModelRequest("support", "test", [{"role": "user", "content": "Đổi trả?"}], [])


def payload(model: str = "deepseek-v4.1-flash") -> dict:
    return {"model": model, "choices": [{"index": 0, "finish_reason": "stop",
            "message": {"role": "assistant", "content": '{"ok":true}'}}],
            "usage": {"prompt_tokens": 3, "completion_tokens": 5}}


def provider(tmp_path: Path, handle, cap: int = 5) -> GatewayProvider:
    return GatewayProvider(KEY, BASE, MODEL, GatewayLedger(tmp_path / "ledger.jsonl", cap), transport=httpx.MockTransport(handle))


def test_endpoint_accepts_only_https_dns_hosts_with_the_v1_path():
    assert gateway_endpoint("https://router.example.test/v1") == "https://router.example.test/v1/chat/completions"
    assert gateway_endpoint("https://router.example.test/v1/") == "https://router.example.test/v1/chat/completions"
    for bad in ["http://router.example.test/v1", "https://router.example.test/v2", "https://user:pw@router.example.test/v1",
                "https://router.example.test:8443/v1", "https://router.example.test/v1?x=1", "https://127.0.0.1/v1",
                "https://localhost/v1", "https://router/v1", "not a url", ""]:
        with pytest.raises(AiError, match="configuration"):
            gateway_endpoint(bad)


async def test_request_has_no_provider_specific_fields_and_reports_the_requested_model(tmp_path):
    seen = {}

    def handle(request):
        seen["url"], seen["auth"], seen["body"] = str(request.url), request.headers["authorization"], json.loads(request.content)
        return httpx.Response(200, json=payload())

    client = provider(tmp_path, handle)
    try:
        result = await client.complete(REQUEST)
    finally:
        await client.aclose()
    assert seen["url"] == "https://router.example.test/v1/chat/completions" and seen["auth"] == f"Bearer {KEY}"
    assert seen["body"]["model"] == MODEL and "thinking" not in seen["body"] and seen["body"]["max_tokens"] == 1536
    assert result["model"] == "alitp-intl_deepseek-v4_1-flash" and result["usage"] == {"inputTokens": 3, "outputTokens": 5}
    assert client.reported_models == {"deepseek-v4.1-flash"}


async def test_every_attempt_is_counted_and_the_cap_stops_before_the_network(tmp_path):
    calls = {"n": 0}

    def handle(request):
        calls["n"] += 1
        return httpx.Response(500) if calls["n"] == 1 else httpx.Response(200, json=payload())

    client = provider(tmp_path, handle, cap=2)
    try:
        with pytest.raises(AiError, match="upstream"):
            await client.complete(REQUEST)
        await client.complete(REQUEST)
        with pytest.raises(AiError, match="budget_exceeded"):
            await client.complete(REQUEST)
    finally:
        await client.aclose()
    assert calls["n"] == 2
    rows = [json.loads(line) for line in (tmp_path / "ledger.jsonl").read_text().splitlines()]
    assert len(rows) == 2 and all(set(r) == {"ts", "model"} and r["model"] == MODEL for r in rows)


def test_ledger_rejects_a_tampered_file_and_relative_paths(tmp_path):
    file = tmp_path / "ledger.jsonl"
    file.write_text('{"ts":"2026-01-01T00:00:00.000Z","model":"m"}\n{"ts":"x","model":"m","key":"secret"}\n')
    with pytest.raises(AiError, match="configuration"):
        GatewayLedger(file, 10).used()
    with pytest.raises(AiError, match="configuration"):
        GatewayLedger(Path("relative.jsonl"), 10)
    with pytest.raises(AiError, match="configuration"):
        GatewayLedger(file, 0)


def test_only_approved_models_and_printable_keys(tmp_path):
    assert {"alitp-intl/deepseek-v4.1-flash", "cx/gpt-6.1-sol", "ag/gemini-3.8-flash-high"} == GATEWAY_MODELS
    ledger = GatewayLedger(tmp_path / "l.jsonl", 1)
    for model, key in [("gpt-4", KEY), (MODEL, ""), (MODEL, "bad key")]:
        with pytest.raises(AiError, match="configuration"):
            GatewayProvider(key, BASE, model, ledger)


def gateway_env(tmp_path: Path) -> dict[str, str]:
    policy = tmp_path / "policy.json"
    policy.write_text("{}")
    return {"AI_SERVICE_TOKEN": "ephemeral-service-token-for-test-32chars", "AI_MEDUSA_TOOL_TOKEN": "ephemeral-tool-token-for-test-32characters",
            "AI_MEDUSA_TOOL_URL": "http://127.0.0.1:9000", "AI_POLICY_DOCUMENTS": str(policy), "AI_PROVIDER": "openai-compatible",
            "AI_GATEWAY_BASE_URL": BASE, "AI_GATEWAY_API_KEY": KEY, "AI_MODEL": MODEL, "AI_GATEWAY_MAX_MODEL_CALLS": "1300",
            "AI_GATEWAY_LEDGER": str(tmp_path / "ledger.jsonl")}


def test_production_config_selects_the_gateway(tmp_path):
    config = ProductionConfig.load(gateway_env(tmp_path))
    assert (config.provider, config.model, config.cap, config.gateway_url) == ("openai-compatible", MODEL, 1300, BASE)
    assert "ephemeral-gateway" not in repr(config)


@pytest.mark.parametrize("patch", [{"AI_GATEWAY_BASE_URL": "http://router.example.test/v1"}, {"AI_MODEL": "deepseek-flash"},
    {"AI_GATEWAY_MAX_MODEL_CALLS": "0"}, {"AI_GATEWAY_MAX_MODEL_CALLS": ""}, {"AI_GATEWAY_LEDGER": "ledger.jsonl"},
    {"AI_GATEWAY_LEDGER": "/tmp/.env.gateway"}, {"AI_GATEWAY_API_KEY": ""}, {"AI_PROVIDER": "other"}])
def test_production_config_refuses_an_incomplete_gateway(tmp_path, patch):
    with pytest.raises(AiError, match="configuration"):
        ProductionConfig.load({**gateway_env(tmp_path), **patch})
