from dataclasses import dataclass
from typing import Any, Protocol

from .contracts import ProductQuery, Role, SalesContext


@dataclass(frozen=True)
class ModelRequest:
    role: Role
    prompt_version: str
    messages: list[dict[str, Any]]
    tools: list[dict[str, Any]]


class ModelProvider(Protocol):
    async def complete(self, request: ModelRequest) -> Any: ...


class CatalogProvider(Protocol):
    async def search(self, query: ProductQuery, sales: SalesContext) -> Any: ...
    async def get_products(
        self, ids: list[str], sales: SalesContext, query: ProductQuery | None = None
    ) -> Any: ...


class CommerceProvider(Protocol):
    async def quote(self, ids: list[str], sales: SalesContext, quantity: int) -> Any: ...


class KnowledgeProvider(Protocol):
    @property
    def scope(self) -> dict[str, str] | None: ...
    async def retrieve(self, query: str, limit: int) -> Any: ...
