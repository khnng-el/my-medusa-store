import copy
import importlib
import json
from pathlib import Path

import pytest

from medusa_ai.errors import AiError
from medusa_ai.policy_snapshot import PolicyRegistry


def modules():
    return (importlib.import_module("medusa_ai.knowledge.index"),
            importlib.import_module("medusa_ai.knowledge.manifest"),
            importlib.import_module("medusa_ai.knowledge.lock"))


def snapshot(text="Đổi trả trong 14 ngày.", version="v1", demo=True):
    documents = [] if text is None else [{"sourceId": "policy", "documentId": "returns",
                                         "version": version, "text": text, "demo": demo}]
    return PolicyRegistry({"version": "policy-snapshot-v1", "scopes": [{
        "salesChannelId": "channel", "locale": "vi", "documents": documents,
    }]}).snapshot("channel")


class Embeddings:
    model_id = "test_model_v1"

    async def embed(self, texts, kind):
        return [[1.0] + [0.0] * 383 for _ in texts]


class MemoryStore:
    """Persists across index object reconstruction; models interrupted writes."""
    def __init__(self, root):
        self.lock_root = root
        self.current = None
        self.history = {}
        self.points = {}
        self.retired = []
        self.events = []
        self.fault = None

    def writer_key(self, scope):
        return json.dumps(["test", scope], separators=(",", ":"))

    async def ensure_owned(self):
        self.events.append("ensure")

    async def active(self, scope):
        return copy.deepcopy(self.current)

    async def record_history(self, manifest):
        for ref in manifest.documents:
            key = (ref.source_id, ref.document_id, ref.version)
            digest = (ref.content_hash, ref.demo)
            if key in self.history and self.history[key] != digest:
                raise AiError("invalid_input")
        for ref in manifest.documents:
            self.history[(ref.source_id, ref.document_id, ref.version)] = (ref.content_hash, ref.demo)

    async def upsert(self, points):
        if self.fault == "stage":
            raise AiError("upstream")
        self.points.update({p["id"]: copy.deepcopy(p) for p in points})

    async def count(self, scope, generation):
        return sum(p["payload"]["generation"] == generation for p in self.points.values())

    async def activate(self, manifest):
        self.current = copy.deepcopy(manifest)
        if self.fault == "ambiguous":
            raise AiError("timeout")

    async def retire(self, scope, generation):
        assert generation != self.current.generation
        self.retired.append(generation)


async def test_dry_run_is_pure_and_apply_verifies_before_activation(tmp_path):
    index_module, manifest_module, _ = modules()
    store = MemoryStore(tmp_path)
    index = index_module.KnowledgeIndex(store, Embeddings())
    preview = await index.ingest(snapshot())
    assert preview["mode"] == "dry-run" and not store.events and not store.points
    applied = await index.ingest(snapshot(), apply=True)
    assert applied["mode"] == "apply"
    assert store.current.passage_count == 1
    assert await store.count(snapshot().scope, store.current.generation) == 1
    expected = manifest_module.build_manifest(snapshot(), "test_model_v1")
    assert store.current == expected


async def test_staging_failure_preserves_active_manifest(tmp_path):
    index_module, _, _ = modules()
    store = MemoryStore(tmp_path)
    index = index_module.KnowledgeIndex(store, Embeddings())
    await index.ingest(snapshot(), apply=True)
    original = store.current
    store.fault = "stage"
    with pytest.raises(AiError, match="upstream"):
        await index.ingest(snapshot("Đổi trả trong 30 ngày.", "v2"), apply=True)
    assert store.current == original and not store.retired


async def test_ambiguous_activation_is_reconciled_and_old_retired(tmp_path):
    index_module, _, _ = modules()
    store = MemoryStore(tmp_path)
    index = index_module.KnowledgeIndex(store, Embeddings())
    await index.ingest(snapshot(), apply=True)
    original = store.current
    store.fault = "ambiguous"
    await index.ingest(snapshot("Đổi trả trong 30 ngày.", "v2"), apply=True)
    assert store.current.generation != original.generation
    assert store.retired == [original.generation]


@pytest.mark.parametrize("change", ["text", "demo"])
async def test_version_history_survives_delete_and_new_index(tmp_path, change):
    index_module, _, _ = modules()
    store = MemoryStore(tmp_path)
    await index_module.KnowledgeIndex(store, Embeddings()).ingest(snapshot(), apply=True)
    await index_module.KnowledgeIndex(store, Embeddings()).ingest(snapshot(None), apply=True)
    assert store.current.passage_count == 0
    changed = snapshot("Đổi trả trong 30 ngày." if change == "text" else "Đổi trả trong 14 ngày.", demo=change != "demo")
    with pytest.raises(AiError, match="invalid_input"):
        await index_module.KnowledgeIndex(store, Embeddings()).ingest(changed, apply=True)
    assert store.current.passage_count == 0


def test_manifest_detects_passage_corruption():
    _, m, _ = modules()
    manifest = m.build_manifest(snapshot(), "test_model_v1")
    corrupt = manifest.wire()
    corrupt["passages"][0]["text"] = "Hư cấu chính sách"
    with pytest.raises(AiError, match="invalid_response"):
        m.parse_manifest(corrupt)


async def test_cross_process_lock_contention_and_cleanup(tmp_path):
    _, _, lock = modules()
    key = '["python-knowledge-v1","127.0.0.1","channel"]'
    async with lock.writer_lock(key, tmp_path):
        with pytest.raises(AiError, match="configuration"):
            async with lock.writer_lock(key, tmp_path):
                pytest.fail("Contended lock was acquired")
        assert len(list(tmp_path.iterdir())) == 1
    assert not list(tmp_path.iterdir())
    async with lock.writer_lock(key, tmp_path):
        pass


async def test_lock_rejects_relative_or_symlink_root(tmp_path):
    _, _, lock = modules()
    (tmp_path / "link").symlink_to(tmp_path, target_is_directory=True)
    for root in [Path("relative"), tmp_path / "link"]:
        with pytest.raises(AiError, match="configuration"):
            async with lock.writer_lock("key", root):
                pytest.fail("Unsafe root was accepted")
