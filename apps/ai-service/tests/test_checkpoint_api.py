import inspect
import json

import httpx
from fastapi.testclient import TestClient
from test_bridge import HEADERS, TOKEN
from test_checkpoint_execution import MemoryExecutionStore, execution_envelope
from test_graph import make_runtime, request_data

from medusa_ai.api import create_app
from medusa_ai.bridge_contracts import BridgeRequest
from medusa_ai.checkpoints.authority import binding_digest
from medusa_ai.checkpoints.execution import NativeExecution
from medusa_ai.medusa_tools import MedusaTools


def payload():
    issuer, execution = execution_envelope()
    raw = {"version": "python-medusa-v1", "chat": request_data(),
           "authority": {"leaseId": execution.lease_id, "issuedAt": execution.proof.issued_at,
                         "expiresAt": execution.proof.expires_at},
           "execution": execution.model_dump(by_alias=True)}
    return issuer, execution, raw


def test_api_preserves_durable_budget_and_returns_internal_receipt():
    issuer, execution, raw = payload()
    store = MemoryExecutionStore()
    async def fresh():
        pass
    async def factory(request):
        native = await NativeExecution.create(store, issuer, execution, fresh)
        await native.budget.reserve("model")
        await native.budget.reserve("model")
        runtime = make_runtime("clarify")
        runtime.execution, runtime.budget = native, native.budget
        runtime.close_callback = native.aclose
        return runtime
    with TestClient(create_app(TOKEN, bridge_runtime_factory=factory)) as client:
        response = client.post("/internal/v1/medusa-chat", json=raw, headers=HEADERS)
    assert response.status_code == 200, response.text
    assert response.json()["result"]["usage"]["modelCalls"] == 3
    assert response.json()["receipt"]["usage"]["modelCalls"] == 3
    assert store.run.usage.model_calls == 3


def test_api_denies_native_envelope_when_runtime_is_accidentally_stateless():
    _, _, raw = payload()
    with TestClient(create_app(TOKEN, bridge_runtime_factory=lambda _: make_runtime("clarify"))) as client:
        result = client.post("/internal/v1/medusa-chat", json=raw, headers=HEADERS)
        assert result.status_code == 503
        assert result.json() == {"errorCode": "configuration"}


async def test_fresh_authority_callback_is_control_plane_not_a_tool():
    assert hasattr(MedusaTools, "authorize_execution"), "Missing fresh execution authority callback"
    _, execution, raw = payload()
    request = BridgeRequest.model_validate(raw)
    paths = []
    def handle(wire):
        paths.append(wire.url.path)
        assert json.loads(wire.content) == execution.model_dump(by_alias=True)
        return httpx.Response(200, json={"version": "checkpoint-authority-confirmed-v1",
            "leaseId": execution.lease_id, "traceId": execution.trace_id,
            "bindingDigest": binding_digest(execution.proof.binding), "sessionRevision": 0})
    tools = MedusaTools("http://127.0.0.1:9000", TOKEN, request, transport=httpx.MockTransport(handle))
    try:
        await tools.authorize_execution(execution)
        await tools.authorize_execution(execution)
        assert paths == ["/internal/ai/v1/execution-authority"] * 2
        assert tools._sequence == 0
    finally:
        await tools.aclose()


def test_authenticated_deletion_is_purpose_scoped_and_size_bounded():
    assert "checkpoint_delete_factory" in inspect.signature(create_app).parameters, "Missing checkpoint delete handler"
    issuer, execution, _ = payload()
    deleted = []
    async def deletion(envelope):
        deleted.append(issuer.verify_deletion(envelope).binding.session_id)
    with TestClient(create_app(TOKEN, checkpoint_delete_factory=deletion)) as client:
        url = "/internal/v1/checkpoint-delete"
        assert client.post(url, content="bad").status_code == 401
        assert client.post(url, json=execution.model_dump(by_alias=True), headers=HEADERS).status_code == 422
        assert client.post(url, content="x" * 131073, headers=HEADERS).status_code == 413
        result = client.post(url, json=issuer.delete(execution.proof.as_proof()).model_dump(by_alias=True), headers=HEADERS)
        assert result.status_code == 200 and result.json() == {"status": "deleted"}
    assert deleted == ["session"]
