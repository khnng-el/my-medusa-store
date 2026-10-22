"""Real E5/Qdrant and protected Medusa tests on resources owned by this run."""

import asyncio
import hashlib
import json
import os
import re
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from datetime import UTC, datetime
from pathlib import Path

import httpx

from medusa_ai.embeddings import E5Local
from medusa_ai.errors import AiError
from medusa_ai.knowledge.index import KnowledgeIndex
from medusa_ai.knowledge.lock import writer_lock
from medusa_ai.knowledge.retrieval import VectorIndex
from medusa_ai.knowledge.store import QdrantStore, passage_filter
from medusa_ai.policy_snapshot import PolicyRegistry, wire_hash
from medusa_ai.retrieval import Bm25Index

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = Path(os.environ["AI_PYTHON_TEST_EVIDENCE_DIR"])
IMAGE = "qdrant/qdrant:v1.16.3@sha256:0425e3e03e7fd9b3dc95c4214546afe19de2eb2e28ca621441a56663ac6e1f46"
LABEL = "medusa.ai.python-knowledge-test"
NAMESPACE = "ai_py_knowledge_test_" + datetime.now(UTC).strftime("%Y%m%d%H%M%S") + "_" + secrets.token_hex(4)
CACHE = ROOT / "apps/backend/.cache/ai-models/e5-761b726dd34fb83930e26aab4e9ac3899aa1fa78"
CASES = []


def command(args, *, env=None, cwd=ROOT, timeout=120):
    result = subprocess.run(["rtk", "proxy", *args], cwd=cwd, env=env, text=True,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=timeout)
    if result.returncode:
        raise RuntimeError("OWNED_TEST_COMMAND_FAILED: " + result.stdout[-3000:])
    return result.stdout.strip()


def inspect_owned(container):
    info = json.loads(command(["docker", "inspect", container]))[0]
    assert re.fullmatch(r"[a-f0-9]{64}", container)
    assert info["Id"] == container and info["Config"]["Image"] == IMAGE
    assert info["Config"]["Labels"][LABEL] == NAMESPACE
    return info


async def ready(url):
    async with httpx.AsyncClient(trust_env=False, timeout=1) as client:
        for _ in range(100):
            try:
                response = await client.get(url + "/")
                if response.status_code == 200 and response.json().get("version") == "1.16.3":
                    return
            except httpx.HTTPError:
                pass
            await asyncio.sleep(.1)
    raise RuntimeError("OWNED_QDRANT_NOT_READY")


def scoped(text="Đổi trả trong 14 ngày.", version="v1"):
    docs = [] if text is None else [{"sourceId": "policy", "documentId": "returns", "version": version, "text": text, "demo": True}]
    return PolicyRegistry({"version": "policy-snapshot-v1", "scopes": [
        {"salesChannelId": "lifecycle", "locale": "vi", "documents": docs}]}).snapshot("lifecycle")


async def benchmark(store, model):
    source = ROOT / "apps/backend/src/lib/ai/fixtures/policies.json"
    query_source = ROOT / "ai-evals/cases/retrieval-dev.json"
    fixture, queries = json.loads(source.read_text()), json.loads(query_source.read_text())
    assert queries["version"] == "retrieval-dev-v1" and queries["demo"] is True
    assert all(q["split"] == "dev" for q in queries["cases"])
    docs = [{"sourceId": p["sourceId"], "documentId": p["passageId"], "version": p["version"],
             "text": p["text"], "demo": p["demo"]} for p in fixture["passages"]]
    snap = PolicyRegistry({"version": "policy-snapshot-v1", "scopes": [{"salesChannelId": "semantic_dev", "locale": "vi", "documents": docs}]}).snapshot("semantic_dev")
    await KnowledgeIndex(store, model).ingest(snap, apply=True)
    active = await store.active(snap.scope)
    lexical = Bm25Index(snap.passages)
    mapping = {d["documentId"]: "pypassage_" + wire_hash([d["sourceId"], d["documentId"], 0])[:32] for d in docs}
    records = []
    for q in queries["cases"]:
        started = time.monotonic()
        vector = (await model.embed([q["query"]], "query"))[0]
        ranked = await store.query(vector, snap.scope, active.generation, 3, -1)
        elapsed = (time.monotonic() - started) * 1000
        assert all(r["payload"]["passage"] in snap.passages for r in ranked)
        records.append({"id": q["id"], "query": q["query"], "required": [mapping[d] for d in q["requiredDocumentIds"]],
                        "bm25": [p["passageId"] for p in lexical.retrieve(q["query"], 3)],
                        "vector": [{"id": r["payload"]["passage"]["passageId"], "score": r["score"]} for r in ranked],
                        "vectorMs": elapsed})

    def summarize(threshold=None):
        recalls, mrr, negatives = [], [], []
        for row in records:
            predicted = row["bm25"] if threshold is None else [r["id"] for r in row["vector"] if r["score"] >= threshold]
            if row["required"]:
                recalls.append(len(set(predicted) & set(row["required"])) / len(row["required"]))
                mrr.append(next((1 / (i + 1) for i, p in enumerate(predicted) if p in row["required"]), 0))
            else:
                negatives.append(int(not predicted))
        return {"positive": len(recalls), "negative": len(negatives), "recallAt3": sum(recalls) / len(recalls),
                "mrrAt3": sum(mrr) / len(mrr), "noAnswerAccuracy": sum(negatives) / len(negatives)}
    report = {"level": "real-Python-E5-Qdrant-retrieval-dev", "cases": len(records), "modelId": model.model_id,
              "policyGeneration": snap.generation, "indexGeneration": active.generation, "k": 3,
              "bm25": summarize(), "sweeps": [{"threshold": t, **summarize(t)} for t in [0, .8, .82, .84, .86, .88, .9, .92, .94, .96, .99]],
              "heldOutRead": False, "llmCalls": 0, "default": "bm25",
              "corpusHash": hashlib.sha256(source.read_bytes()).hexdigest(),
              "devHash": hashlib.sha256(query_source.read_bytes()).hexdigest(),
              "latencyScope": "One raw top3 request incl embedding; threshold replay shares timings; not load testing", "records": records}
    (OUTPUT / "semantic-dev.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    CASES.append({"case": "semantic-dev", "queries": len(records), "bm25": report["bm25"], "default": "bm25"})


async def exercise(url, container, locks):
    model = E5Local.load(CACHE)
    store = QdrantStore(url, NAMESPACE, locks)
    try:
        index = KnowledgeIndex(store, model)
        original = scoped()
        preview = await index.ingest(original)
        assert preview["mode"] == "dry-run"
        await index.ingest(original, apply=True)
        active = await store.active(original.scope)
        assert active.passage_count == 1
        found = await VectorIndex(store, model, original, active, threshold=.8).retrieve("đổi trả", 3)
        assert found == original.passages
        unchanged = await index.ingest(original, apply=True)
        assert unchanged["unchanged"] is True
        CASES.append({"case": "real-ingest-retrieve-unchanged", "generation": active.generation})
        async with writer_lock(store.writer_key(original.scope), locks):
            child_code = 'import asyncio,sys; from pathlib import Path; from medusa_ai.knowledge.lock import writer_lock\nasync def run():\n async with writer_lock(sys.argv[1],Path(sys.argv[2])): pass\nasyncio.run(run())'
            child = await asyncio.create_subprocess_exec("rtk", "proxy", sys.executable, "-c", child_code, store.writer_key(original.scope), str(locks), stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
            _, errors = await child.communicate()
            assert child.returncode != 0 and b"configuration" in errors
        CASES.append({"case": "cross-process-lock", "contended": True})
        updated = scoped("Đổi trả trong 30 ngày.", "v2")
        await index.ingest(updated, apply=True)
        current = await store.active(updated.scope)

        class WriteFault(httpx.AsyncBaseTransport):
            def __init__(self, mode):
                self.mode = mode

            async def handle_async_request(self, request):
                body = json.loads(request.content) if request.content else {}
                kinds = [p["payload"]["kind"] for p in body.get("points", [])]
                if self.mode == "stage" and kinds == ["passage"]:
                    return httpx.Response(503, json={})
                async with httpx.AsyncClient(trust_env=False, follow_redirects=False) as client:
                    response = await client.request(request.method, str(request.url), content=request.content, headers=request.headers)
                if self.mode == "activate" and kinds == ["manifest"]:
                    return httpx.Response(504, json={})
                return response

        latest = scoped("Đổi trả trong 60 ngày.", "v3")
        failed_writer = QdrantStore(url, NAMESPACE, locks, transport=WriteFault("stage"))
        try:
            try:
                await KnowledgeIndex(failed_writer, model).ingest(latest, apply=True)
                raise AssertionError("Failed stage activated")
            except AiError as error:
                assert error.code == "upstream"
            assert await store.active(updated.scope) == current
        finally:
            await failed_writer.aclose()
        ambiguous_writer = QdrantStore(url, NAMESPACE, locks, transport=WriteFault("activate"))
        try:
            await KnowledgeIndex(ambiguous_writer, model).ingest(latest, apply=True)
            assert (await store.active(latest.scope)).policy_generation == latest.generation
        finally:
            await ambiguous_writer.aclose()
        await index.ingest(updated, apply=True)
        CASES.append({"case": "real-write-faults", "failedStagePreservesActive": True, "ambiguousActivationReconciled": True})
        assert current.generation != active.generation
        assert await store.count(original.scope, active.generation) == 1
        assert (await VectorIndex(store, model, updated, current, threshold=.8).retrieve("đổi trả", 3)) == updated.passages
        CASES.append({"case": "update-freshness", "old": active.generation, "new": current.generation})
        inspect_owned(container)
        command(["docker", "restart", container])
        (OUTPUT / f"{NAMESPACE}-restart.json").write_text(json.dumps({"requestedUrl": url,
            "portsAfterRestart": inspect_owned(container)["NetworkSettings"]["Ports"]}, indent=2))
        await ready(url)
        assert await store.active(updated.scope) == current
        await index.ingest(scoped(None), apply=True)
        empty = await store.active(updated.scope)
        assert empty.passage_count == 0
        restarted = KnowledgeIndex(store, model)
        try:
            await restarted.ingest(scoped("Đổi trả trong 999 ngày.", "v1"), apply=True)
            raise AssertionError("Immutable version was reused")
        except AiError as error:
            assert error.code == "invalid_input"
        assert await store.active(updated.scope) == empty
        # Advance the retired timestamp only on these owned test points, avoiding a 5min sleep.
        await store._request("/points/payload?wait=true", {"filter": passage_filter(original.scope, active.generation), "payload": {"retiredAt": int(time.time() * 1000) - 300001}})
        gc = await store.gc(original.scope, apply=True)
        assert gc["deleted"] == 1 and await store.active(original.scope) == empty
        assert await store.count(original.scope, active.generation) == 0
        CASES.append({"case": "restart-delete-history-gc", "deleted": gc["deleted"], "activePreserved": True})
        await index.ingest(updated, apply=True)
        current = await store.active(updated.scope)

        class QueryFault(httpx.AsyncBaseTransport):
            async def handle_async_request(self, request):
                if request.url.path.endswith("/query"):
                    return httpx.Response(503, json={})
                async with httpx.AsyncClient(trust_env=False, follow_redirects=False) as client:
                    return await client.request(request.method, str(request.url), content=request.content, headers=request.headers)
        faulty = QdrantStore(url, NAMESPACE, locks, transport=QueryFault())
        try:
            fallback = await VectorIndex(faulty, model, updated, current, fallback=True).retrieve("đổi trả", 3)
            assert fallback == updated.passages
        finally:
            await faulty.aclose()
        CASES.append({"case": "query-503-fresh-fallback", "passages": len(fallback)})
        inspect_owned(container)
        command(["docker", "stop", container])
        try:
            await VectorIndex(store, model, updated, current, fallback=True).retrieve("đổi trả", 3)
            raise AssertionError("Outage returned stale evidence")
        except AiError as error:
            assert error.code in {"network", "upstream", "timeout"}
        inspect_owned(container)
        command(["docker", "start", container])
        await ready(url)
        CASES.append({"case": "total-outage", "staleReturned": False})
        await benchmark(store, model)
    finally:
        await store.aclose()
        await model.aclose()


def main():
    assert OUTPUT.is_absolute() and OUTPUT.is_relative_to(ROOT / "docs/evidence/logs")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    owned = Path(tempfile.mkdtemp(prefix="medusa-python-qdrant-", dir="/private/tmp"))
    storage, locks = owned / "storage", owned / "locks"
    storage.mkdir()
    container = None
    audit = {"namespace": NAMESPACE, "image": IMAGE, "label": LABEL, "cases": CASES, "cleaned": False}
    try:
        assert command(["docker", "ps", "-a", "--filter", f"name=^/{NAMESPACE}$", "--format", "{{.ID}}"] ) == ""
        with socket.socket() as port_probe:
            port_probe.bind(("127.0.0.1", 0))
            owned_port = port_probe.getsockname()[1]
        container = command(["docker", "run", "-d", "--name", NAMESPACE, "--label", f"{LABEL}={NAMESPACE}",
                             "-p", f"127.0.0.1:{owned_port}:6333", "-v", f"{storage}:/qdrant/storage", IMAGE]).splitlines()[-1]
        info = inspect_owned(container)
        audit["containerId"] = container
        port = info["NetworkSettings"]["Ports"]["6333/tcp"][0]
        assert port["HostIp"] == "127.0.0.1"
        url = "http://127.0.0.1:" + port["HostPort"]
        audit["url"] = url
        asyncio.run(ready(url))
        asyncio.run(exercise(url, container, locks))
        env = {**os.environ, "AI_PYTHON_RETRIEVAL_MODE": "vector", "AI_PYTHON_QDRANT_URL": url,
               "AI_PYTHON_QDRANT_COLLECTION": NAMESPACE, "AI_PYTHON_KNOWLEDGE_LOCK_ROOT": str(locks),
               "AI_PYTHON_E5_CACHE": str(CACHE), "XDG_CONFIG_HOME": "/private/tmp/medusa-ai-p04-cli"}
        service_output = OUTPUT / "vector-policy"
        service_output.mkdir(exist_ok=True)
        env["AI_PYTHON_TEST_EVIDENCE_DIR"] = str(service_output)
        result = subprocess.run(["rtk", "proxy", "corepack", "pnpm", "run", "ai:test:pipeline", "python-policy"],
                                cwd=ROOT / "apps/backend", env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=240)
        (OUTPUT / "vector-medusa.log").write_text(result.stdout)
        print(result.stdout[-5000:])
        assert result.returncode == 0, "VECTOR_MEDUSA_TEST_FAILED"
        audit["status"] = "passed"
    finally:
        if container:
            (OUTPUT / f"{NAMESPACE}-container.log").write_text(command(["docker", "logs", container]))
            inspect_owned(container)
            command(["docker", "rm", "-f", container])
            assert command(["docker", "ps", "-a", "--filter", f"name=^/{NAMESPACE}$", "--format", "{{.ID}}"] ) == ""
        shutil.rmtree(owned)
        audit["cleaned"] = True
        (OUTPUT / f"{NAMESPACE}-resources.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n")
        if audit.get("status") == "passed":
            (OUTPUT / "owned-qdrant-results.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(audit, ensure_ascii=False))


if __name__ == "__main__":
    main()
