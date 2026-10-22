import math
from typing import Any

from ..contracts import KnowledgeRetrieve
from ..embeddings import validate_vectors
from ..errors import AiError
from ..grounding import parse
from ..policy_snapshot import PolicySnapshot
from ..retrieval import Bm25Index
from .index import EmbeddingPort
from .lock import writer_lock
from .manifest import Manifest, build_manifest, point_id
from .store import QdrantStore


class VectorIndex:
    def __init__(self, store: QdrantStore, embeddings: EmbeddingPort, snapshot: PolicySnapshot,
                 pinned: Manifest, *, fallback: bool = False, lock_held: bool = False,
                 threshold: float = 0.86) -> None:
        if pinned != build_manifest(snapshot, embeddings.model_id) or not math.isfinite(threshold) or not 0 <= threshold <= 1:
            raise AiError("configuration")
        self.store, self.embeddings, self.snapshot, self.pinned = store, embeddings, snapshot, pinned
        self.fallback, self.lock_held, self.threshold = fallback, lock_held, threshold
        self.lexical = Bm25Index(snapshot.passages)

    async def _fresh(self) -> None:
        if await self.store.active(self.snapshot.scope) != self.pinned:
            raise AiError("invalid_response")

    async def retrieve(self, query: str, limit: int) -> list[dict[str, Any]]:
        args = parse(KnowledgeRetrieve, {"query": query, "limit": limit}, "invalid_input")
        if self.lock_held:
            return await self._retrieve(args.query, args.limit)
        async with writer_lock(self.store.writer_key(self.snapshot.scope), self.store.lock_root):
            return await self._retrieve(args.query, args.limit)

    async def _retrieve(self, query: str, limit: int) -> list[dict[str, Any]]:
        await self.store.verify_owned()
        await self._fresh()
        try:
            vector = validate_vectors(await self.embeddings.embed([query], "query"), 1)[0]
            rows = await self.store.query(vector, self.snapshot.scope, self.pinned.generation, limit, self.threshold)
            selected = []
            seen = set()
            if len(rows) > limit:
                raise AiError("invalid_response")
            for row in rows:
                if not isinstance(row, dict):
                    raise AiError("invalid_response")
                payload = row.get("payload", {})
                passage = payload.get("passage") if isinstance(payload, dict) else None
                if (not isinstance(passage, dict) or passage not in self.snapshot.passages
                        or row.get("id") != point_id([self.pinned.generation, passage.get("passageId")])
                        or row["id"] in seen or payload.get("kind") != "passage"
                        or payload.get("scope") != self.snapshot.scope or payload.get("generation") != self.pinned.generation
                        or type(row.get("score")) not in {float, int} or not math.isfinite(row["score"])
                        or not self.threshold <= row["score"] <= 1.0001):
                    raise AiError("invalid_response")
                seen.add(row["id"])
                selected.append(dict(passage))
        except AiError as error:
            if not self.fallback or error.code not in {"network", "timeout", "upstream"}:
                raise
            # The second independent read must succeed; no stale-cache outage path.
            await self._fresh()
            return self.lexical.retrieve(query, limit)
        await self._fresh()
        return selected
