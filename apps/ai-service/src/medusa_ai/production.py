"""Explicit production factory; env is process-injected, never loaded from a file."""

import asyncio
import hashlib
import math
import os
import re
from collections.abc import AsyncIterator, Mapping
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal, cast

import httpx
from fastapi import FastAPI

from .api import create_app
from .bridge_contracts import BridgeRequest
from .checkpoints.authority import canonical
from .checkpoints.config import CheckpointConfig
from .checkpoints.contracts import CheckpointError
from .checkpoints.execution import NativeExecution
from .checkpoints.postgres import PostgresCheckpointStore
from .checkpoints.wire import DeletionEnvelope, ExecutionIssuer
from .contracts import SalesContext
from .embeddings import MODEL_ID, E5Local
from .errors import AiError
from .gateway import GATEWAY_MODELS, GatewayLedger, GatewayProvider, gateway_endpoint
from .knowledge.manifest import build_manifest
from .knowledge.retrieval import VectorIndex
from .knowledge.store import QdrantStore
from .medusa_tools import MedusaTools, fixed_base_url
from .memory import memory_mode
from .observability import Observability, TelemetryConfig
from .policy_snapshot import PolicyRegistry, PolicySnapshot
from .provider import MODELS, DeepSeekProvider
from .retrieval import Bm25Index
from .runtime import RunContext


class BridgeKnowledge:
    def __init__(self, snapshot: PolicySnapshot, tools: MedusaTools, sales: SalesContext,
                 vector: VectorIndex | None = None) -> None:
        if snapshot.scope != {"salesChannelId": sales.sales_channel_id, "locale": "vi"}:
            raise AiError("configuration")
        self._snapshot, self._tools, self._sales = snapshot, tools, sales.model_copy(deep=True)
        self._index = Bm25Index(snapshot.passages)
        self._vector = vector

    @property
    def scope(self) -> dict[str, str]:
        return dict(self._snapshot.scope)

    async def retrieve(self, query: str, limit: int) -> list[dict[str, Any]]:
        selected = await self._vector.retrieve(query, limit) if self._vector else self._index.retrieve(query, limit)
        authoritative = await self._tools.attest(
            self._snapshot.generation, [p["passageId"] for p in selected], self._sales,
        )
        if authoritative != selected:
            raise AiError("invalid_response")
        return selected


@dataclass(frozen=True)
class ProductionConfig:
    service_token: str = field(repr=False)
    tool_token: str = field(repr=False)
    api_key: str = field(repr=False)
    medusa_url: str
    policy_path: Path
    model: str
    retrieval_mode: str
    qdrant_url: str
    collection: str
    cache: Path
    lock_root: Path
    threshold: float
    memory_mode: str
    configuration: Literal["B1", "B2"] = "B1"
    # "deepseek" (direct) or "openai-compatible" (gateway with a shared, capped call ledger).
    provider: Literal["deepseek", "openai-compatible"] = "deepseek"
    gateway_url: str = ""
    ledger: Path = Path()
    cap: int = 0
    tool_selection: Literal["model", "server"] = "model"

    @classmethod
    def load(cls, env: Mapping[str, str]) -> "ProductionConfig":
        service = env.get("AI_SERVICE_TOKEN", "")
        tool = env.get("AI_MEDUSA_TOOL_TOKEN", "")
        kind = env.get("AI_PROVIDER", "deepseek")
        gateway = kind == "openai-compatible"
        key = env.get("AI_GATEWAY_API_KEY" if gateway else "DEEPSEEK_API_KEY", "")
        model = env.get("AI_MODEL", "" if gateway else "deepseek-flash")
        ledger = Path(env.get("AI_GATEWAY_LEDGER", ""))
        cap = env.get("AI_GATEWAY_MAX_MODEL_CALLS", "")
        gateway_url = env.get("AI_GATEWAY_BASE_URL", "")
        if gateway:
            gateway_endpoint(gateway_url)
            if (model not in GATEWAY_MODELS or not re.fullmatch(r"[1-9]\d{0,6}", cap) or not ledger.is_absolute()
                    or any(part.startswith(".env") for part in ledger.parts)):
                raise AiError("configuration")
        path = Path(env.get("AI_POLICY_DOCUMENTS", ""))
        mode = env.get("AI_PYTHON_RETRIEVAL_MODE", "bm25")
        cache = Path(env.get("AI_PYTHON_E5_CACHE", ""))
        lock_root = Path(env.get("AI_PYTHON_KNOWLEDGE_LOCK_ROOT", ""))
        try:
            threshold = float(env.get("AI_PYTHON_VECTOR_THRESHOLD", "0.86"))
        except ValueError:
            raise AiError("configuration") from None
        if (kind not in {"deepseek", "openai-compatible"}
                or mode not in {"bm25", "vector", "vector-fallback"}
                or not math.isfinite(threshold) or not 0 <= threshold <= 1
                or (mode != "bm25" and (not cache.is_absolute() or not lock_root.is_absolute()
                    or not env.get("AI_PYTHON_QDRANT_COLLECTION") or not env.get("AI_PYTHON_QDRANT_URL")))
                or (not gateway and model not in MODELS)
                or service == tool or not path.is_absolute()
                or any(part.startswith(".env") for part in path.parts)
                or not 1 <= len(key) <= 512 or not all(33 <= ord(c) <= 126 for c in key)
                or any(not 32 <= len(t) <= 512 or not all(33 <= ord(c) <= 126 for c in t) for t in [service, tool])):
            raise AiError("configuration")
        configuration = env.get("AI_PYTHON_CONFIGURATION", "B1")
        selection = env.get("AI_PYTHON_TOOL_SELECTION", "model")
        if configuration not in {"B1", "B2"} or selection not in {"model", "server"}:
            raise AiError("configuration")
        return cls(service, tool, key, fixed_base_url(env.get("AI_MEDUSA_TOOL_URL", "")), path,
                   model, mode,
                   env.get("AI_PYTHON_QDRANT_URL", ""), env.get("AI_PYTHON_QDRANT_COLLECTION", ""), cache, lock_root, threshold, memory_mode(env),
                   cast(Literal["B1", "B2"], configuration), cast(Literal["deepseek", "openai-compatible"], kind),
                   gateway_url, ledger, int(cap) if gateway else 0, cast(Literal["model", "server"], selection))


def create_production_app(
    env: Mapping[str, str] | None = None,
    *, transport: httpx.AsyncBaseTransport | None = None,
) -> FastAPI:
    """Uvicorn --factory entry point. Transport injection is an offline test boundary."""
    try:
        injected = os.environ if env is None else env
        config = ProductionConfig.load(injected)
        checkpoint = CheckpointConfig.load(injected, config.service_token, config.tool_token)
    except AiError:
        return create_app()
    observability = Observability(TelemetryConfig.load(injected))
    registry: PolicyRegistry | None = None
    embeddings: E5Local | None = None
    store: QdrantStore | None = None
    issuer = ExecutionIssuer(checkpoint.key) if checkpoint else None
    checkpoints = PostgresCheckpointStore(checkpoint.database, issuer.authority) if checkpoint and issuer else None

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        nonlocal embeddings, store
        try:
            if config.retrieval_mode != "bm25":
                store = QdrantStore(config.qdrant_url, config.collection, config.lock_root, transport=transport)
                embeddings = await asyncio.to_thread(E5Local.load, config.cache)
        except Exception:
            if store:
                await store.aclose()
            store = None
        try:
            yield
        finally:
            await observability.aclose()
            if embeddings:
                await embeddings.aclose()
            if store:
                await store.aclose()

    def policies() -> PolicyRegistry:
        nonlocal registry
        if registry is None:
            registry = PolicyRegistry.from_file(config.policy_path)
        else:
            registry.refresh()
        return registry

    async def runtime(request: BridgeRequest) -> RunContext:
        if (config.memory_mode == "medusa") != (request.memory is not None):
            raise AiError("configuration")
        if request.memory:
            request.memory.assert_current()
        snapshot = policies().snapshot(request.chat.sales.sales_channel_id)
        if checkpoint and issuer:
            execution = request.execution
            if execution is None:
                raise AiError("auth")
            try:
                issuer.verify_execution(execution)
            except CheckpointError:
                raise AiError("auth") from None
            chat = request.chat.wire()
            chat.pop("traceId")
            identity: dict[str, object] = {"chat": chat, "policyGeneration": snapshot.generation,
                        "vectorAuthority": request.vector_authority.wire() if request.vector_authority else None}
            if request.memory:
                identity["memory"] = request.memory.wire()
            input_digest = hashlib.sha256(canonical(identity)).hexdigest()
            if (execution.lease_id != request.authority.lease_id or execution.trace_id != request.chat.trace_id
                    or execution.proof.issued_at != request.authority.issued_at or execution.proof.expires_at != request.authority.expires_at
                    or execution.proof.binding.runtime_version != checkpoint.runtime_version
                    or execution.proof.binding.sales_digest != hashlib.sha256(canonical(request.chat.sales.wire())).hexdigest()
                    or execution.policy_generation != snapshot.generation or execution.intent.input_digest != input_digest):
                raise AiError("auth")
        elif request.execution is not None:
            raise AiError("configuration")
        vector = None
        if config.retrieval_mode == "bm25":
            if request.vector_authority is not None:
                raise AiError("configuration")
        else:
            pin = request.vector_authority
            if not pin or not store or not embeddings or pin.mode != config.retrieval_mode or pin.model_id != MODEL_ID or pin.policy_generation != snapshot.generation:
                raise AiError("configuration")
            await store.verify_owned()
            active = await store.active(snapshot.scope)
            if active is None or active.generation != pin.index_generation:
                raise AiError("invalid_response")
            vector = VectorIndex(store, embeddings, snapshot, active,
                                 fallback=config.retrieval_mode == "vector-fallback", lock_held=True, threshold=config.threshold)
        provider = (GatewayProvider(config.api_key, config.gateway_url, config.model, GatewayLedger(config.ledger, config.cap),
                                    transport=transport)
                    if config.provider == "openai-compatible" else DeepSeekProvider(config.api_key, config.model, transport=transport))
        tools = MedusaTools(config.medusa_url, config.tool_token, request, transport=transport)
        native: NativeExecution | None = None

        async def close() -> None:
            try:
                if native:
                    await native.aclose()
            finally:
                try:
                    await tools.aclose()
                finally:
                    await provider.aclose()

        try:
            if request.memory:
                await tools.authorize_memory()
            if checkpoints and issuer and request.execution:
                await checkpoints.assert_ready()
                execution = request.execution
                native = await NativeExecution.create(checkpoints, issuer, execution,
                            lambda: tools.authorize_execution(execution), configuration=config.configuration)
            runtime = RunContext(provider, tools, tools, BridgeKnowledge(snapshot, tools, request.chat.sales, vector),
                              close_callback=close, execution=native,
                              memory=request.memory.model_copy(deep=True) if request.memory else None,
                              authorize_callback=tools.authorize_memory if request.memory and not native else None,
                              configuration_id=config.configuration, tool_selection=config.tool_selection)
            if native:
                runtime.budget = native.budget
            return runtime
        except BaseException:
            await close()
            raise

    async def delete(envelope: DeletionEnvelope) -> None:
        if not issuer or not checkpoints or not checkpoint:
            raise AiError("configuration")
        proof = issuer.verify_deletion(envelope)
        if proof.binding.runtime_version != checkpoint.runtime_version:
            raise AiError("auth")
        await checkpoints.delete_session(proof)

    async def ready() -> dict[str, Any]:
        checks = {"configuration": True, "policySnapshot": False, "medusaHealth": False}
        if config.retrieval_mode != "bm25":
            checks["vectorRuntime"] = False
        if checkpoints:
            checks["checkpointStorage"] = False
        try:
            loaded = policies()
            checks["policySnapshot"] = True
            if checkpoints:
                await checkpoints.assert_ready()
                checks["checkpointStorage"] = True
            if config.retrieval_mode != "bm25":
                if not store or not embeddings:
                    raise AiError("configuration")
                await store.verify_owned()
                for scoped in loaded.scopes():
                    if await store.active(scoped.scope) != build_manifest(scoped, MODEL_ID):
                        raise AiError("configuration")
                checks["vectorRuntime"] = True
            async with httpx.AsyncClient(trust_env=False, follow_redirects=False, timeout=2,
                                         transport=transport) as client:
                async with client.stream("GET", f"{config.medusa_url}/internal/ai/v1/ready") as response:
                    checks["medusaHealth"] = response.status_code == 200
        except Exception:
            pass
        return {"status": "ready" if all(checks.values()) else "not_ready", "checks": checks,
                "providerValidation": "not_probed"}

    return create_app(config.service_token, bridge_runtime_factory=runtime, readiness_check=ready, lifespan=lifespan,
                      observability=observability,
        checkpoint_delete_factory=delete if checkpoints else None)
