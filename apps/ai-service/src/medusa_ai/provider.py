"""Bounded chat-completions HTTP ports (DeepSeek, OpenAI-compatible gateway). Retry/deadline authority belongs to RunContext."""

import json
import re
from typing import Annotated, Any, Literal

import httpx
from pydantic import BaseModel, ConfigDict, Field

from .contracts import Id, ModelResponse, Nonnegative, ToolCall, utf16_length
from .errors import AiError, ErrorCode
from .ports import ModelRequest
from .runtime import parse_json

MODELS = {"deepseek-flash", "deepseek-v4-pro"}
TOOLS = {"catalog_search", "catalog_get", "commerce_quote", "knowledge_retrieve"}


class ProviderWire(BaseModel):
    # Provider metadata is extensible; all fields consumed below remain strict.
    model_config = ConfigDict(strict=True, extra="ignore")


class Function(ProviderWire):
    name: Id
    arguments: str


class Call(ProviderWire):
    id: Id
    type: Literal["function"]
    function: Function


class Message(ProviderWire):
    role: Literal["assistant"]
    content: str | None
    tool_calls: Annotated[list[Call], Field(max_length=6)] = []


class Choice(ProviderWire):
    finish_reason: str
    message: Message


class Usage(ProviderWire):
    prompt_tokens: Nonnegative
    completion_tokens: Nonnegative


class Response(ProviderWire):
    model: str
    choices: Annotated[list[Choice], Field(min_length=1, max_length=1)]
    usage: Usage | None = None


def valid_key(api_key: str) -> bool:
    return 1 <= len(api_key) <= 512 and all(33 <= ord(c) <= 126 for c in api_key)


class ChatCompletionsProvider:
    """One fixed endpoint and model; `extra` adds provider-specific body fields and `reported` checks the served model."""

    endpoint: str
    extra: dict[str, Any] = {}
    reported = re.compile(r"deepseek-[a-zA-Z0-9.-]{1,119}")

    def __init__(self, api_key: str, model: str, *, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self.model = model
        self._client = httpx.AsyncClient(
            headers={"Authorization": f"Bearer {api_key}"}, trust_env=False,
            follow_redirects=False, timeout=20, transport=transport,
        )

    async def aclose(self) -> None:
        await self._client.aclose()

    def before_call(self) -> None:
        """Hook run before every attempt (the gateway counts it in its ledger)."""

    async def complete(self, request: ModelRequest) -> dict[str, Any]:
        try:
            names = [tool["name"] for tool in request.tools]
            if len(set(names)) != len(names) or set(names) - TOOLS:
                raise AiError("configuration")
            messages = []
            for message in request.messages:
                wire = {"role": message["role"], "content": message["content"]}
                if "toolCallId" in message:
                    wire["tool_call_id"] = message["toolCallId"]
                if "toolCalls" in message:
                    wire["tool_calls"] = [{
                        "id": call["id"], "type": "function", "function": {
                            "name": call["name"], "arguments": json.dumps(
                                call["arguments"], ensure_ascii=False, separators=(",", ":"),
                            ),
                        },
                    } for call in message["toolCalls"]]
                messages.append(wire)
            body = {
                "model": self.model, **self.extra, "temperature": 0.2,
                "max_tokens": 1536, "stream": False, "response_format": {"type": "json_object"},
                "tool_choice": "auto" if names else "none", "messages": messages,
            }
            if names:
                body["tools"] = [{"type": "function", "function": {**t, "strict": False}}
                                 for t in request.tools]
            self.before_call()
            async with self._client.stream("POST", self.endpoint, json=body) as response:
                if response.status_code != 200:
                    code: ErrorCode = ("auth" if response.status_code in {401, 403} else
                            "rate_limit" if response.status_code == 429 else "upstream")
                    raise AiError(code)
                data = bytearray()
                async for chunk in response.aiter_bytes():
                    data.extend(chunk)
                    if len(data) > 262144:
                        raise AiError("invalid_response")
            raw = Response.model_validate(parse_json(data.decode("utf-8"), maximum=262144))
            choice = raw.choices[0]
            if choice.finish_reason == "length":
                raise AiError("truncated")
            if choice.finish_reason not in {"stop", "tool_calls"} or not self.reported.fullmatch(raw.model):
                raise AiError("invalid_response")
            calls = []
            for call in choice.message.tool_calls:
                if call.function.name not in names or utf16_length(call.function.arguments) > 12000:
                    raise AiError("invalid_response")
                calls.append(ToolCall(id=call.id, name=call.function.name,
                                      arguments=parse_json(call.function.arguments, 12000)))
            self.served(raw.model)
            return ModelResponse.model_validate({
                "model": self.reported_as(raw.model), "content": choice.message.content,
                "toolCalls": [c.wire() for c in calls], "finishReason": choice.finish_reason,
                "usage": {"inputTokens": raw.usage.prompt_tokens if raw.usage else None,
                          "outputTokens": raw.usage.completion_tokens if raw.usage else None},
            }).wire()
        except AiError as error:
            if error.code == "invalid_output":
                raise AiError("invalid_response") from None
            raise
        except httpx.TimeoutException:
            raise AiError("timeout") from None
        except httpx.HTTPError:
            raise AiError("network") from None
        except Exception:
            raise AiError("invalid_response") from None

    def served(self, model: str) -> None:
        """Hook receiving the model the upstream says it served."""

    def reported_as(self, model: str) -> str:
        return model


class DeepSeekProvider(ChatCompletionsProvider):
    endpoint = "https://api.deepseek.com/chat/completions"
    extra = {"thinking": {"type": "disabled"}}

    def __init__(self, api_key: str, model: str, *, transport: httpx.AsyncBaseTransport | None = None) -> None:
        if model not in MODELS or not valid_key(api_key):
            raise AiError("configuration")
        super().__init__(api_key, model, transport=transport)
