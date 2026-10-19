import copy
import importlib

import pytest
from test_knowledge_index import Embeddings, snapshot

from medusa_ai.errors import AiError
from medusa_ai.knowledge.manifest import build_manifest, point_id


def adapter():
    return importlib.import_module("medusa_ai.knowledge.retrieval").VectorIndex


class Store:
    def __init__(self):
        self.manifest = build_manifest(snapshot(), "test_model_v1")
        p = snapshot().passages[0]
        self.rows = [{"id": point_id([self.manifest.generation, p["passageId"]]), "score": 0.9,
                      "payload": {"kind": "passage", "scope": snapshot().scope,
                                  "generation": self.manifest.generation, "passage": p}}]
        self.error = None
        self.changed = False
        self.calls = 0

    async def active(self, scope):
        self.calls += 1
        if self.changed and self.calls > 1:
            return build_manifest(snapshot("Đổi trả trong 30 ngày.", "v2"), "test_model_v1")
        return copy.deepcopy(self.manifest)

    async def verify_owned(self):
        pass

    async def query(self, *args):
        if self.error:
            raise AiError(self.error)
        return copy.deepcopy(self.rows)


async def test_vector_retrieval_validates_pin_and_authoritative_text():
    store = Store()
    index = adapter()(store, Embeddings(), snapshot(), store.manifest, lock_held=True)
    assert await index.retrieve("đổi trả", 1) == snapshot().passages
    assert store.calls == 2


@pytest.mark.parametrize("fault", ["text", "version", "id", "scope", "generation", "score", "duplicate", "nonobject"])
async def test_vector_cannot_return_corrupt_or_unscoped_points(fault):
    store = Store()
    row = store.rows[0]
    if fault in {"text", "version"}:
        row["payload"]["passage"][fault] = "forged"
    elif fault in {"scope", "generation"}:
        row["payload"][fault] = "forged"
    elif fault == "score":
        row["score"] = float("nan")
    elif fault == "duplicate":
        store.rows *= 2
    elif fault == "nonobject":
        store.rows = ["invalid"]
    else:
        row["id"] = "forged"
    with pytest.raises(AiError, match="invalid_response"):
        await adapter()(store, Embeddings(), snapshot(), store.manifest, lock_held=True).retrieve("đổi trả", 1)


@pytest.mark.parametrize("code", ["network", "timeout", "upstream"])
async def test_fallback_requires_fresh_pin_before_and_after(code):
    store = Store()
    store.error = code
    index = adapter()(store, Embeddings(), snapshot(), store.manifest, fallback=True, lock_held=True)
    assert await index.retrieve("đổi trả", 1) == snapshot().passages
    store.calls = 0
    store.changed = True
    with pytest.raises(AiError, match="invalid_response"):
        await index.retrieve("đổi trả", 1)


async def test_total_outage_and_corruption_cannot_fallback():
    store = Store()
    store.error = "invalid_response"
    index = adapter()(store, Embeddings(), snapshot(), store.manifest, fallback=True, lock_held=True)
    with pytest.raises(AiError, match="invalid_response"):
        await index.retrieve("đổi trả", 1)

    async def down(scope):
        raise AiError("network")
    store.active = down
    with pytest.raises(AiError, match="network"):
        await index.retrieve("đổi trả", 1)


async def test_model_or_snapshot_mismatch_fail_closed():
    store = Store()
    with pytest.raises(AiError, match="configuration"):
        adapter()(store, Embeddings(), snapshot("Đổi trả trong 30 ngày.", "v2"), store.manifest, lock_held=True)
