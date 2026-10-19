import json

import httpx
import pytest
from fastapi.testclient import TestClient
from test_bridge import envelope
from test_policy_snapshot import registry_data

from medusa_ai.bridge_contracts import BridgeRequest
from medusa_ai.errors import AiError
from medusa_ai.medusa_tools import MedusaTools
from medusa_ai.policy_snapshot import PolicyRegistry
from medusa_ai.production import BridgeKnowledge, create_production_app

SERVICE = "ephemeral-service-token-for-test-32chars"
TOOL = "ephemeral-tool-token-for-test-32characters"


def env_data(path):
    return {"AI_SERVICE_TOKEN": SERVICE, "AI_MEDUSA_TOOL_TOKEN": TOOL,
            "AI_MEDUSA_TOOL_URL": "http://127.0.0.1:9000", "AI_PROVIDER": "deepseek",
            "AI_MODEL": "deepseek-flash", "DEEPSEEK_API_KEY": "ephemeral-not-real-key",
            "AI_POLICY_DOCUMENTS": str(path)}


@pytest.mark.parametrize("patch", [{"DEEPSEEK_API_KEY": ""}, {"AI_MEDUSA_TOOL_TOKEN": SERVICE},
    {"AI_PROVIDER": "other"}, {"AI_MODEL": "unknown"}, {"AI_MEDUSA_TOOL_URL": "http://evil.test"},
    {"AI_POLICY_DOCUMENTS": "relative.json"}, {"AI_SERVICE_TOKEN": "short"}])
def test_unconfigured_runtime_fail_closed_without_upstream(tmp_path, patch):
    file = tmp_path / "policy.json"
    file.write_text(json.dumps(registry_data()))
    env = {**env_data(file), **patch}
    client = TestClient(create_production_app(env))
    assert client.get("/healthz").status_code == 200
    assert client.get("/readyz").status_code == 503
    assert client.post("/internal/v1/medusa-chat", content="bad").status_code in {401, 503}


def test_readiness_checks_snapshot_and_medusa_without_model_probe(tmp_path):
    file = tmp_path / "policy.json"
    file.write_text(json.dumps(registry_data()))
    calls = []

    def handle(request):
        calls.append(str(request.url))
        assert request.url.host == "127.0.0.1" and request.url.path == "/internal/ai/v1/ready"
        assert "authorization" not in request.headers
        return httpx.Response(200, text="OK")

    client = TestClient(create_production_app(env_data(file), transport=httpx.MockTransport(handle)))
    assert client.get("/readyz").json() == {
        "status": "ready", "checks": {"configuration": True, "policySnapshot": True, "medusaHealth": True},
        "providerValidation": "not_probed",
    }
    file.unlink()
    assert client.get("/readyz").status_code == 503
    assert len(calls) == 1


def test_readiness_upstream_failure_and_no_default_offline_chat(tmp_path):
    file = tmp_path / "policy.json"
    file.write_text(json.dumps(registry_data()))
    client = TestClient(create_production_app(env_data(file), transport=httpx.MockTransport(
        lambda _: httpx.Response(503, text="private"))))
    response = client.get("/readyz")
    assert response.status_code == 503 and "private" not in response.text
    assert response.json()["checks"]["medusaHealth"] is False
    assert client.post("/internal/v1/chat", content="bad", headers={"Authorization": f"Bearer {SERVICE}"}).status_code == 503


async def test_bm25_attestation_uses_one_sequence_without_caller_scope_or_text():
    raw = envelope()
    raw["chat"]["sales"]["salesChannelId"] = "sc_test"
    request = BridgeRequest.model_validate(raw)
    snapshot = PolicyRegistry(registry_data()).snapshot("sc_test")
    calls = []

    def handle(wire):
        payload = json.loads(wire.content)
        calls.append(payload)
        assert payload["tool"] == "knowledge_attest"
        assert payload["arguments"] == {"generation": snapshot.generation,
            "passageIds": [snapshot.passages[0]["passageId"]]}
        return httpx.Response(200, json={"version": "ai-tool-v1", "traceId": request.chat.trace_id,
            "sequence": 1, "items": snapshot.passages})

    tools = MedusaTools("http://127.0.0.1:9000", TOOL, request, transport=httpx.MockTransport(handle))
    try:
        knowledge = BridgeKnowledge(snapshot, tools, request.chat.sales)
        assert knowledge.scope == {"salesChannelId": "sc_test", "locale": "vi"}
        assert await knowledge.retrieve("đổi trả", 1) == snapshot.passages
        assert len(calls) == 1
    finally:
        await tools.aclose()


async def test_authority_cannot_return_extra_or_changed_policy():
    raw = envelope()
    raw["chat"]["sales"]["salesChannelId"] = "sc_test"
    request = BridgeRequest.model_validate(raw)
    snapshot = PolicyRegistry(registry_data()).snapshot("sc_test")
    changed = [{**snapshot.passages[0], "version": "forged"}]
    tools = MedusaTools("http://127.0.0.1:9000", TOOL, request, transport=httpx.MockTransport(
        lambda _: httpx.Response(200, json={"version": "ai-tool-v1", "traceId": request.chat.trace_id,
            "sequence": 1, "items": changed})))
    try:
        with pytest.raises(AiError, match="invalid_response"):
            await BridgeKnowledge(snapshot, tools, request.chat.sales).retrieve("đổi trả", 1)
    finally:
        await tools.aclose()
