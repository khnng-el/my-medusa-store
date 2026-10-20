import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { ISalesChannelModuleService } from "@medusajs/framework/types"
import type { ProductQuery, SalesContext } from "../../src/lib/ai/contracts"
import { Budget } from "../../src/lib/ai/budget"
import { AiError } from "../../src/lib/ai/errors"
import { adapterFixtures } from "./adapter-fixtures"
import { executeProductCase, productScenario } from "./product-flow-helpers"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
jest.setTimeout(120000)

medusaIntegrationTestRunner({ dbName, inApp: true, testSuite: ({ getContainer }) => {
  let fixture: Awaited<ReturnType<typeof adapterFixtures>>
  let sales: SalesContext
  const query = (patch: Partial<ProductQuery> = {}): ProductQuery => ({
    terms: ["ao"], attributes: { size: ["M"], color: ["do"] }, productIds: [],
    quantity: 2, maxBudget: { amount: "500000", currency: "VND", scope: "total", operator: "lte" }, limit: 5, ...patch,
  })
  const scenario = (input = query(), options: Parameters<typeof productScenario>[3] = {}, context = sales) =>
    productScenario(getContainer(), context, input, options)
  const expectHandoffs = (ctx: ReturnType<typeof scenario>["context"], status: "ok" | "empty" | "error") => {
    const handoffs = ctx.telemetry.events.filter((event) => event.stage === "handoff")
    expect(handoffs).toHaveLength(2)
    expect(handoffs[0]).toMatchObject({ sender: "coordinator", agent: "product", handoffStatus: "ok", parentTaskId: null,
      traceId: ctx.traceId, handoffVersion: "ai-handoff-v1", semanticVersion: "commerce-semantics-v2" })
    expect(handoffs[1]).toMatchObject({ sender: "product", agent: "advisor", handoffStatus: status,
      traceId: ctx.traceId, parentTaskId: handoffs[0].taskId })
    expect(handoffs[1].taskId).not.toBe(handoffs[0].taskId)
  }
  beforeAll(async () => {
    fixture = await adapterFixtures(getContainer())
    sales = { regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" }
  })

  it("grounds search and quantity-total quote through Coordinator/Product/Advisor and validated handoff", async () => {
    const flow = scenario()
    const result = await executeProductCase("search_total", flow)
    expect(result.productIds).toEqual([fixture.products.shirt.id])
    expect(flow.observed.facts[0]).toMatchObject({ variantIds: [fixture.variants.m], attributes: { size: "M", color: "Đỏ" } })
    expect(flow.observed.quotes).toEqual([expect.objectContaining({ amount: "500000", currency: "VND", quantity: 2,
      availability: "available", evidence: { sourceId: `medusa_variant_${fixture.variants.m}`, version: expect.stringMatching(/^sha256_/),
        observedAt: expect.any(String), demo: true } })])
    expect(result.usage).toMatchObject({ modelCalls: 4, toolCalls: 2, retries: 0, inputTokens: null, costUsd: null })
    expect(result.nextState.conditions).toMatchObject({ quantity: 2, maxBudget: { scope: "total", operator: "lte", amount: "500000" } })
    expectHandoffs(flow.context, "ok")
    expect(flow.context.telemetry.events.filter((e) => e.stage === "tool").map((e) => e.tool)).toEqual(["catalog_search", "commerce_quote"])
  })

  it("compares two requested products via ID-only get and quotes only observed variants", async () => {
    const flow = scenario(query({ terms: [], attributes: {}, maxBudget: null, quantity: 1,
      productIds: [fixture.products.shirt.id, fixture.products.kit.id] }), { compare: true })
    const result = await executeProductCase("compare", flow)
    expect(result.productIds.sort()).toEqual([fixture.products.shirt.id, fixture.products.kit.id].sort())
    expect(flow.observed.quotes.map((q) => q.amount).sort()).toEqual(["100000", "250000", "300000"])
    expect(flow.observed.quotes.find((q) => q.variantId === fixture.variants.l)?.availability).toBe("unavailable")
    expect(flow.observed.facts.find((f) => f.productId === fixture.products.shirt.id)?.attributes.size).toBeNull()
    expect(flow.context.telemetry.events.filter((e) => e.stage === "tool").map((e) => e.tool)).toEqual(["catalog_get", "commerce_quote"])
    expectHandoffs(flow.context, "ok")
  })

  it.each([
    ["unit", "lt", "250000", 0], ["unit", "lte", "250000", 1],
    ["total", "lt", "500000", 0], ["total", "lte", "500000", 1],
  ] as const)("keeps %s/%s budget boundary through agent execution", async (scope, operator, amount, count) => {
    const flow = scenario(query({ maxBudget: { amount, currency: "VND", scope, operator } }))
    const result = await executeProductCase(`budget_${scope}_${operator}`, flow)
    expect(result.productIds).toHaveLength(count)
    expect(flow.observed.quotes.map((quote) => quote.amount)).toEqual(count ? ["500000"] : [])
    expectHandoffs(flow.context, count ? "ok" : "empty")
  })

  it("uses Medusa quantity-tier USD pricing in the full Product branch", async () => {
    const context = { ...sales, regionId: fixture.regions.usd, currency: "USD" }
    const flow = scenario(query({ terms: [], attributes: {}, productIds: [fixture.products.kit.id], quantity: 3,
      maxBudget: { amount: "30", currency: "USD", scope: "total", operator: "lte" } }), {}, context)
    expect((await executeProductCase("usd_tier", flow)).productIds).toEqual([fixture.products.kit.id])
    expect(flow.observed.quotes[0]).toMatchObject({ quantity: 3, amount: "30", availability: "unavailable" })
  })

  it("keeps exact KWD fractional totals in Product evidence", async () => {
    const flow = scenario(query({ quantity: 3, maxBudget: null }), {}, { ...sales, regionId: fixture.regions.kwd, currency: "KWD" })
    await executeProductCase("kwd_total", flow)
    expect(flow.observed.quotes[0]).toMatchObject({ quantity: 3, amount: "3.702", currency: "KWD" })
  })

  it("preserves unknown price and unmanaged stock instead of inventing an offer", async () => {
    const flow = scenario(query({ terms: [], attributes: {}, productIds: [fixture.products.free.id], maxBudget: null, quantity: 1 }))
    await executeProductCase("unknown_price_stock", flow)
    expect(flow.observed.quotes[0]).toMatchObject({ amount: null, availability: "unknown" })
    expectHandoffs(flow.context, "ok")
  })

  it("preserves a real zero USD price rather than treating it as missing", async () => {
    const flow = scenario(query({ terms: [], attributes: {}, productIds: [fixture.products.free.id], maxBudget: null, quantity: 1 }), {},
      { ...sales, regionId: fixture.regions.usd, currency: "USD" })
    await executeProductCase("zero_price", flow)
    expect(flow.observed.quotes[0]).toMatchObject({ amount: "0", availability: "unknown" })
  })

  it("does not combine size M with blue from another variant", async () => {
    const flow = scenario(query({ attributes: { size: ["M"], color: ["Xanh"] } }))
    const result = await executeProductCase("same_variant_empty", flow)
    expect(result.productIds).toEqual([])
    expect(flow.observed).toEqual({ facts: [], quotes: [] })
    expect(result.usage.toolCalls).toBe(1)
    expectHandoffs(flow.context, "empty")
  })

  it("does not expose draft or foreign-channel products through a comparison request", async () => {
    const flow = scenario(query({ terms: [], attributes: {}, maxBudget: null, quantity: 1,
      productIds: [fixture.products.foreign.id, fixture.products.draft.id] }), { compare: true })
    expect((await executeProductCase("scope_empty", flow)).productIds).toEqual([])
    expect(flow.observed).toEqual({ facts: [], quotes: [] })
    expectHandoffs(flow.context, "empty")
  })

  it("inherits quantity and total budget on the next turn using the returned state", async () => {
    const first = await executeProductCase("multi_turn_first", scenario())
    const next = scenario(query(), { state: first.nextState, update: { limit: 1 }, quantity: null })
    const result = await executeProductCase("multi_turn_next", next, "Giữ điều kiện và chọn một sản phẩm")
    expect(result.nextState.conditions).toMatchObject({ quantity: 2, limit: 1,
      maxBudget: { amount: "500000", scope: "total", operator: "lte" }, attributes: { size: ["M"], color: ["do"] } })
    expect(next.observed.quotes[0]).toMatchObject({ quantity: 2, amount: "500000" })
    expect(result.nextState.history).toHaveLength(4)
  })

  it("ignores Product attempts to relax the Coordinator budget: the server searches with the trusted query", async () => {
    const flow = scenario(query(), { firstCalls: [{ id: "bad_search", name: "catalog_search", arguments: query({ maxBudget: null }) }] })
    const searched: unknown[] = []
    const original = flow.context.catalog.search.bind(flow.context.catalog)
    flow.context.catalog.search = async (input, sales) => { searched.push(input.maxBudget); return original(input, sales) }
    const result = await executeProductCase("relaxed_filter", flow)
    expect(searched).toHaveLength(1)
    expect(searched[0]).toMatchObject({ amount: "500000", currency: "VND", operator: "lte", scope: "total" })
    expect(result.nextState.conditions).toMatchObject({ maxBudget: { amount: "500000", scope: "total", operator: "lte" } })
    expect(flow.context.budget.summary()).toMatchObject({ toolCalls: 2 })
    expectHandoffs(flow.context, "ok")
  })

  it("rejects quotes for a real but unobserved foreign-channel variant", async () => {
    const flow = scenario(query(), { secondCalls: () => [{ id: "bad_quote", name: "commerce_quote",
      arguments: { variantIds: [fixture.variants.foreign], quantity: 2 } }] })
    await expect(executeProductCase("unobserved_variant", flow)).rejects.toMatchObject({ code: "invalid_input" })
    expectHandoffs(flow.context, "error")
    expect(flow.context.telemetry.events).toContainEqual(expect.objectContaining({ stage: "tool", tool: "commerce_quote", status: "error", code: "invalid_input" }))
  })

  it("rejects Product attempts to change the requested quantity", async () => {
    const flow = scenario(query(), { secondCalls: (facts) => [{ id: "wrong_quantity", name: "commerce_quote",
      arguments: { variantIds: facts.flatMap((f) => f.variantIds), quantity: 1 } }] })
    await expect(executeProductCase("changed_quantity", flow)).rejects.toMatchObject({ code: "invalid_input" })
    expect(flow.context.budget.summary().toolCalls).toBe(1)
    expectHandoffs(flow.context, "error")
  })

  it("rejects duplicate tool-call IDs between Product model rounds", async () => {
    const flow = scenario(query(), { secondCalls: (facts) => [{ id: "search_1", name: "commerce_quote",
      arguments: { variantIds: facts.flatMap((f) => f.variantIds), quantity: 2 } }] })
    await expect(executeProductCase("duplicate_call", flow)).rejects.toMatchObject({ code: "invalid_response" })
    expect(flow.context.budget.summary().toolCalls).toBe(1)
    expectHandoffs(flow.context, "error")
  })

  it("stops before quoting when the shared tool budget is exhausted", async () => {
    const flow = scenario(query(), { budget: new Budget({ maxToolCalls: 1 }) })
    await expect(executeProductCase("tool_budget", flow)).rejects.toMatchObject({ code: "budget_exceeded" })
    expect(flow.context.budget.summary()).toMatchObject({ modelCalls: 3, toolCalls: 1 })
    expectHandoffs(flow.context, "error")
  })

  it("sanitizes an upstream query fault through reader, Product and failed handoff", async () => {
    const flow = scenario()
    const reader = getContainer().resolve(ContainerRegistrationKeys.QUERY)
    const fault = jest.spyOn(reader, "graph").mockRejectedValue(new Error("synthetic-private-connection-details"))
    try {
      await expect(executeProductCase("upstream_fault", flow)).rejects.toMatchObject({ code: "upstream", message: "AI request failed: upstream" })
      expectHandoffs(flow.context, "error")
      const trace = JSON.stringify(flow.context.telemetry.events)
      expect(trace).not.toContain("synthetic-private-connection-details")
      expect(trace).not.toContain("arguments")
      expect(trace).not.toContain("trustedQuery")
    } finally { fault.mockRestore() }
  })

  it("rechecks a channel disabled after Coordinator routing", async () => {
    const flow = scenario(query(), { beforeSearch: async () => {
      await getContainer().resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
        .updateSalesChannels(fixture.channels.main, { is_disabled: true })
    } })
    await expect(executeProductCase("disabled_channel", flow)).rejects.toMatchObject({ code: "invalid_input" })
    expectHandoffs(flow.context, "error")
  })

  it("records a provider auth failure without executing Product tools or retrying", async () => {
    const flow = scenario(query(), { beforeSearch: async () => { throw new AiError("auth") } })
    await expect(executeProductCase("provider_auth", flow)).rejects.toMatchObject({ code: "auth" })
    expect(flow.context.budget.summary()).toMatchObject({ modelCalls: 2, toolCalls: 0, retries: 0 })
    expectHandoffs(flow.context, "error")
  })

  it("rejects an Advisor product ID that has no scoped Medusa evidence", async () => {
    const flow = scenario(query(), { answer: () => ({ reply: "Đề xuất thử nghiệm không hợp lệ", productIds: [fixture.products.foreign.id], citations: [] }) })
    await expect(executeProductCase("forged_advisor_id", flow)).rejects.toMatchObject({ code: "invalid_output" })
    expect(flow.context.telemetry.events.at(-1)).toMatchObject({ stage: "validation", status: "error", agent: "advisor", code: "invalid_output" })
  })

  it("clarifies mismatched budget currency before any Product handoff or tool", async () => {
    const flow = scenario(query({ maxBudget: { amount: "10", currency: "USD" } }))
    const result = await executeProductCase("currency_clarify", flow)
    expect(result.productIds).toEqual([])
    expect(result.usage).toMatchObject({ modelCalls: 1, toolCalls: 0 })
    expect(flow.context.telemetry.events.some((event) => event.stage === "handoff")).toBe(false)
    expect(flow.context.telemetry.events).toContainEqual(expect.objectContaining({ stage: "routing", branch: "clarify" }))
  })
} })
