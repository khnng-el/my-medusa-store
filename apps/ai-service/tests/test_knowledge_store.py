import importlib
import json

import httpx
import pytest

from medusa_ai.errors import AiError


def store_module():
    return importlib.import_module("medusa_ai.knowledge.store")


@pytest.mark.parametrize("url,collection", [
    ("https://example.com:6333", "ai_py_knowledge_demo_main"),
    ("http://127.0.0.1:6333/path", "ai_py_knowledge_demo_main"),
    ("http://user@127.0.0.1:6333", "ai_py_knowledge_demo_main"),
    ("http://127.0.0.1:6333", "ai_knowledge_demo_main"),
    ("http://127.0.0.1:6333", "user_catalog"),
])
def test_store_rejects_wrong_namespace_and_nonlocal_url(tmp_path, url, collection):
    with pytest.raises(AiError, match="configuration"):
        store_module().QdrantStore(url, collection, tmp_path)


async def test_store_refuses_to_claim_existing_unowned_collection(tmp_path):
    mutations = []

    def respond(request):
        if request.method in {"PUT", "DELETE"}:
            mutations.append(str(request.url))
        if request.url.path == "/":
            return httpx.Response(200, json={"version": "1.16.3"})
        result = [] if request.url.path.endswith("points") else {
            "config": {"params": {"vectors": {"size": 384, "distance": "Cosine"}}}}
        return httpx.Response(200, json={"status": "ok", "result": result})

    store = store_module().QdrantStore("http://127.0.0.1:6333", "ai_py_knowledge_demo_main", tmp_path,
                                      transport=httpx.MockTransport(respond))
    try:
        with pytest.raises(AiError, match="configuration"):
            await store.ensure_owned()
        assert not mutations
    finally:
        await store.aclose()


async def test_wrong_server_version_is_rejected_before_mutation(tmp_path):
    seen = []

    def respond(request):
        seen.append(request.method)
        return httpx.Response(200, json={"version": "1.17.0"})

    store = store_module().QdrantStore("http://127.0.0.1:6333", "ai_py_knowledge_demo_main", tmp_path,
                                      transport=httpx.MockTransport(respond))
    with pytest.raises(AiError, match="configuration"):
        await store.ensure_owned()
    assert seen == ["GET"]
    await store.aclose()


async def test_http_body_is_bounded_and_no_redirect(tmp_path):
    for response in [httpx.Response(200, content=b"x" * 2000001),
                     httpx.Response(302, headers={"location": "http://example.com"})]:
        calls = []

        def respond(request, calls=calls, response=response):
            calls.append(request)
            return response

        store = store_module().QdrantStore("http://127.0.0.1:6333", "ai_py_knowledge_demo_main", tmp_path,
                                          transport=httpx.MockTransport(respond))
        with pytest.raises(AiError):
            await store.active({"salesChannelId": "channel", "locale": "vi"})
        assert len(calls) == 1
        await store.aclose()


async def test_gc_cannot_target_active_or_history_and_requires_grace(tmp_path):
    from test_knowledge_index import snapshot

    from medusa_ai.knowledge.manifest import build_manifest
    manifest = build_manifest(snapshot(), "test_model_v1")
    deletions = []

    def respond(request):
        path = request.url.path
        if path == "/":
            return httpx.Response(200, json={"version": "1.16.3"})
        if path.endswith("count"):
            result = {"count": 0 if deletions else 1}
        elif path.endswith("delete"):
            deletions.append(json.loads(request.content)["filter"])
            result = {"status": "completed"}
        elif path.endswith("points"):
            ids = json.loads(request.content)["ids"]
            payload = store.owner_payload() if ids == [store.owner_id] else {"kind": "manifest", "manifest": manifest.wire()}
            result = [{"id": ids[0], "payload": payload}]
        else:
            result = {"config": {"params": {"vectors": {"size": 384, "distance": "Cosine"}}}}
        return httpx.Response(200, json={"status": "ok", "result": result})

    store = store_module().QdrantStore("http://127.0.0.1:6333", "ai_py_knowledge_demo_main", tmp_path,
                                      transport=httpx.MockTransport(respond))
    with pytest.raises(AiError, match="invalid_input"):
        await store.gc(snapshot().scope, apply=True, grace_ms=299999)
    result = await store.gc(snapshot().scope, apply=True)
    assert result["deleted"] == 1
    assert {"key": "generation", "match": {"value": manifest.generation}} in deletions[0]["must_not"]
    assert {"key": "kind", "match": {"value": "passage"}} in deletions[0]["must"]
    assert not list(tmp_path.iterdir())
    await store.aclose()
