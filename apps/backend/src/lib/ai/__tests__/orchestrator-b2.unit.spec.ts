import { runMultiAgentNoAdvisor } from "../orchestrator-b2"
import { runMultiAgent } from "../orchestrator"
import { chooseMode, composeWithoutAdvisor } from "../no-advisor"
import policies from "../fixtures/policies.json"
import { context, jsonResponse, query, route, toolResponse, searchCall, quoteCall } from "./agent-test-utils"

const b2 = (responses: ReturnType<typeof jsonResponse>[]) => {
  const ctx = context(responses)
  ctx.configurationId = "B2"
  return ctx
}
const productResponses = () => [jsonResponse(route), toolResponse([searchCall]), toolResponse([quoteCall])]
const citation = { passageId: "fixture-policy-return", sourceId: "fixture-policy", version: "p01-policies-v1" }

describe("B2: multi-agent without the separate Advisor (code composer, validator kept)", () => {
  it("answers product-only turns with one fewer model call and no Advisor role", async () => {
    const ctx = b2(productResponses())
    const result = await runMultiAgentNoAdvisor("Tìm áo trắng", ctx)
    expect(result.productIds).toEqual(["fixture-product-001"])
    expect(result.reply).toContain("29.99 USD")
    expect(result.citations).toEqual([])
    expect(result.usage).toMatchObject({ modelCalls: 3, toolCalls: 2 })
    expect(ctx.telemetry.events.some((event) => event.agent === "advisor")).toBe(false)
    expect(ctx.telemetry.events.filter((event) => event.stage === "routing")).toHaveLength(1)
    expect(ctx.telemetry.events.filter((event) => event.stage === "handoff")).toHaveLength(1)
    expect(ctx.telemetry.events.at(-1)).toMatchObject({ stage: "validation", status: "ok", configurationId: "B2",
      branch: "product", adviceStatus: "selected", selectionCount: 1 })
  })

  it("is deterministic: the same evidence yields the same reply", async () => {
    const a = await runMultiAgentNoAdvisor("Tìm áo trắng", b2(productResponses()))
    const b = await runMultiAgentNoAdvisor("Tìm áo trắng", b2(productResponses()))
    expect(a.reply).toBe(b.reply)
    expect(a.productIds).toEqual(b.productIds)
  })

  it("is only reachable with the B2 configuration, and B1 still refuses B2", async () => {
    await expect(runMultiAgentNoAdvisor("Tìm áo trắng", context(productResponses()))).rejects.toMatchObject({ code: "configuration" })
    await expect(runMultiAgent("Tìm áo trắng", b2(productResponses()))).rejects.toMatchObject({ code: "configuration" })
  })

  it("never selects a product whose quote violates the budget (composer level)", async () => {
    const ctx = context()
    const facts = await ctx.catalog.search(query as never, ctx.sales)
    const quotes = await ctx.commerce.quote(facts.flatMap((fact) => fact.variantIds).slice(0, 1), ctx.sales, 1)
    const within = composeWithoutAdvisor({ facts, quotes }, { ...query, maxBudget: { amount: "30.00", currency: "USD" } } as never, ctx.sales, [], false)
    expect(within.status).toBe("selected")
    const tight = composeWithoutAdvisor({ facts, quotes }, { ...query, maxBudget: { amount: "10.00", currency: "USD" } } as never, ctx.sales, [], false)
    expect(tight.status).toBe("no-match")
    expect(tight.answer.productIds).toEqual([])
    expect(tight.answer.reply).not.toContain("29.99")
    const none = composeWithoutAdvisor({ facts: [], quotes: [] }, query as never, ctx.sales, [], false)
    expect(none.status).toBe("insufficient")
  })

  it("completes clarify without tools, like B1", async () => {
    const plan = { ...route, branch: "clarify", conditionsUpdate: {}, clarification: "Bạn cần tìm gì?" }
    const result = await runMultiAgentNoAdvisor("Xin chào", b2([jsonResponse(plan)]))
    expect(result.productIds).toEqual([])
    expect(result.usage).toMatchObject({ modelCalls: 1, toolCalls: 0 })
  })

  it("keeps the policy-only branch identical to B1 (Support decides claims)", async () => {
    const ctx = b2([jsonResponse({ ...route, branch: "policy", conditionsUpdate: {}, policyQuery: "đổi trả" }),
      toolResponse([{ id: "policy_1", name: "knowledge_retrieve", arguments: { query: "đổi trả", limit: 3 } }]),
      jsonResponse({ version: "support-evidence-v1", status: "supported", claims: [{ text: policies.passages[0].text, citation }] })])
    const result = await runMultiAgentNoAdvisor("Đổi trả demo thế nào?", ctx)
    expect(result.citations).toEqual([citation])
    expect(result.usage).toMatchObject({ modelCalls: 3, toolCalls: 1 })
    expect(ctx.telemetry.events.filter((event) => event.stage === "model").map((event) => event.agent))
      .toEqual(["coordinator", "support", "support"])
  })

  it("combined: adds retrieved sources as partial coverage without any extra model call", async () => {
    const ctx = b2([jsonResponse({ ...route, branch: "combined", policyQuery: "đổi trả" }), toolResponse([searchCall]), toolResponse([quoteCall])])
    const result = await runMultiAgentNoAdvisor("Áo trắng và đổi trả", ctx)
    expect(result.productIds).toEqual(["fixture-product-001"])
    expect(result.citations).toEqual(expect.arrayContaining([citation]))
    expect(result.citations.every((c) => policies.passages.some((p) => p.passageId === c.passageId))).toBe(true)
    expect(result.reply).toContain(policies.passages[0].text)
    expect(result.reply).toContain("một phần")
    expect(result.usage).toMatchObject({ modelCalls: 3, toolCalls: 3 })
  })

  it("combined without a relevant source keeps product advice and cites nothing", async () => {
    const ctx = b2([jsonResponse({ ...route, branch: "combined", policyQuery: "giao tàu vũ trụ" }), toolResponse([searchCall]), toolResponse([quoteCall])])
    const result = await runMultiAgentNoAdvisor("Áo trắng và giao tàu vũ trụ", ctx)
    expect(result.productIds).toEqual(["fixture-product-001"])
    expect(result.citations).toEqual([])
    expect(result.reply).toContain("Chưa có đủ nguồn chính sách")
  })

  it("does not leak private adapter errors and records a sanitized failure", async () => {
    const ctx = b2(productResponses())
    ctx.catalog.search = async () => { throw new Error("private-upstream-payload") }
    await expect(runMultiAgentNoAdvisor("Tìm áo", ctx)).rejects.toMatchObject({ code: "invalid_output" })
    expect(JSON.stringify(ctx.telemetry.events)).not.toContain("private-upstream-payload")
    expect(ctx.telemetry.events.at(-1)).toMatchObject({ stage: "validation", status: "error", configurationId: "B2" })
  })

  it("chooses compare mode only when several products were requested explicitly", () => {
    expect(chooseMode({ productIds: ["a", "b"] } as never)).toBe("compare")
    expect(chooseMode({ productIds: ["a"] } as never)).toBe("recommend")
    expect(chooseMode({ productIds: [] } as never)).toBe("recommend")
  })
})
