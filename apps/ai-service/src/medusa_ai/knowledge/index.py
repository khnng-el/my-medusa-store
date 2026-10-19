import time
from pathlib import Path
from typing import Any, Protocol

from ..embeddings import validate_vectors
from ..errors import AiError
from ..policy_snapshot import PolicySnapshot
from .lock import writer_lock
from .manifest import Manifest, build_manifest, point_id


class EmbeddingPort(Protocol):
    model_id: str
    async def embed(self, texts: list[str], kind: Any) -> list[list[float]]: ...


class IndexStore(Protocol):
    lock_root: Path
    def writer_key(self, scope: dict[str, str]) -> str: ...
    async def ensure_owned(self) -> None: ...
    async def active(self, scope: dict[str, str]) -> Manifest | None: ...
    async def record_history(self, manifest: Manifest) -> None: ...
    async def upsert(self, points: list[dict[str, Any]]) -> None: ...
    async def count(self, scope: dict[str, str], generation: str) -> int: ...
    async def activate(self, manifest: Manifest) -> None: ...
    async def retire(self, scope: dict[str, str], generation: str) -> None: ...


class KnowledgeIndex:
    def __init__(self, store: IndexStore, embeddings: EmbeddingPort) -> None:
        self.store, self.embeddings = store, embeddings

    async def ingest(self, snapshot: PolicySnapshot, apply: bool = False) -> dict[str, Any]:
        manifest = build_manifest(snapshot, self.embeddings.model_id)
        result = {"mode": "apply" if apply else "dry-run", "generation": manifest.generation,
                  "policyGeneration": manifest.policy_generation, "passageCount": manifest.passage_count}
        if not apply:
            return result
        async with writer_lock(self.store.writer_key(snapshot.scope), self.store.lock_root):
            await self.store.ensure_owned()
            previous = await self.store.active(snapshot.scope)
            await self.store.record_history(manifest)
            if previous == manifest and await self.store.count(snapshot.scope, manifest.generation) == manifest.passage_count:
                return {**result, "unchanged": True}
            for start in range(0, len(snapshot.passages), 8):
                batch = snapshot.passages[start:start + 8]
                vectors = validate_vectors(await self.embeddings.embed([p["text"] for p in batch], "passage"), len(batch))
                await self.store.upsert([{"id": point_id([manifest.generation, p["passageId"]]),
                                         "vector": vector, "payload": {"kind": "passage", "scope": snapshot.scope,
                                         "generation": manifest.generation, "passage": p,
                                         "stagedAt": int(time.time() * 1000)}}
                                        for p, vector in zip(batch, vectors, strict=True)])
            if await self.store.count(snapshot.scope, manifest.generation) != manifest.passage_count:
                raise AiError("invalid_response")
            try:
                await self.store.activate(manifest)
            except AiError as error:
                if error.code not in {"network", "timeout", "upstream"} or await self.store.active(snapshot.scope) != manifest:
                    raise
            if await self.store.active(snapshot.scope) != manifest:
                raise AiError("invalid_response")
            if previous and previous.generation != manifest.generation:
                await self.store.retire(snapshot.scope, previous.generation)
            return {**result, "unchanged": False}
