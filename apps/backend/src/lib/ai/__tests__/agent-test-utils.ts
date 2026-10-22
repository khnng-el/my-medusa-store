import { Budget } from "../budget"
import { Telemetry } from "../telemetry"
import { FixtureCatalog } from "../adapters/fixture-catalog"
import { FixtureCommerce } from "../adapters/fixture-commerce"
import { FixtureKnowledge } from "../adapters/fixture-knowledge"
import { AiError } from "../errors"
import type { ModelResponse, RunContext, ToolCall } from "../contracts"
import products from "../fixtures/products.json"

export const query = {
  terms: ["áo thun"], attributes: { color: ["trắng"] },
  maxBudget: { amount: "30.00", currency: "USD" }, productIds: [], limit: 5,
}
export const route = {
  branch: "product", conditionsUpdate: query, resetConditions: false,
  quantity: 1, policyQuery: null, clarification: null,
}
export function jsonResponse(value: unknown): ModelResponse {
  return { model: "scripted-offline", content: JSON.stringify(value), toolCalls: [], finishReason: "stop",
    usage: { inputTokens: null, outputTokens: null } }
}
export function toolResponse(calls: ToolCall[]): ModelResponse {
  return { ...jsonResponse(null), content: null, finishReason: "tool_calls", toolCalls: calls }
}
export const searchCall = { id: "search_1", name: "catalog_search", arguments: query }
export const quoteCall = { id: "quote_1", name: "commerce_quote",
  arguments: { variantIds: ["fixture-variant-001-a"], quantity: 1 } }
export const answer = { reply: "Dữ liệu demo: áo thun trắng, 29.99 USD cho 1 chiếc.",
  productIds: ["fixture-product-001"], citations: [] }
export const advice = { version: "advisor-evidence-v1", mode: "recommend", status: "selected",
  products: [{ productId: "fixture-product-001", variantId: "fixture-variant-001-a",
    factRef: products.products[0].evidence, quoteRef: products.products[0].variants[0].offers[0].evidence }],
  policy: { version: "support-evidence-v1", status: "insufficient", claims: [] } }

export function context(responses: ModelResponse[] = []): RunContext {
  return {
    traceId: "p02-unit", configurationId: "B1", state: { conditions: null, history: [] },
    sales: { regionId: "fixture-region", salesChannelId: "fixture-channel", currency: "USD" },
    catalog: new FixtureCatalog(), commerce: new FixtureCommerce(), knowledge: new FixtureKnowledge(),
    budget: new Budget(), telemetry: new Telemetry(),
    provider: { complete: async () => {
      const response = responses.shift()
      if (!response) { throw new AiError("invalid_response") }
      return response
    } },
  }
}
