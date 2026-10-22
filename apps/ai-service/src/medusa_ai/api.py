import asyncio
import hmac
import inspect
import json
import os
import secrets
from collections.abc import Awaitable, Callable
from contextlib import AbstractAsyncContextManager
from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from .bridge_contracts import BridgeRequest, ReplayGuard
from .checkpoints.contracts import CheckpointError
from .checkpoints.execution import safe_error
from .checkpoints.wire import DeletionEnvelope
from .contracts import ChatRequest
from .errors import AiError, ErrorCode
from .graph import run_chat
from .grounding import parse
from .observability import Observability
from .runtime import BudgetConfig, BudgetController, RunContext, parse_json


def assert_configuration(header: str | None, configured: str) -> None:
    """Medusa names the configuration it expects in `x-ai-configuration`; a mismatch fails closed.

    A missing header is only accepted for B1 so existing B1 callers keep working; B2 always needs it.
    """
    if header is None:
        if configured != "B1":
            raise AiError("configuration")
        return
    if header not in {"B1", "B2"} or header != configured:
        raise AiError("configuration")

RuntimeFactory = Callable[[], RunContext]
MAX_BODY_BYTES = 131072


def failure(code: ErrorCode, status: int) -> JSONResponse:
    return JSONResponse({"errorCode": code}, status_code=status)


def create_app(
    service_token: str | None = None,
    runtime_factory: RuntimeFactory | None = None,
    bridge_runtime_factory: Callable[[BridgeRequest], RunContext | Awaitable[RunContext]] | None = None,
    readiness_check: Callable[[], Awaitable[dict[str, Any]]] | None = None,
    lifespan: Callable[[FastAPI], AbstractAsyncContextManager[None]] | None = None,
    observability: Observability | None = None,
    checkpoint_delete_factory: Callable[[DeletionEnvelope], Awaitable[None]] | None = None,
) -> FastAPI:
    # No implicit env-file loading, model fixture runtime, CORS or public chat endpoint.
    app = FastAPI(
        title="Medusa Python AI service",
        version="0.1.0",
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
        lifespan=lifespan,
    )
    configured = (
        service_token is not None
        and 32 <= len(service_token) <= 512
        and all(33 <= ord(c) <= 126 for c in service_token)
    )

    replay = ReplayGuard()

    async def close_runtime(runtime: RunContext | None) -> bool:
        try:
            if runtime and runtime.close_callback:
                async with asyncio.timeout(2):
                    await runtime.close_callback()
            return True
        except Exception:
            return False

    @app.get("/healthz")
    async def health() -> dict[str, str]:
        return {"status": "ok", "service": "medusa-ai-python"}

    @app.get("/readyz")
    async def ready() -> JSONResponse:
        if readiness_check is not None:
            try:
                details = await readiness_check()
                return JSONResponse(details, status_code=200 if details.get("status") == "ready" else 503)
            except Exception:
                return JSONResponse({"status": "not_ready"}, status_code=503)
        # Configuration readiness only; upstream/provider/DB readiness is a later gate.
        return JSONResponse(
            {
                "status": "ready"
                if configured and (runtime_factory or bridge_runtime_factory)
                else "not_ready"
            },
            status_code=200 if configured and (runtime_factory or bridge_runtime_factory) else 503,
        )

    @app.post("/internal/v1/chat")
    async def chat(request: Request) -> JSONResponse:
        return await handle(request, False)

    @app.post("/internal/v1/medusa-chat")
    async def medusa_chat(request: Request) -> JSONResponse:
        return await handle(request, True)

    @app.post("/internal/v1/checkpoint-delete")
    async def checkpoint_delete(request: Request) -> JSONResponse:
        if not configured:
            return failure("configuration", 503)
        if not hmac.compare_digest(request.headers.get("authorization", "").encode(), f"Bearer {service_token}".encode()):
            return failure("auth", 401)
        if checkpoint_delete_factory is None:
            return failure("configuration", 503)
        try:
            body = bytearray()
            async with asyncio.timeout(5):
                async for chunk in request.stream():
                    body.extend(chunk)
                    if len(body) > MAX_BODY_BYTES:
                        return failure("invalid_input", 413)
            envelope = parse(DeletionEnvelope, parse_json(body.decode(), maximum=MAX_BODY_BYTES), "invalid_input")
        except Exception:
            return failure("invalid_input", 422)
        try:
            async with asyncio.timeout(5):
                await checkpoint_delete_factory(envelope)
            return JSONResponse({"status": "deleted"})
        except CheckpointError as error:
            safe = safe_error(error)
            return failure(safe.code, 401 if safe.code == "auth" else 503)
        except AiError as error:
            return failure(error.code, 401 if error.code == "auth" else 503)
        except TimeoutError:
            return failure("timeout", 504)
        except Exception:
            return failure("configuration", 503)

    async def handle(request: Request, bridged: bool) -> JSONResponse:
        if observability and observability.config:
            request.state.ai_trace = observability.start(secrets.token_hex(16), bridged=False)
        try:
            response = await handle_inner(request, bridged)
            trace = getattr(request.state, "ai_trace", None)
            if trace:
                code = json.loads(bytes(response.body)).get("errorCode") if response.status_code >= 400 else None
                error = AiError(code) if code else None
                if error:
                    trace.record("request", "coordinator", "", status="error", code=error.code)
                trace.finish(error=error, usage=getattr(request.state, "ai_usage", None))
            return response
        except BaseException as error:
            trace = getattr(request.state, "ai_trace", None)
            if trace:
                trace.finish(error=error)
            raise

    async def handle_inner(request: Request, bridged: bool) -> JSONResponse:
        if not configured:
            return failure("configuration", 503)
        authorization = request.headers.get("authorization", "")
        if not hmac.compare_digest(
            authorization.encode("utf-8"), f"Bearer {service_token}".encode()
        ):
            return failure("auth", 401)
        if (bridged and bridge_runtime_factory is None) or (
            not bridged and runtime_factory is None
        ):
            return failure("configuration", 503)
        body = bytearray()
        try:
            async with asyncio.timeout(5):
                async for chunk in request.stream():
                    body.extend(chunk)
                    if len(body) > MAX_BODY_BYTES:
                        return failure("invalid_input", 413)
            raw = parse_json(body.decode("utf-8"), maximum=MAX_BODY_BYTES)
            envelope = parse(BridgeRequest, raw, "invalid_input") if bridged else None
            data = envelope.chat if envelope else parse(ChatRequest, raw, "invalid_input")
        except Exception:
            return failure("invalid_input", 422)
        if observability and observability.config:
            request.state.ai_trace = observability.start(data.trace_id, bridged=envelope is not None)
        runtime = None
        try:
            if envelope:
                envelope.authority.remaining_ms()
                replay.claim(envelope.authority)
            produced = (
                bridge_runtime_factory(envelope)
                if envelope and bridge_runtime_factory
                else runtime_factory()
                if runtime_factory
                else None
            )
            if inspect.isawaitable(produced):
                async with asyncio.timeout(envelope.authority.remaining_ms() / 1000 if envelope else 20):
                    runtime = await produced
            else:
                runtime = produced
            if not isinstance(runtime, RunContext):
                return failure("configuration", 503)
            runtime.observability_trace = getattr(request.state, "ai_trace", None)
            if envelope:
                assert_configuration(request.headers.get("x-ai-configuration"), runtime.configuration_id)
            if envelope and ((envelope.execution is None) != (runtime.execution is None)):
                raise AiError("configuration")
            if envelope and envelope.memory != runtime.memory:
                raise AiError("configuration")
            if envelope:
                config = runtime.budget.config.model_copy(
                    update={
                        "deadline_ms": min(
                            runtime.budget.config.deadline_ms, envelope.authority.remaining_ms()
                        )
                    }
                )
                if runtime.execution is None:
                    runtime.budget = BudgetController(BudgetConfig.model_validate(config))
        except TimeoutError:
            await close_runtime(runtime)
            return failure("timeout", 504)
        except AiError as error:
            await close_runtime(runtime)
            return failure(
                error.code,
                401 if error.code == "auth" else 429 if error.code == "budget_exceeded" else 503,
            )
        except Exception:
            await close_runtime(runtime)
            return failure("configuration", 503)
        try:
            result = await run_chat(data, runtime)
            request.state.ai_usage = runtime.budget.summary().wire()
            response = JSONResponse(await runtime.execution.response(result) if runtime.execution else result.wire())
        except AiError as error:
            status = (
                504 if error.code == "timeout" else 503 if error.code == "configuration" else 502
            )
            response = failure(error.code, status)
        finally:
            closed = await close_runtime(runtime)
        return response if closed else failure("upstream", 502)

    return app


# Loading the server cannot call providers, load env files, connect a DB or seed data.
app = create_app(service_token=os.environ.get("AI_SERVICE_TOKEN"))
