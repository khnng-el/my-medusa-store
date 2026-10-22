import pytest
from fastapi.testclient import TestClient
from test_api import TOKEN
from test_bridge import envelope
from test_graph import make_runtime

from medusa_ai.api import create_app
from medusa_ai.bridge_contracts import BridgeRequest
from medusa_ai.errors import AiError
from medusa_ai.grounding import parse


def test_vector_authority_is_outside_chat_and_strict():
    raw = envelope()
    raw["vectorAuthority"] = {"mode": "vector", "indexGeneration": "pyidx_" + "a" * 64,
                              "policyGeneration": "pysnap_" + "b" * 64, "modelId": "model_v1"}
    assert parse(BridgeRequest, raw).vector_authority.mode == "vector"
    raw["vectorAuthority"]["collection"] = "caller_collection"
    with pytest.raises(AiError):
        parse(BridgeRequest, raw)


def test_async_runtime_factory_is_awaited_with_lease_deadline():
    calls = []

    async def factory(request):
        calls.append(request.authority.lease_id)
        return make_runtime()

    with TestClient(create_app(TOKEN, bridge_runtime_factory=factory)) as client:
        response = client.post("/internal/v1/medusa-chat", json=envelope(),
                               headers={"Authorization": f"Bearer {TOKEN}"})
        assert response.status_code == 200
        assert len(calls) == 1
