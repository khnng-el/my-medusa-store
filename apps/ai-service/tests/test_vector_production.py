import json

import httpx
import pytest
from fastapi.testclient import TestClient
from test_bridge import envelope
from test_knowledge_index import Embeddings, snapshot
from test_production import SERVICE, env_data

from medusa_ai.embeddings import MODEL_ID
from medusa_ai.knowledge.manifest import PROTOCOL, build_manifest, point_id
from medusa_ai.production import create_production_app


def vector_env(tmp_path):
    path = tmp_path / "policy.json"
    path.write_text(json.dumps({"version": "policy-snapshot-v1", "scopes": [{
        "salesChannelId": "channel", "locale": "vi", "documents": [{"sourceId": "policy",
        "documentId": "returns", "version": "v1", "demo": True, "text": "Đổi trả trong 14 ngày."}],
    }]}))
    return {**env_data(path), "AI_PYTHON_RETRIEVAL_MODE": "vector",
            "AI_PYTHON_QDRANT_URL": "http://127.0.0.1:6333",
            "AI_PYTHON_QDRANT_COLLECTION": "ai_py_knowledge_demo_main",
            "AI_PYTHON_KNOWLEDGE_LOCK_ROOT": str(tmp_path / "locks"),
            "AI_PYTHON_E5_CACHE": str(tmp_path / "model")}


def test_vector_missing_settings_cannot_be_ready(tmp_path):
    env = vector_env(tmp_path)
    del env["AI_PYTHON_QDRANT_COLLECTION"]
    with TestClient(create_production_app(env, transport=httpx.MockTransport(lambda _: httpx.Response(200)))) as client:
        assert client.get("/readyz").status_code == 503


@pytest.mark.parametrize("threshold", ["nan", "inf", "-0.1", "1.1", "invalid"])
def test_threshold_invalid_configuration_fails_before_io(tmp_path, threshold):
    env = {**vector_env(tmp_path), "AI_PYTHON_VECTOR_THRESHOLD": threshold}
    calls = []
    def respond(request):
        calls.append(request)
        return httpx.Response(200)
    with TestClient(create_production_app(env, transport=httpx.MockTransport(respond))) as client:
        assert client.get("/readyz").status_code == 503
    assert not calls


def test_vector_lifespan_readiness_and_missing_authority(tmp_path, monkeypatch):
    from medusa_ai.embeddings import E5Local

    class Model(Embeddings):
        model_id = MODEL_ID
        closed = False

        async def aclose(self):
            self.closed = True

    model = Model()
    monkeypatch.setattr(E5Local, "load", lambda path: model)
    env = vector_env(tmp_path)
    manifest = build_manifest(snapshot(), MODEL_ID)
    provider_calls = []

    def respond(request):
        if request.url.host != "127.0.0.1":
            provider_calls.append(str(request.url))
            pytest.fail("Readiness must not call provider")
        if request.url.port == 9000:
            return httpx.Response(200, text="OK")
        if request.url.path == "/":
            return httpx.Response(200, json={"version": "1.16.3"})
        if request.url.path.endswith("points"):
            ids = json.loads(request.content)["ids"]
            payload = ({"kind": "owner", "protocol": PROTOCOL,
                        "collection": env["AI_PYTHON_QDRANT_COLLECTION"], "dimension": 384}
                       if ids == [point_id([PROTOCOL, "owner"])] else {"kind": "manifest", "manifest": manifest.wire()})
            result = [{"id": ids[0], "payload": payload}]
        else:
            result = {"config": {"params": {"vectors": {"size": 384, "distance": "Cosine"}}}}
        return httpx.Response(200, json={"status": "ok", "result": result})

    with TestClient(create_production_app(env, transport=httpx.MockTransport(respond))) as client:
        ready = client.get("/readyz")
        assert ready.status_code == 200
        assert ready.json()["checks"]["vectorRuntime"] is True
        raw = envelope()
        raw["chat"]["sales"]["salesChannelId"] = "channel"
        result = client.post("/internal/v1/medusa-chat", json=raw,
                             headers={"Authorization": f"Bearer {SERVICE}"})
        assert result.status_code == 503
        assert not provider_calls
    assert model.closed
