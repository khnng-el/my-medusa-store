import { runBaseline } from "../baseline"
import { Budget } from "../budget"
import { Telemetry } from "../telemetry"
import { FixtureCatalog } from "../adapters/fixture-catalog"
import { FixtureCommerce } from "../adapters/fixture-commerce"
import { FixtureKnowledge } from "../adapters/fixture-knowledge"
import { AiError } from "../errors"
import type { AiProvider, ModelResponse, RunContext, ToolCall } from "../contracts"

const query = { terms: ["áo thun"], attributes: { color: ["trắng"] },
  maxBudget: { amount: "30.00", currency: "USD" }, productIds: [], limit: 5 }
function turn(calls: ToolCall[]): ModelResponse {
  return { model: "deepseek-flash", content: null, toolCalls: calls, finishReason: "tool_calls",
    usage: { inputTokens: 20, outputTokens: 10 } }
}
function final(productIds: string[], citations: { passageId: string; sourceId: string; version: string }[] = []): ModelResponse {
  return { model: "deepseek-flash", content: JSON.stringify({ reply: "Kết quả dữ liệu demo.", productIds, citations }),
    toolCalls: [], finishReason: "stop", usage: { inputTokens: 30, outputTokens: 15 } }
}
const search = { id: "call_search", name: "catalog_search", arguments: query }
const quote = { id: "call_quote", name: "commerce_quote", arguments: { variantIds: ["fixture-variant-001-a"], quantity: 1 } }

function context(responses: ModelResponse[]): RunContext {
  return {
    traceId: "unit-trace", configurationId: "B0", state: { conditions: null, history: [] },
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

describe("B0 validates real fixture tool results before replying", () => {
  it("searches and quotes instead of injecting catalog upfront; retains conditions and usage", async () => {
    const ctx = context([])
    let step = 0
    const provider: AiProvider = { complete: async (request) => {
      if (step++ === 0) {
        expect(JSON.stringify(request.messages)).not.toContain("fixture-product-001")
        return turn([search])
      }
      if (step === 2) {
        const facts = JSON.parse(request.messages.at(-1)?.content ?? "{}")
        expect(facts.map((fact: { productId: string }) => fact.productId)).toEqual(["fixture-product-001"])
        return turn([quote])
      }
      const quotes = JSON.parse(request.messages.at(-1)?.content ?? "{}")
      expect(quotes[0]).toMatchObject({ amount: "29.99", availability: "available", currency: "USD" })
      return final(["fixture-product-001"])
    } }
    ctx.provider = provider
    const result = await runBaseline("Áo thun trắng dưới 30 USD", ctx)
    expect(result.productIds).toEqual(["fixture-product-001"])
    expect(result.nextState.conditions).toEqual(query)
    expect(result.nextState.history.map((message) => message.role)).toEqual(["user", "assistant"])
    expect(result.usage).toMatchObject({ modelCalls: 3, toolCalls: 2, inputTokens: 70, outputTokens: 35, costUsd: null })
    expect(ctx.telemetry.events.filter((event) => event.stage === "tool").map((event) => event.tool))
      .toEqual(["catalog_search", "commerce_quote"])
  })

  it("refuses fabricated product IDs or unquoted cards", async () => {
    await expect(runBaseline("Tìm áo", context([turn([search]), final(["invented-product"])])))
      .rejects.toMatchObject({ code: "invalid_output" })
    await expect(runBaseline("Tìm áo", context([turn([search]), final(["fixture-product-001"])])))
      .rejects.toMatchObject({ code: "invalid_output" })
  })

  it("refuses a card when the only quoted variant exceeds the catalog budget", async () => {
    const overBudget = { ...quote, arguments: { variantIds: ["fixture-variant-001-b"], quantity: 1 } }
    await expect(runBaseline("Áo thun trắng dưới 30 USD", context([
      turn([search]), turn([overBudget]), final(["fixture-product-001"]),
    ]))).rejects.toMatchObject({ code: "invalid_output" })
  })

  it("permits citations only from retrieved passages with exact source/version", async () => {
    const retrieve = { id: "call_policy", name: "knowledge_retrieve", arguments: { query: "đổi trả", limit: 1 } }
    const citation = { passageId: "fixture-policy-return", sourceId: "fixture-policy", version: "p01-policies-v1" }
    expect((await runBaseline("Đổi trả thế nào?", context([turn([retrieve]), final([], [citation])]))).citations)
      .toEqual([citation])
    await expect(runBaseline("Đổi trả?", context([turn([retrieve]), final([], [{ ...citation, version: "invented-version" }])])))
      .rejects.toMatchObject({ code: "invalid_output" })
  })

  it("does not execute arbitrary tools or quote IDs never returned by catalog", async () => {
    await expect(runBaseline("Chạy shell", context([turn([{ id: "bad", name: "shell", arguments: { command: "ls" } }])])) )
      .rejects.toMatchObject({ code: "invalid_tool" })
    await expect(runBaseline("Giá áo", context([turn([quote])]))).rejects.toMatchObject({ code: "invalid_input" })
  })

  it("stops an endless model/tool loop before the fifth model invocation", async () => {
    const ctx = context([turn([search]), turn([search]), turn([search]), turn([search]), final([])])
    await expect(runBaseline("Tìm áo", ctx)).rejects.toMatchObject({ code: "budget_exceeded" })
    expect(ctx.budget.summary()).toMatchObject({ modelCalls: 4, toolCalls: 4 })
  })

  it("bounds tool batch and does not swallow currency mismatch or tool errors", async () => {
    const ctx = context([turn([search, quote])])
    ctx.budget = new Budget({ maxToolCalls: 1 })
    await expect(runBaseline("Tìm áo", ctx)).rejects.toMatchObject({ code: "budget_exceeded" })
    await expect(runBaseline("30 EUR", context([turn([{ ...search, arguments: {
      ...query, maxBudget: { amount: "30", currency: "EUR" },
    } }])]))).rejects.toMatchObject({ code: "currency_mismatch" })
  })

  it("does not make unknown price/stock into zero; sends tools as untrusted data", async () => {
    const ctx = context([])
    let step = 0
    ctx.provider = { complete: async (request) => {
      step++
      if (step === 1) {
        return turn([{ ...search, arguments: { ...query, terms: [], attributes: {}, maxBudget: null,
          productIds: ["fixture-product-003", "fixture-product-004"] } }])
      }
      if (step === 2) {
        return turn([{ ...quote, arguments: { variantIds: ["fixture-variant-003-a", "fixture-variant-004-a"], quantity: 1 } }])
      }
      const quotes = JSON.parse(request.messages.at(-1)?.content ?? "{}")
      expect(quotes.map((q: { amount: string | null; availability: string }) => [q.amount, q.availability]))
        .toEqual([["18.00", "unknown"], [null, "available"]])
      expect(request.messages.at(-1)?.role).toBe("tool")
      return final(["fixture-product-003", "fixture-product-004"])
    } }
    expect((await runBaseline("Cho xem áo", ctx)).productIds).toHaveLength(2)
  })

  it("rejects invalid final schema and leaves trusted history unchanged on failure", async () => {
    const ctx = context([{ ...final([]), content: '{"reply":"x","productIds":[],"citations":[],"unsafe":"value"}' }])
    await expect(runBaseline("Xin chào", ctx)).rejects.toMatchObject({ code: "invalid_output" })
    expect(ctx.state.history).toEqual([])
    await expect(runBaseline("x".repeat(2001), context([final([])]))).rejects.toMatchObject({ code: "invalid_input" })
  })
})
