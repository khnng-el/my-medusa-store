"""Explicit metadata-only OTLP boundary. No automatic instrumentation or env-file loading."""

import asyncio
import hashlib
import json
import math
import secrets
import time
from collections import Counter, deque
from collections.abc import Iterator, Mapping
from contextlib import contextmanager
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import urlsplit

import httpx

from .errors import AiError
from .prompts import PROMPT_VERSIONS

PROMPT_LABELS: dict[str, str] = {str(k): v for k, v in PROMPT_VERSIONS.items()}
RUNTIME_VERSION = "python-multi-agent-v1-pl09"
ROLES = {"coordinator", "product", "support", "advisor"}
STAGES = {"model", "tool", "validation", "handoff", "runtime", "request", "exporter"}
CODES = {
    "invalid_input",
    "currency_mismatch",
    "budget_exceeded",
    "timeout",
    "auth",
    "rate_limit",
    "network",
    "upstream",
    "invalid_response",
    "truncated",
    "invalid_tool",
    "invalid_output",
    "configuration",
}
ENUMS = {
    "configurationId": {"B1", "B2"},
    "status": {"ok", "error", "sent", "received"},
    "model": {"deepseek-flash", "deepseek-pro", "scripted-offline"},
    "code": CODES,
    "tool": {
        "catalog_search",
        "catalog_get",
        "commerce_quote",
        "knowledge_retrieve",
        "knowledge_attest",
    },
    "branch": {"clarify", "product", "policy", "combined"},
    "sender": ROLES,
    "handoffStatus": {"sent", "received"},
    "adviceStatus": {"selected", "no-match"},
    "supportStatus": {"supported", "insufficient", "partial", "no-source"},
}
NUMBERS = {
    "durationMs",
    "attempt",
    "modelCalls",
    "toolCalls",
    "retries",
    "inputTokens",
    "outputTokens",
    "factCount",
    "quoteCount",
    "passageCount",
    "selectionCount",
    "claimCount",
}


def trace_id(correlation: str) -> str:
    return hashlib.sha256(("ai-trace-v1:" + correlation).encode()).hexdigest()[:32]


def boundary_id(correlation: str, stage: str) -> str:
    return hashlib.sha256(("ai-span-v1:" + correlation + ":" + stage).encode()).hexdigest()[:16]


def safe_error_code(error: BaseException) -> str:
    code = error.code if isinstance(error, AiError) else None
    return code if isinstance(code, str) and code in CODES else "configuration"


def error_group(stage: str, code: str) -> str:
    if stage == "exporter":
        return "exporter"
    if code == "auth":
        return "auth"
    if stage == "model":
        return "model"
    if stage == "tool":
        return "tool"
    if code == "invalid_input":
        return "input"
    if code in {"currency_mismatch", "invalid_response", "invalid_output", "invalid_tool"}:
        return "data"
    return "runtime"


def safe_metadata(stage: str, role: str, version: str, data: dict[str, Any]) -> dict[str, Any]:
    safe: dict[str, Any] = {
        "stage": stage,
        "role": role,
        "configurationId": "B1",
        "runtimeVersion": RUNTIME_VERSION,
        "costState": "unknown",
    }
    if version in PROMPT_VERSIONS.values():
        safe["promptVersion"] = version
    for key, allowed in ENUMS.items():
        value = data.get(key)
        if isinstance(value, str) and value in allowed:
            safe[key] = value
    for key in NUMBERS:
        value = data.get(key)
        if isinstance(value, (float, int)) and not isinstance(value, bool) and 0 <= value <= 1_000_000_000 and math.isfinite(value):
            safe[key] = value
    if "code" in safe:
        safe["errorGroup"] = error_group(stage, safe["code"])
    if stage == "model":
        safe["usageState"] = (
            "known" if "inputTokens" in safe and "outputTokens" in safe else "unknown"
        )
    return safe


def attributes(data: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        {
            "key": "langfuse.observation.metadata." + k,
            "value": {
                "boolValue"
                if type(v) is bool
                else "doubleValue"
                if type(v) in {int, float}
                else "stringValue": v
            },
        }
        for k, v in data.items()
    ]


@dataclass(frozen=True)
class TelemetryConfig:
    url: str
    public_key: str = field(repr=False)
    secret_key: str = field(repr=False)
    timeout: float = 1
    queue_size: int = 32

    def __post_init__(self) -> None:
        parsed = urlsplit(self.url)
        if (
            parsed.scheme != "http"
            or parsed.hostname != "127.0.0.1"
            or parsed.username
            or parsed.password
            or parsed.query
            or parsed.fragment
            or parsed.path not in {"", "/"}
            or not parsed.port
            or not 0 < self.timeout <= 1
            or not 1 <= self.queue_size <= 32
            or any(
                not v or len(v) > 512 or any(ord(c) < 33 or ord(c) > 126 for c in v)
                for v in [self.public_key, self.secret_key]
            )
        ):
            raise ValueError("Invalid metadata telemetry configuration")

    @classmethod
    def load(cls, env: Mapping[str, str]) -> "TelemetryConfig | None":
        if env.get("AI_TELEMETRY_MODE", "off") != "metadata":
            return None
        try:
            return cls(
                env.get("AI_LANGFUSE_URL", ""),
                env.get("AI_LANGFUSE_PUBLIC_KEY", ""),
                env.get("AI_LANGFUSE_SECRET_KEY", ""),
            )
        except (ValueError, TypeError):
            return None


class Metrics:
    def __init__(self) -> None:
        self.samples: deque[tuple[float, float, bool]] = deque(maxlen=256)

    def add(self, duration: float, failed: bool, *, now: float | None = None) -> None:
        self.samples.append((time.time() if now is None else now, duration, failed))

    def snapshot(self, *, now: float | None = None) -> dict[str, Any]:
        end = time.time() if now is None else now
        while self.samples and self.samples[0][0] < end - 300:
            self.samples.popleft()
        values = sorted(s[1] for s in self.samples)
        n = len(values)
        return {
            "sampleCount": n,
            "windowSeconds": 300,
            "windowStart": end - 300,
            "windowEnd": end,
            "maxSamples": 256,
            "p50Ms": values[math.ceil(n * 0.5) - 1] if n else None,
            "p95Ms": values[math.ceil(n * 0.95) - 1] if n else None,
            "errorRate": sum(s[2] for s in self.samples) / n if n else None,
            "costState": "unknown",
        }


class MetadataTrace:
    def __init__(self, owner: "Observability", correlation: str, *, bridged: bool = True) -> None:
        self.owner = owner
        self.trace_id = trace_id(correlation)
        self.root_id = secrets.token_hex(8)
        self.parent_id = boundary_id(correlation, "dispatch") if bridged else None
        self.current = self.root_id
        self.started = time.time_ns()
        self.monotonic = time.monotonic()
        self.spans: list[dict[str, Any]] = []
        self.finished = False
        self.configuration_id = "B1"

    def append(
        self,
        name: str,
        identifier: str,
        parent: str | None,
        start: int,
        end: int,
        metadata: dict[str, Any],
    ) -> None:
        if len(self.spans) >= 95:
            self.owner.counters["span_dropped"] += 1
            return
        self.spans.append(
            {
                "traceId": self.trace_id,
                "spanId": identifier,
                **({"parentSpanId": parent} if parent else {}),
                "name": name,
                "kind": 1,
                "startTimeUnixNano": str(start),
                "endTimeUnixNano": str(max(start, end)),
                "attributes": [
                    *attributes(metadata),
                    {"key": "langfuse.observation.type", "value": {"stringValue": "span"}},
                ],
                "status": {"code": 2 if metadata.get("status") == "error" else 1},
            }
        )

    @contextmanager
    def stage(self, role: str) -> Iterator[None]:
        if role not in ROLES | {"finalize"}:
            yield
            return
        identifier, parent, start = secrets.token_hex(8), self.current, time.time_ns()
        self.current = identifier
        metadata = safe_metadata(
            "validation" if role == "finalize" else "runtime",
            "coordinator" if role == "finalize" else role,
            PROMPT_LABELS.get(role, ""),
            {"status": "ok", "configurationId": self.configuration_id},
        )
        try:
            yield
        except BaseException as error:
            code = safe_error_code(error)
            metadata.update(status="error", code=code, errorGroup=error_group("runtime", code))
            raise
        finally:
            self.current = parent
            self.append(
                "validation.finalize" if role == "finalize" else "agent." + role,
                identifier,
                parent,
                start,
                time.time_ns(),
                metadata,
            )

    def record(self, stage: str, role: str, version: str, **data: Any) -> None:
        if stage not in STAGES or role not in ROLES or self.finished:
            return
        metadata = safe_metadata(stage, role, version, data)
        end = time.time_ns()
        start = max(self.started, end - int(metadata.get("durationMs", 0) * 1_000_000))
        self.append(stage, secrets.token_hex(8), self.current, start, end, metadata)

    def finish(
        self, *, error: BaseException | None = None, usage: dict[str, Any] | None = None
    ) -> None:
        if self.finished:
            return
        self.finished = True
        duration = (time.monotonic() - self.monotonic) * 1000
        self.owner.metrics.add(duration, error is not None)
        metadata = safe_metadata(
            "runtime",
            "coordinator",
            PROMPT_VERSIONS["coordinator"],
            {
                **(usage or {}),
                "configurationId": self.configuration_id,
                "durationMs": duration,
                "status": "error" if error else "ok",
                **(
                    {"code": safe_error_code(error)}
                    if error
                    else {}
                ),
            },
        )
        metadata["usageState"] = (
            "known" if "inputTokens" in metadata and "outputTokens" in metadata else "unknown"
        )
        # Root retained even if child span budget exhausted.
        if len(self.spans) >= 95:
            self.spans.pop()
        self.append(
            "python.turn", self.root_id, self.parent_id, self.started, time.time_ns(), metadata
        )
        self.owner.submit(self.spans)


class Observability:
    def __init__(
        self, config: TelemetryConfig | None, *, transport: httpx.AsyncBaseTransport | None = None
    ) -> None:
        self.config, self.transport = config, transport
        self.metrics = Metrics()
        self.counters: Counter[str] = Counter()
        self.queue: asyncio.Queue[bytes] = asyncio.Queue(maxsize=config.queue_size if config else 1)
        self.worker: asyncio.Task[None] | None = None
        self.closed = False

    def start(self, correlation: str, *, bridged: bool = True) -> MetadataTrace:
        return MetadataTrace(self, correlation, bridged=bridged)

    def submit(self, spans: list[dict[str, Any]]) -> None:
        if not self.config or self.closed:
            return
        try:
            payload = json.dumps(
                {
                    "resourceSpans": [
                        {
                            "resource": {
                                "attributes": [
                                    {
                                        "key": "service.name",
                                        "value": {"stringValue": "medusa-ai-python"},
                                    },
                                    {
                                        "key": "service.version",
                                        "value": {"stringValue": RUNTIME_VERSION},
                                    },
                                ]
                            },
                            "scopeSpans": [
                                {
                                    "scope": {"name": "medusa.ai.metadata", "version": "1"},
                                    "spans": spans,
                                }
                            ],
                        }
                    ]
                },
                allow_nan=False,
            ).encode()
            if len(payload) > 131072:
                self.counters["dropped"] += 1
                return
            self.queue.put_nowait(payload)
            if not self.worker or self.worker.done():
                self.worker = asyncio.create_task(self.consume())
        except Exception:
            self.counters["dropped"] += 1

    async def consume(self) -> None:
        if not self.config:
            return
        config = self.config
        while not self.queue.empty():
            try:
                async with httpx.AsyncClient(
                    transport=self.transport,
                    trust_env=False,
                    follow_redirects=False,
                    timeout=config.timeout,
                ) as client:
                    while not self.queue.empty():
                        payload = self.queue.get_nowait()
                        try:
                            async with asyncio.timeout(config.timeout):
                                async with client.stream(
                                    "POST",
                                    config.url.rstrip("/") + "/api/public/otel/v1/traces",
                                    content=payload,
                                    headers={"Content-Type": "application/json"},
                                    auth=(config.public_key, config.secret_key),
                                ) as response:
                                    # No response body retention; HTTP200 alone is exporter acceptance, not dashboard proof.
                                    self.counters[
                                        "exported"
                                        if response.status_code == 200
                                        else "exporter_rejected"
                                    ] += 1
                        except (TimeoutError, httpx.TimeoutException):
                            self.counters["exporter_timeout"] += 1
                        except Exception:
                            self.counters["exporter_unavailable"] += 1
                        finally:
                            self.queue.task_done()
            except Exception:
                self.counters["exporter_unavailable"] += 1
                while not self.queue.empty():
                    self.queue.get_nowait()
                    self.queue.task_done()

    def snapshot(self) -> dict[str, Any]:
        return {
            "metrics": self.metrics.snapshot(),
            "exporter": dict(self.counters),
            "mode": "metadata" if self.config else "off",
        }

    async def aclose(self) -> None:
        self.closed = True
        if not self.worker:
            return
        try:
            async with asyncio.timeout(2):
                await self.worker
        except TimeoutError:
            self.worker.cancel()
            try:
                await self.worker
            except asyncio.CancelledError:
                pass
        except Exception:
            self.counters["exporter_unavailable"] += 1
