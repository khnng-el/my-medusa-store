"""Explicit local index operations. Reads process env, never an env file."""

import argparse
import asyncio
import json
import os
from collections.abc import Mapping, Sequence
from pathlib import Path

from ..embeddings import MODEL_ID, E5Local
from ..errors import AiError
from ..policy_snapshot import PolicyRegistry
from .index import KnowledgeIndex
from .manifest import build_manifest
from .store import QdrantStore


def main(args: Sequence[str] | None = None, env: Mapping[str, str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Python owned knowledge index")
    parser.add_argument("operation", choices=["ingest", "gc"])
    parser.add_argument("--policy", required=True, type=Path)
    parser.add_argument("--channel", required=True)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--grace-ms", type=int, default=300000)
    parsed = parser.parse_args(args)
    settings = os.environ if env is None else env

    async def execute() -> dict[str, object]:
        snapshot = PolicyRegistry.from_file(parsed.policy).snapshot(parsed.channel)
        manifest = build_manifest(snapshot, MODEL_ID)
        if parsed.operation == "ingest" and not parsed.apply:
            return {"mode": "dry-run", "generation": manifest.generation,
                    "policyGeneration": snapshot.generation, "passageCount": manifest.passage_count}
        store = QdrantStore(settings.get("AI_PYTHON_QDRANT_URL", ""),
                            settings.get("AI_PYTHON_QDRANT_COLLECTION", ""),
                            Path(settings.get("AI_PYTHON_KNOWLEDGE_LOCK_ROOT", "")))
        model = None
        try:
            if parsed.operation == "gc":
                return await store.gc(snapshot.scope, parsed.apply, parsed.grace_ms)
            model = await asyncio.to_thread(E5Local.load, Path(settings.get("AI_PYTHON_E5_CACHE", "")))
            return await KnowledgeIndex(store, model).ingest(snapshot, parsed.apply)
        finally:
            if model:
                await model.aclose()
            await store.aclose()

    try:
        print(json.dumps(asyncio.run(execute()), ensure_ascii=False))
        return 0
    except AiError as error:
        print(json.dumps({"errorCode": error.code}))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
