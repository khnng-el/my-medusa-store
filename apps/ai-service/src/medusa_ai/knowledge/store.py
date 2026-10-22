import json
import re
import time
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

import httpx

from ..errors import AiError
from ..grounding import parse
from ..runtime import parse_json
from .lock import writer_lock
from .manifest import PROTOCOL, KnowledgeScope, Manifest, manifest_id, parse_manifest, point_id


def passage_filter(scope: dict[str, str], generation: str) -> dict[str, Any]:
    return {"must": [{"key": key, "match": {"value": value}} for key, value in [
        ("kind", "passage"), ("generation", generation),
        ("scope.salesChannelId", scope["salesChannelId"]), ("scope.locale", "vi")]]}


class QdrantStore:
    def __init__(self, url: str, collection: str, lock_root: Path,
                 *, transport: httpx.AsyncBaseTransport | None = None) -> None:
        try:
            parsed = urlsplit(url)
            if (parsed.scheme != "http" or parsed.hostname not in {"127.0.0.1", "localhost"}
                    or not parsed.port or not 1024 <= parsed.port <= 65535
                    or parsed.path not in {"", "/"} or parsed.username or parsed.password
                    or parsed.query or parsed.fragment
                    or not re.fullmatch(r"ai_py_knowledge_(test_\d{14}_[a-f0-9]{8}|demo_[a-z][a-z0-9_]{0,40})", collection)
                    or not lock_root.is_absolute()):
                raise ValueError()
            self.url = f"http://127.0.0.1:{parsed.port}"
        except Exception:
            raise AiError("configuration") from None
        self.collection, self.lock_root = collection, lock_root
        self._client = httpx.AsyncClient(timeout=5, trust_env=False, follow_redirects=False,
                                         transport=transport)
        self.owner_id = point_id([PROTOCOL, "owner"])

    async def aclose(self) -> None:
        await self._client.aclose()

    def writer_key(self, scope: dict[str, str]) -> str:
        parsed = parse(KnowledgeScope, scope, "configuration")
        return json.dumps([PROTOCOL, self.url, self.collection, parsed.sales_channel_id, "vi"], separators=(",", ":"))

    def owner_payload(self) -> dict[str, Any]:
        return {"kind": "owner", "protocol": PROTOCOL, "collection": self.collection, "dimension": 384}

    async def _request(self, path: str, body: Any = None, method: str = "POST",
                       missing: bool = False, root: bool = False) -> Any:
        url = self.url + "/" if root else f"{self.url}/collections/{self.collection}{path}"
        try:
            async with self._client.stream(method, url, **({"json": body} if body is not None else {})) as response:
                if missing and response.status_code == 404:
                    return None
                if not 200 <= response.status_code < 300:
                    raise AiError("upstream")
                data = bytearray()
                async for chunk in response.aiter_bytes():
                    data.extend(chunk)
                    if len(data) > 2000000:
                        raise AiError("invalid_response")
                result = parse_json(data.decode(), 2000000)
                if root:
                    return result
                if not isinstance(result, dict) or result.get("status") != "ok" or "result" not in result:
                    raise AiError("invalid_response")
                return result["result"]
        except AiError:
            raise
        except httpx.TimeoutException:
            raise AiError("timeout") from None
        except httpx.TransportError:
            raise AiError("network") from None
        except Exception:
            raise AiError("invalid_response") from None

    async def _rows(self, ids: list[str]) -> list[dict[str, Any]]:
        rows = await self._request("/points", {"ids": ids, "with_payload": True, "with_vector": False})
        if not isinstance(rows, list) or len(rows) > len(ids) or any(not isinstance(r, dict) or r.get("id") not in ids for r in rows):
            raise AiError("invalid_response")
        return rows

    async def _verify_info(self) -> None:
        info = await self._request("", method="GET")
        if not isinstance(info, dict) or info.get("config", {}).get("params", {}).get("vectors") != {"size": 384, "distance": "Cosine"}:
            # Newer optional Qdrant config fields are deliberately rejected.
            raise AiError("configuration")

    async def verify_owned(self) -> None:
        info = await self._request("", method="GET", root=True)
        if not isinstance(info, dict) or info.get("version") != "1.16.3":
            raise AiError("configuration")
        await self._verify_info()
        rows = await self._rows([self.owner_id])
        if len(rows) != 1 or rows[0].get("payload") != self.owner_payload():
            raise AiError("configuration")

    async def ensure_owned(self) -> None:
        async with writer_lock(self.writer_key({"salesChannelId": "collection_owner", "locale": "vi"}), self.lock_root):
            info = await self._request("", method="GET", root=True)
            if not isinstance(info, dict) or info.get("version") != "1.16.3":
                raise AiError("configuration")
            existing = await self._request("", method="GET", missing=True)
            if existing is None:
                await self._request("", {"vectors": {"size": 384, "distance": "Cosine"}}, "PUT")
                await self.upsert([{"id": self.owner_id, "vector": [1.0] + [0.0] * 383, "payload": self.owner_payload()}])
            await self.verify_owned()

    async def upsert(self, points: list[dict[str, Any]]) -> None:
        if not points:
            return
        if len(points) > 50:
            raise AiError("invalid_input")
        result = await self._request("/points?wait=true", {"points": points}, "PUT")
        if not isinstance(result, dict) or result.get("status") != "completed":
            raise AiError("upstream")

    async def active(self, scope: dict[str, str]) -> Manifest | None:
        parse(KnowledgeScope, scope, "configuration")
        rows = await self._rows([manifest_id(scope)])
        if not rows:
            return None
        payload = rows[0].get("payload", {})
        if len(rows) != 1 or payload.get("kind") != "manifest":
            raise AiError("invalid_response")
        manifest = parse_manifest(payload.get("manifest"))
        if manifest.scope.wire() != scope:
            raise AiError("invalid_response")
        return manifest

    async def record_history(self, manifest: Manifest) -> None:
        ids = [point_id([PROTOCOL, "history", manifest.scope.sales_channel_id, "vi", d.source_id, d.document_id, d.version]) for d in manifest.documents]
        if not ids:
            return
        rows = {r["id"]: r for r in await self._rows(ids)}
        points = []
        for ref, id_value in zip(manifest.documents, ids, strict=True):
            payload = {"kind": "history", "scope": manifest.scope.wire(), "document": ref.wire()}
            if id_value in rows and rows[id_value].get("payload") != payload:
                raise AiError("invalid_input")
            if id_value not in rows:
                points.append({"id": id_value, "vector": [1.0] + [0.0] * 383, "payload": payload})
        await self.upsert(points)
        verified = {r["id"]: r for r in await self._rows(ids)}
        if any(verified.get(p["id"], {}).get("payload") != p["payload"] for p in points):
            raise AiError("invalid_response")

    async def count_filter(self, filter_value: dict[str, Any]) -> int:
        result = await self._request("/points/count", {"filter": filter_value, "exact": True})
        if not isinstance(result, dict) or type(result.get("count")) is not int or result["count"] < 0:
            raise AiError("invalid_response")
        return int(result["count"])

    async def count(self, scope: dict[str, str], generation: str) -> int:
        return await self.count_filter(passage_filter(scope, generation))

    async def activate(self, manifest: Manifest) -> None:
        await self.upsert([{"id": manifest_id(manifest.scope.wire()), "vector": [1.0] + [0.0] * 383,
                            "payload": {"kind": "manifest", "manifest": manifest.wire()}}])

    async def retire(self, scope: dict[str, str], generation: str) -> None:
        active = await self.active(scope)
        if active is None or active.generation == generation:
            raise AiError("invalid_input")
        result = await self._request("/points/payload?wait=true", {"filter": passage_filter(scope, generation),
                                     "payload": {"retiredAt": int(time.time() * 1000)}})
        if not isinstance(result, dict) or result.get("status") != "completed":
            raise AiError("upstream")

    async def gc(self, scope: dict[str, str], apply: bool = False, grace_ms: int = 300000) -> dict[str, Any]:
        if type(grace_ms) is not int or not 300000 <= grace_ms <= 2592000000:
            raise AiError("invalid_input")
        async with writer_lock(self.writer_key(scope), self.lock_root):
            await self.verify_owned()
            active = await self.active(scope)
            if active is None:
                raise AiError("configuration")
            cutoff = int(time.time() * 1000) - grace_ms
            filter_value = {"must": [{"key": key, "match": {"value": value}} for key, value in [
                ("kind", "passage"), ("scope.salesChannelId", scope["salesChannelId"]), ("scope.locale", "vi")]],
                "must_not": [{"key": "generation", "match": {"value": active.generation}}]}
            filter_value["must"].append({"key": "retiredAt", "range": {"lte": cutoff}})
            eligible = await self.count_filter(filter_value)
            if apply and eligible:
                result = await self._request("/points/delete?wait=true", {"filter": filter_value})
                if not isinstance(result, dict) or result.get("status") != "completed":
                    raise AiError("upstream")
                if await self.count_filter(filter_value):
                    raise AiError("invalid_response")
            return {"mode": "apply" if apply else "dry-run", "eligible": eligible,
                    "deleted": eligible if apply else 0, "activeGeneration": active.generation,
                    "graceMs": grace_ms, "cutoff": cutoff}

    async def query(self, vector: list[float], scope: dict[str, str], generation: str,
                    limit: int, threshold: float) -> list[dict[str, Any]]:
        result = await self._request("/points/query", {"query": vector, "filter": passage_filter(scope, generation),
                                     "limit": limit, "score_threshold": threshold,
                                     "with_payload": True, "with_vector": False})
        if not isinstance(result, dict) or not isinstance(result.get("points"), list) or len(result["points"]) > limit:
            raise AiError("invalid_response")
        return list(result["points"])
