import asyncio
import json
import re
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from typing import Annotated, Any, Literal, Protocol

from pydantic import Field

from .contracts import ChatRequest, ChatResult, ModelResponse, Role, Usage, WireModel, utf16_length
from .errors import AiError
from .grounding import parse
from .memory import MemoryEnvelope
from .observability import MetadataTrace, Observability
from .ports import CatalogProvider, CommerceProvider, KnowledgeProvider, ModelProvider, ModelRequest


class BudgetConfig(WireModel):
    max_model_calls: Annotated[int, Field(ge=1, le=4)] = 4
    max_tool_calls: Annotated[int, Field(ge=1, le=6)] = 6
    max_retries: Annotated[int, Field(ge=0, le=1)] = 1
    deadline_ms: Annotated[int, Field(ge=1, le=20000)] = 20000


class BudgetController:
    def __init__(self, config: BudgetConfig | None = None) -> None:
        self.config = config or BudgetConfig()
        self.started_at = time.monotonic()
        self.deadline_at = int(time.time() * 1000) + self.config.deadline_ms
        self.model_calls = 0
        self.tool_calls = 0
        self.retries = 0
        self.usages: list[tuple[int | None, int | None]] = []

    def remaining_seconds(self) -> float:
        return max(0, self.config.deadline_ms / 1000 - (time.monotonic() - self.started_at))

    def take(self, kind: str) -> None:
        if not self.remaining_seconds():
            raise AiError("timeout")
        if kind == "model":
            if self.model_calls >= self.config.max_model_calls:
                raise AiError("budget_exceeded")
            self.model_calls += 1
        elif kind == "tool":
            if self.tool_calls >= self.config.max_tool_calls:
                raise AiError("budget_exceeded")
            self.tool_calls += 1
        elif kind == "retry":
            if self.retries >= self.config.max_retries:
                raise AiError("budget_exceeded")
            self.retries += 1
        else:
            raise AiError("configuration")

    async def reserve(self, kind: str) -> None:
        self.take(kind)

    def summary(self) -> Usage:
        complete = len(self.usages) == self.model_calls and self.model_calls > 0
        inputs = (
            sum(u[0] for u in self.usages if u[0] is not None)
            if complete and all(u[0] is not None for u in self.usages)
            else None
        )
        outputs = (
            sum(u[1] for u in self.usages if u[1] is not None)
            if complete and all(u[1] is not None for u in self.usages)
            else None
        )
        return Usage(
            input_tokens=inputs,
            output_tokens=outputs,
            model_calls=self.model_calls,
            tool_calls=self.tool_calls,
            retries=self.retries,
            total_ms=(time.monotonic() - self.started_at) * 1000,
            cost_usd=None,
        )


class ExecutionPort(Protocol):
    async def execute(self, request: ChatRequest, context: "RunContext") -> ChatResult: ...
    async def response(self, result: ChatResult) -> dict[str, Any]: ...


@dataclass
class RunContext:
    provider: ModelProvider
    catalog: CatalogProvider
    commerce: CommerceProvider
    knowledge: KnowledgeProvider
    budget: BudgetController = field(default_factory=BudgetController)
    trace: list[dict[str, Any]] = field(default_factory=list)
    observability: Observability | None = None
    observability_trace: MetadataTrace | None = None
    started: bool = False
    close_callback: Callable[[], Awaitable[None]] | None = None
    execution: ExecutionPort | None = None
    memory: MemoryEnvelope | None = None
    authorize_callback: Callable[[], Awaitable[None]] | None = None
    # B1 is the production default; B2 (no separate Advisor call) is selected per deployment, never per request.
    configuration_id: Literal["B1", "B2"] = "B1"
    # "model" (measured configurations): specialists choose their tools with a model call. "server" (demo deployment):
    # the server runs the same tools with the trusted arguments, saving the Product agent's two calls and Support's first.
    tool_selection: Literal["model", "server"] = "model"

    async def reserve(self, kind: str) -> None:
        if self.memory:
            self.memory.assert_current()
        if self.authorize_callback:
            try:
                async with asyncio.timeout(self.budget.remaining_seconds()):
                    await self.authorize_callback()
            except TimeoutError:
                raise AiError("timeout") from None
        await self.budget.reserve(kind)

    def record(self, stage: str, role: Role, version: str, **metadata: Any) -> None:
        allowed = {
            "status",
            "durationMs",
            "model",
            "code",
            "tool",
            "branch",
            "sender",
            "traceId",
            "taskId",
            "parentTaskId",
            "handoffStatus",
            "factCount",
            "quoteCount",
            "passageCount",
            "adviceStatus",
            "selectionCount",
            "supportStatus",
            "claimCount",
            "handoffVersion",
            "semanticVersion",
            "attempt",
            "inputTokens",
            "outputTokens",
            "rule",
        }
        if set(metadata) - allowed:
            raise AiError("configuration")
        if self.observability_trace:
            self.observability_trace.record(
                stage, role, version, configurationId=self.configuration_id, **metadata
            )
        self.trace.append(
            {
                "stage": stage,
                "agent": role,
                "promptVersion": version,
                "configurationId": self.configuration_id,
                **metadata,
            }
        )


def parse_json(content: str | None, maximum: int = 16000) -> dict[str, Any]:
    def pairs(items: list[tuple[str, Any]]) -> dict[str, Any]:
        if any(k in {"__proto__", "constructor", "prototype"} for k, _ in items) or len(
            {k for k, _ in items}
        ) != len(items):
            raise ValueError("Invalid object keys")
        return dict(items)

    def constant(value: str) -> None:
        raise ValueError("Nonfinite JSON")

    if not content or utf16_length(content) > maximum:
        raise AiError("invalid_output")
    try:
        result = json.loads(content, object_pairs_hook=pairs, parse_constant=constant)
        if not isinstance(result, dict):
            raise ValueError("Object required")
        return result
    except (ValueError, RecursionError):
        raise AiError("invalid_output") from None


async def call_model(request: ModelRequest, context: RunContext) -> ModelResponse:
    for attempt in range(2):
        start = time.monotonic()
        await context.reserve("model")
        try:
            async with asyncio.timeout(context.budget.remaining_seconds()):
                result = parse(
                    ModelResponse, await context.provider.complete(request), "invalid_response"
                )
            context.budget.usages.append((result.usage.input_tokens, result.usage.output_tokens))
            context.record(
                "model",
                request.role,
                request.prompt_version,
                status="ok",
                model=result.model,
                attempt=attempt + 1,
                inputTokens=result.usage.input_tokens,
                outputTokens=result.usage.output_tokens,
                durationMs=(time.monotonic() - start) * 1000,
            )
            return result
        except TimeoutError:
            context.budget.usages.append((None, None))
            context.record(
                "model",
                request.role,
                request.prompt_version,
                status="error",
                attempt=attempt + 1,
                code="timeout",
                durationMs=(time.monotonic() - start) * 1000,
            )
            raise AiError("timeout") from None
        except Exception as error:
            context.budget.usages.append((None, None))
            safe = error if isinstance(error, AiError) else AiError("network")
            context.record(
                "model",
                request.role,
                request.prompt_version,
                status="error",
                attempt=attempt + 1,
                code=safe.code,
                durationMs=(time.monotonic() - start) * 1000,
            )
            if attempt or safe.code not in {"network", "rate_limit"}:
                raise safe from None
            await context.reserve("retry")
            async with asyncio.timeout(context.budget.remaining_seconds()):
                await asyncio.sleep(0.01)
    raise AiError("invalid_response")


FENCE = re.compile(r"^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$")


def unwrap_json_fence(content: str | None) -> str | None:
    """Accepts exactly one ``` or ```json fence around agent JSON (mirrors unwrapJsonFence in agent-model.ts)."""
    if content is None:
        return None
    match = FENCE.match(content.strip())
    return match.group(1) if match and "```" not in match.group(1) else content


def require_final(result: ModelResponse) -> dict[str, Any]:
    if result.tool_calls:
        raise AiError("invalid_tool")
    if result.finish_reason != "stop":
        raise AiError("invalid_output")
    return parse_json(unwrap_json_fence(result.content))
