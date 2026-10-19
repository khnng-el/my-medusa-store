"""Explicit offline test doubles. Never installed as the default HTTP runtime."""

import copy
import inspect
import json
from typing import Any

from .contracts import ProductQuery, SalesContext
from .errors import AiError
from .grounding import eligible, prepare_advisor
from .ports import ModelRequest


def response(content: Any = None, calls: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    return {
        "model": "scripted-offline",
        "content": json.dumps(content, ensure_ascii=False) if content is not None else None,
        "toolCalls": calls or [],
        "finishReason": "tool_calls" if calls else "stop",
        "usage": {"inputTokens": None, "outputTokens": None},
    }


class ScriptedProvider:
    def __init__(self, steps: list[Any]) -> None:
        self.steps = list(steps)
        self.requests: list[ModelRequest] = []

    async def complete(self, request: ModelRequest) -> Any:
        self.requests.append(request)
        if not self.steps:
            raise AiError("configuration")
        step = self.steps.pop(0)
        if isinstance(step, Exception):
            raise step
        if callable(step):
            step = step(request)
            if inspect.isawaitable(step):
                step = await step
        return copy.deepcopy(step)


class DemoTools:
    def __init__(
        self,
        facts: list[dict[str, Any]],
        quotes: list[dict[str, Any]],
        passages: list[dict[str, Any]],
    ) -> None:
        self.facts, self.quotes, self.passages = copy.deepcopy((facts, quotes, passages))
        self.scope: dict[str, str] | None = None

    async def search(self, query: ProductQuery, sales: SalesContext) -> Any:
        return copy.deepcopy(self.facts[: query.limit])

    async def get_products(
        self, ids: list[str], sales: SalesContext, query: ProductQuery | None = None
    ) -> Any:
        return copy.deepcopy([f for f in self.facts if f["productId"] in ids])

    async def quote(self, ids: list[str], sales: SalesContext, quantity: int) -> Any:
        return copy.deepcopy([q for q in self.quotes if q["variantId"] in ids])

    async def retrieve(self, query: str, limit: int) -> Any:
        return copy.deepcopy(self.passages[:limit])


def demo_steps(branch: str) -> list[Any]:
    plan = {
        "branch": branch,
        "conditionsUpdate": {"terms": ["ao"], "attributes": {"size": ["M"]}}
        if branch in {"product", "combined"}
        else {},
        "resetConditions": False,
        "quantity": 2 if branch in {"product", "combined"} else None,
        "policyQuery": "Đổi trả?" if branch in {"policy", "combined"} else None,
        "clarification": "Bạn cần tìm sản phẩm gì?" if branch == "clarify" else None,
    }

    def catalog(request: ModelRequest) -> dict[str, Any]:
        trusted = json.loads(request.messages[1]["content"])
        return response(
            calls=[
                {"id": "search1", "name": "catalog_search", "arguments": trusted["trustedQuery"]}
            ]
        )

    def quote(request: ModelRequest) -> dict[str, Any]:
        trusted = json.loads(request.messages[1]["content"])
        facts = json.loads(request.messages[-1]["content"])
        variants = [v for f in facts for v in f["variantIds"]]
        if not variants:
            return response({"done": True})
        return response(
            calls=[
                {
                    "id": "quote1",
                    "name": "commerce_quote",
                    "arguments": {"variantIds": variants, "quantity": trusted["trustedQuantity"]},
                }
            ]
        )

    def support(request: ModelRequest) -> dict[str, Any]:
        passages = json.loads(request.messages[-1]["content"])
        return response(
            {
                "version": "support-evidence-v1",
                "status": "supported",
                "claims": [
                    {
                        "text": p["text"],
                        "citation": {k: p[k] for k in ["passageId", "sourceId", "version"]},
                    }
                    for p in passages
                ],
            }
        )

    def advisor(request: ModelRequest) -> dict[str, Any]:
        trusted, data = (
            json.loads(request.messages[1]["content"]),
            json.loads(request.messages[-1]["content"]),
        )
        prepared = prepare_advisor(
            data["evidence"],
            trusted["trustedConditions"],
            trusted["trustedSalesContext"],
            data["policyPassages"],
        )
        products = []
        for fact in prepared.evidence.facts:
            offer = next(
                (
                    q
                    for q in prepared.evidence.quotes
                    if q.product_id == fact.product_id and eligible(fact, q, prepared.conditions)
                ),
                None,
            )
            if offer:
                products.append(
                    {
                        "productId": fact.product_id,
                        "variantId": offer.variant_id,
                        "factRef": fact.evidence.wire(),
                        "quoteRef": offer.evidence.wire(),
                    }
                )
        passages = data["policyPassages"] if data["policyRequested"] else []
        return response(
            {
                "version": "advisor-evidence-v1",
                "mode": "recommend",
                "status": "selected" if products else "no-match",
                "products": products[: min(10, prepared.conditions.limit)],
                "policy": {
                    "version": "support-evidence-v1",
                    "status": "supported" if passages else "insufficient",
                    "claims": [
                        {
                            "text": p["text"],
                            "citation": {k: p[k] for k in ["passageId", "sourceId", "version"]},
                        }
                        for p in passages
                    ],
                },
            }
        )

    if branch == "clarify":
        return [response(plan)]
    if branch == "policy":
        return [
            response(plan),
            response(
                calls=[
                    {
                        "id": "knowledge1",
                        "name": "knowledge_retrieve",
                        "arguments": {"query": "Đổi trả?", "limit": 3},
                    }
                ]
            ),
            support,
        ]
    return [response(plan), catalog, quote, advisor]
