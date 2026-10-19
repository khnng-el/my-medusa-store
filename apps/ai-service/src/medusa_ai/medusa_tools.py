import asyncio
import hashlib
from typing import Annotated, Any, Literal
from urllib.parse import urlsplit

import httpx
from pydantic import Field, TypeAdapter

from .bridge_contracts import BridgeRequest
from .checkpoints.authority import binding_digest, canonical
from .checkpoints.contracts import Digest
from .checkpoints.wire import ExecutionEnvelope
from .contracts import (
    CatalogGet,
    CommerceQuote,
    Id,
    Ids,
    PolicyPassage,
    ProductFact,
    ProductQuery,
    SalesContext,
    VariantQuote,
    WireModel,
)
from .errors import AiError, ErrorCode
from .grounding import parse
from .runtime import parse_json


class ToolResponse(WireModel):
    version: Literal["ai-tool-v1"]
    trace_id: Id
    sequence: Annotated[int, Field(ge=1, le=6)]
    items: Annotated[list[dict[str, Any]], Field(max_length=20)]


class ToolFailure(WireModel):
    error_code: ErrorCode


class ExecutionConfirmation(WireModel):
    version: Literal["checkpoint-authority-confirmed-v1"]
    lease_id: Id
    trace_id: Id
    binding_digest: Digest
    session_revision: Annotated[int, Field(ge=0, le=60)]


class MemoryConfirmation(WireModel):
    version: Literal["shopping-memory-confirmed-v1"]
    lease_id: Id
    trace_id: Id
    memory_digest: Digest
    session_revision: Annotated[int, Field(ge=0, le=60)]


class BridgeCatalogGet(CatalogGet):
    trusted_query: ProductQuery


class PolicyAttestation(WireModel):
    generation: Id
    passage_ids: Annotated[Ids, Field(max_length=8)]
    index_generation: Id | None = None


def fixed_base_url(value: str) -> str:
    try:
        url = urlsplit(value)
        port = url.port
        if (
            not url.hostname
            or url.username is not None
            or url.password is not None
            or url.path not in {"", "/"}
            or url.query
            or url.fragment
            or (port is not None and port <= 0)
            or url.scheme not in {"http", "https"}
            or (url.scheme == "http" and url.hostname not in {"127.0.0.1", "localhost", "::1"})
        ):
            raise ValueError("Invalid fixed URL")
        return value.rstrip("/")
    except ValueError:
        raise AiError("configuration") from None


class MedusaTools:
    def __init__(
        self,
        base_url: str,
        service_token: str,
        request: BridgeRequest,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        base_url = fixed_base_url(base_url)
        if not 32 <= len(service_token) <= 512 or not all(
            33 <= ord(c) <= 126 for c in service_token
        ):
            raise AiError("configuration")
        self._request = request.model_copy(deep=True)
        self._sequence = 0
        self._lock = asyncio.Lock()
        self._client = httpx.AsyncClient(
            base_url=base_url,
            headers={"Authorization": f"Bearer {service_token}"},
            trust_env=False,
            follow_redirects=False,
            transport=transport,
        )

    async def aclose(self) -> None:
        await self._client.aclose()

    async def authorize_memory(self) -> None:
        memory = self._request.memory
        if memory is None:
            raise AiError("configuration")
        memory.assert_current()
        digest = hashlib.sha256(canonical(memory.wire())).hexdigest()
        seconds = self._request.authority.remaining_ms() / 1000
        payload = {"version": "shopping-memory-check-v1", "leaseId": self._request.authority.lease_id,
                   "traceId": self._request.chat.trace_id, "memoryDigest": digest}
        try:
            async with asyncio.timeout(seconds):
                async with self._client.stream("POST", "/internal/ai/v1/memory-authority",
                        json=payload, timeout=seconds) as response:
                    body = bytearray()
                    async for chunk in response.aiter_bytes():
                        body.extend(chunk)
                        if len(body) > 131072:
                            raise AiError("invalid_response")
                    if response.status_code != 200:
                        raise AiError("auth")
                    parsed = parse(MemoryConfirmation, parse_json(body.decode(), maximum=131072), "invalid_response")
                    if (parsed.lease_id != self._request.authority.lease_id or parsed.trace_id != self._request.chat.trace_id
                            or parsed.memory_digest != digest or (self._request.execution and
                            parsed.session_revision != self._request.execution.proof.binding.session_revision)):
                        raise AiError("auth")
        except AiError:
            raise
        except (TimeoutError, httpx.TimeoutException):
            raise AiError("timeout") from None
        except httpx.HTTPError:
            raise AiError("network") from None
        except Exception:
            raise AiError("invalid_response") from None

    async def authorize_execution(self, execution: ExecutionEnvelope) -> None:
        seconds = self._request.authority.remaining_ms() / 1000
        try:
            async with asyncio.timeout(seconds):
                async with self._client.stream("POST", "/internal/ai/v1/execution-authority",
                        json=execution.model_dump(by_alias=True), timeout=seconds) as response:
                    body = bytearray()
                    async for chunk in response.aiter_bytes():
                        body.extend(chunk)
                        if len(body) > 131072:
                            raise AiError("invalid_response")
                    if response.status_code != 200:
                        raise AiError("auth")
                    parsed = parse(ExecutionConfirmation, parse_json(body.decode(), maximum=131072), "invalid_response")
                    if (parsed.lease_id != execution.lease_id or parsed.trace_id != execution.trace_id
                            or parsed.binding_digest != binding_digest(execution.proof.binding)
                            or parsed.session_revision != execution.proof.binding.session_revision):
                        raise AiError("auth")
        except AiError:
            raise
        except (TimeoutError, httpx.TimeoutException):
            raise AiError("timeout") from None
        except httpx.HTTPError:
            raise AiError("network") from None
        except Exception:
            raise AiError("invalid_response") from None

    async def _call(self, tool: str, arguments: WireModel, sales: SalesContext) -> list[Any]:
        if sales != self._request.chat.sales:
            raise AiError("auth")
        async with self._lock:
            seconds = self._request.authority.remaining_ms() / 1000
            self._sequence += 1
            if self._sequence > 6:
                raise AiError("budget_exceeded")
            payload = {
                "version": "ai-tool-v1",
                "leaseId": self._request.authority.lease_id,
                "traceId": self._request.chat.trace_id,
                "sequence": self._sequence,
                "tool": tool,
                "arguments": arguments.wire(),
            }
            try:
                async with asyncio.timeout(seconds):
                    async with self._client.stream(
                        "POST", "/internal/ai/v1/tools", json=payload, timeout=seconds
                    ) as response:
                        body = bytearray()
                        async for chunk in response.aiter_bytes():
                            body.extend(chunk)
                            if len(body) > 131072:
                                raise AiError("invalid_response")
                        if 300 <= response.status_code < 400:
                            raise AiError("upstream")
                        try:
                            raw = parse_json(body.decode("utf-8"), maximum=131072)
                        except AiError:
                            raise AiError("invalid_response") from None
                        if response.status_code != 200:
                            failure = parse(ToolFailure, raw, "upstream")
                            raise AiError(failure.error_code)
                        parsed = parse(ToolResponse, raw, "invalid_response")
                        if (
                            parsed.trace_id != self._request.chat.trace_id
                            or parsed.sequence != self._sequence
                        ):
                            raise AiError("invalid_response")
                        items: list[VariantQuote] | list[ProductFact] | list[PolicyPassage]
                        if tool == "knowledge_attest":
                            passages = TypeAdapter(list[PolicyPassage]).validate_python(parsed.items, strict=True)
                            attestation = parse(PolicyAttestation, arguments)
                            if [p.passage_id for p in passages] != attestation.passage_ids:
                                raise AiError("invalid_response")
                            items = passages
                        elif tool == "commerce_quote":
                            quotes = TypeAdapter(list[VariantQuote]).validate_python(
                                parsed.items, strict=True
                            )
                            args = parse(CommerceQuote, arguments)
                            if any(
                                q.variant_id not in args.variant_ids
                                or q.currency != sales.currency
                                or q.quantity != args.quantity
                                for q in quotes
                            ):
                                raise AiError("invalid_response")
                            items = quotes
                        else:
                            facts = TypeAdapter(list[ProductFact]).validate_python(
                                parsed.items, strict=True
                            )
                            ids = (
                                arguments.product_ids
                                if isinstance(arguments, (ProductQuery, CatalogGet))
                                else []
                            )
                            if ids and any(f.product_id not in ids for f in facts):
                                raise AiError("invalid_response")
                            items = facts
                        return [item.wire() for item in items]
            except AiError:
                raise
            except (TimeoutError, httpx.TimeoutException):
                raise AiError("timeout") from None
            except httpx.HTTPError:
                raise AiError("network") from None
            except Exception:
                raise AiError("invalid_response") from None

    async def search(self, query: ProductQuery, sales: SalesContext) -> Any:
        return await self._call(
            "catalog_search", parse(ProductQuery, query, "invalid_input"), sales
        )

    async def get_products(
        self, ids: list[str], sales: SalesContext, query: ProductQuery | None = None
    ) -> Any:
        trusted = query or ProductQuery(
            terms=[], attributes={}, max_budget=None, product_ids=ids, limit=20
        )
        return await self._call(
            "catalog_get",
            parse(
                BridgeCatalogGet,
                {"productIds": ids, "trustedQuery": trusted.wire()},
                "invalid_input",
            ),
            sales,
        )

    async def quote(self, ids: list[str], sales: SalesContext, quantity: int) -> Any:
        return await self._call(
            "commerce_quote",
            parse(CommerceQuote, {"variantIds": ids, "quantity": quantity}, "invalid_input"),
            sales,
        )

    async def attest(self, generation: str, ids: list[str], sales: SalesContext) -> list[Any]:
        arguments = {"generation": generation, "passageIds": ids}
        if self._request.vector_authority:
            arguments["indexGeneration"] = self._request.vector_authority.index_generation
        return await self._call(
            "knowledge_attest", parse(PolicyAttestation, arguments, "invalid_input"), sales,
        )
