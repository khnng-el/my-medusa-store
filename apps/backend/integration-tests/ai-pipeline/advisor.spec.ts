import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import type { ProductQuery, SalesContext } from "../../src/lib/ai/contracts"
import { AiError } from "../../src/lib/ai/errors"
import { runMultiAgent } from "../../src/lib/ai/orchestrator"
import { adapterFixtures } from "./adapter-fixtures"
import { productScenario } from "./product-flow-helpers"
import { scriptedAdvice } from "./advisor-test-utils"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
jest.setTimeout(120000)

medusaIntegrationTestRunner({ dbName, inApp: true, testSuite: ({ getContainer }) => {
  let fixture: Awaited<ReturnType<typeof adapterFixtures>>, sales: SalesContext
  const query = (patch: Partial<ProductQuery> = {}): ProductQuery => ({ terms: ["ao"], attributes: { size: ["M"], color: ["do"] },
    productIds: [], quantity: 2, maxBudget: { amount: "500000", currency: "VND", scope: "total", operator: "lte" }, limit: 5, ...patch })
  const scenario = (input = query(), options: Parameters<typeof productScenario>[3] = {}, context = sales) =>
    productScenario(getContainer(), context, input, options)
  async function execute(id: string, flow: ReturnType<typeof scenario>, message = "Tư vấn theo dữ liệu demo") {
    flow.context.traceId = `ag03_${id}`
    try {
      const result = await runMultiAgent(message, flow.context)
      console.log("AI_ADVISOR_ACCEPTANCE " + JSON.stringify({ id, level: "scripted-medusa-db-bm25", result,
        evidence: flow.observed, trace: flow.context.telemetry.events, sales: flow.context.sales, llmApiCalls: 0, semanticAudit: "pending" }))
      return result
    } catch (error) {
      console.log("AI_ADVISOR_ACCEPTANCE " + JSON.stringify({ id, level: "scripted-medusa-db-bm25", errorCode: error instanceof AiError ? error.code : "unexpected",
        evidence: flow.observed, trace: flow.context.telemetry.events, usage: flow.context.budget.summary(), llmApiCalls: 0 }))
      throw error
    }
  }
  beforeAll(async () => {
    fixture = await adapterFixtures(getContainer())
    sales = { regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" }
  })
  it("renders actual Medusa attributes and quantity-total quote with bounded counters", async () => {
    const flow = scenario(), result = await execute("quantity_total", flow)
    expect(result.productIds).toEqual([fixture.products.shirt.id])
    expect(result.reply).toContain("500000 VND (tổng cho 2")
    expect(result.reply).toContain("color: Đỏ")
    expect(result.reply).toContain("size: M")
    expect(result.reply).not.toMatch(/chống nước|tốt nhất/)
    expect(result.usage).toMatchObject({ modelCalls: 4, toolCalls: 2 })
    expect(flow.context.telemetry.events).toContainEqual(expect.objectContaining({ agent: "advisor", stage: "validation",
      adviceStatus: "selected", selectionCount: 1, promptVersion: "advisor-v4" }))
  })
  it("compares independent offers without computing a fictional cart total", async () => {
    const flow = scenario(query({ terms: [], attributes: {}, maxBudget: null, quantity: 1,
      productIds: [fixture.products.shirt.id, fixture.products.kit.id] }), { compare: true })
    const result = await execute("compare", flow)
    expect(result.productIds.sort()).toEqual([fixture.products.shirt.id, fixture.products.kit.id].sort())
    expect(result.reply).toContain("So sánh")
    expect(result.reply).toContain("100000 VND")
    expect(result.reply).toMatch(/250000 VND|300000 VND/)
    expect(result.reply).not.toContain("350000 VND")
    expect(result.reply).toContain("chưa là tổng giỏ hàng")
    expect(result.reply).toContain("size: chưa có dữ liệu")
  })
  it("renders null price and unmanaged stock from Medusa as unknown", async () => {
    const flow = scenario(query({ terms: [], attributes: {}, productIds: [fixture.products.free.id], maxBudget: null, quantity: 1 }))
    const result = await execute("unknown", flow)
    expect(result.reply).toContain("Giá: chưa có dữ liệu")
    expect(result.reply).toContain("Tồn kho: chưa xác minh")
    expect(result.reply).not.toContain("0 VND")
  })
  it("retains a real zero USD offer while keeping stock unknown", async () => {
    const flow = scenario(query({ terms: [], attributes: {}, productIds: [fixture.products.free.id], maxBudget: null, quantity: 1 }), {},
      { ...sales, regionId: fixture.regions.usd, currency: "USD" })
    const result = await execute("zero", flow)
    expect(result.reply).toContain("0 USD (tổng cho 1")
    expect(result.reply).toContain("Tồn kho: chưa xác minh")
  })
  it("keeps exact KWD total without deriving rounded unit prices", async () => {
    const result = await execute("kwd", scenario(query({ quantity: 3, maxBudget: null }), {},
      { ...sales, regionId: fixture.regions.kwd, currency: "KWD" }))
    expect(result.reply).toContain("3.702 KWD (tổng cho 3")
    expect(result.reply).not.toContain("1.234 KWD")
  })
  it("renders quantity-tier quote and unavailable inventory without promising checkout", async () => {
    const result = await execute("tier_unavailable", scenario(query({ terms: [], attributes: {}, productIds: [fixture.products.kit.id], quantity: 3,
      maxBudget: { amount: "30", currency: "USD", scope: "total", operator: "lte" } }), {},
      { ...sales, regionId: fixture.regions.usd, currency: "USD" }))
    expect(result.reply).toContain("30 USD (tổng cho 3")
    expect(result.reply).toContain("không đủ số lượng")
    expect(result.reply).toContain("chưa là tổng giỏ hàng")
  })
  it("renders combined exact BM25 policy text and correlated source handoffs", async () => {
    const flow = scenario(query(), { policyQuery: "đổi trả" })
    const result = await execute("combined", flow)
    expect(result.reply).toContain("14 ngày")
    expect(result.reply).toContain("sản phẩm chưa sử dụng và còn nhãn")
    expect(result.citations.map((citation) => citation.passageId)).toContain("fixture-policy-return")
    expect(result.usage).toMatchObject({ modelCalls: 4, toolCalls: 3 })
    expect(flow.context.telemetry.events.filter((event) => event.stage === "handoff")).toHaveLength(4)
  })
  it("keeps partial coverage explicit with only selected actual policy passages", async () => {
    const flow = scenario(query(), { policyQuery: "đổi trả và hoàn tiền", answer: (evidence, passages) => {
      const selected = passages.filter((passage) => passage.passageId === "fixture-policy-return")
      const output = scriptedAdvice(evidence, selected); output.policy.status = "partial"
      return output
    } })
    const result = await execute("partial", flow)
    expect(result.reply).toContain("một phần")
    expect(result.reply).toContain("14 ngày")
    expect(result.citations).toHaveLength(1)
  })
  it("can abstain on policy despite retrieved sources without losing product advice", async () => {
    const flow = scenario(query(), { policyQuery: "đổi trả", answer: (evidence) => scriptedAdvice(evidence) })
    const result = await execute("combined_abstention", flow)
    expect(result.productIds).toEqual([fixture.products.shirt.id])
    expect(result.citations).toEqual([])
    expect(result.reply).toContain("Chưa có đủ nguồn")
    expect(flow.context.telemetry.events).toContainEqual(expect.objectContaining({ agent: "advisor", supportStatus: "insufficient", claimCount: 0 }))
    expect(flow.context.telemetry.events).toContainEqual(expect.objectContaining({ sender: "support", passageCount: expect.any(Number) }))
  })
  it("does not invent policy when default retrieval returns no source", async () => {
    const flow = scenario(query(), { policyQuery: "hạt nhân lượng tử" })
    const result = await execute("no_policy_source", flow)
    expect(result.reply).toContain("Chưa có đủ nguồn")
    expect(result.citations).toEqual([])
    expect(result.usage).toMatchObject({ modelCalls: 4, toolCalls: 3 })
  })
  it("keeps independent policy answers when product query has no matching variant", async () => {
    const result = await execute("no_product_policy_present", scenario(query({ attributes: { size: ["M"], color: ["Xanh"] } }), { policyQuery: "đổi trả" }))
    expect(result.productIds).toEqual([])
    expect(result.reply).toContain("nới điều kiện")
    expect(result.reply).toContain("14 ngày")
    expect(result.citations.length).toBeGreaterThan(0)
    expect(result.usage).toMatchObject({ modelCalls: 4, toolCalls: 2 })
  })
  it("rejects stale quote provenance with an otherwise real Medusa product ID", async () => {
    const flow = scenario(query(), { answer: (evidence) => {
      const output = scriptedAdvice(evidence)
      output.products[0].quoteRef = { ...output.products[0].quoteRef, version: "stale" }
      return output
    } })
    await expect(execute("stale_quote", flow)).rejects.toMatchObject({ code: "invalid_output" })
    expect(flow.context.telemetry.events.at(-1)).toMatchObject({ agent: "advisor", code: "invalid_output" })
  })
  it("rejects fabricated advantages and policy prose even with valid IDs/citations", async () => {
    const flow = scenario(query(), { policyQuery: "đổi trả", answer: (evidence, passages) => ({
      reply: "Áo chống nước, tốt nhất; đổi trả30ngày.", productIds: [evidence.facts[0].productId],
      citations: passages.map(({ passageId, sourceId, version }) => ({ passageId, sourceId, version })),
    }) })
    await expect(execute("forged_prose", flow)).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("rejects a no-match declaration while observed offers meet the active conditions", async () => {
    const flow = scenario(query(), { answer: (evidence) => ({ ...scriptedAdvice(evidence), status: "no-match", products: [] }) })
    await expect(execute("false_no_match", flow)).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("uses the latest filter turn and preserves prior quantity/budget without stale cards", async () => {
    const first = await execute("multi_first", scenario())
    const flow = scenario(query(), { state: first.nextState, quantity: null, update: { attributes: { color: ["Xanh"] } } })
    const second = await execute("multi_changed_color", flow, "Giữ size M, đổi sang xanh")
    expect(second.productIds).toEqual([])
    expect(second.nextState.conditions).toMatchObject({ quantity: 2, maxBudget: { amount: "500000", scope: "total" },
      attributes: { size: ["M"], color: ["Xanh"] } })
    expect(second.nextState.history).toHaveLength(4)
    expect(first.nextState.conditions?.attributes.color).toEqual(["do"])
  })
} })
