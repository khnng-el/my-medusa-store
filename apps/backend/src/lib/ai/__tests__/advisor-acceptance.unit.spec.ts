import { advise } from "../agents/advisor"
import { runMultiAgent } from "../orchestrator"
import type { ProductFact, ProductQuery, VariantQuote } from "../contracts"
import { context, jsonResponse, toolResponse, searchCall, quoteCall, route } from "./agent-test-utils"
import policies from "../fixtures/policies.json"

const fact: ProductFact = { productId: "p1", variantIds: ["v1"], title: "Áo nguồn demo",
  attributes: { color: "trắng", size: "M", material: null },
  evidence: { sourceId: "catalog_p1", version: "catalog_v1", observedAt: "2026-10-07T00:00:00.000Z", demo: true } }
const quote: VariantQuote = { productId: "p1", variantId: "v1", amount: "29.99", currency: "USD", quantity: 1,
  availability: "available", evidence: { ...fact.evidence, sourceId: "price_v1", version: "price_snapshot_1" } }
const conditions: ProductQuery = { terms: ["áo"], attributes: { color: ["trắng"] },
  maxBudget: { amount: "30", currency: "USD" }, productIds: [], limit: 5 }
const emptyPolicy = () => ({ version: "support-evidence-v1", status: "insufficient", claims: [] })
const product = () => ({ productId: "p1", variantId: "v1", factRef: fact.evidence, quoteRef: quote.evidence })
const decision = (patch: Record<string, unknown> = {}) => ({ version: "advisor-evidence-v1", mode: "recommend",
  status: "selected", products: [product()], policy: emptyPolicy(), ...patch })
const data = () => ({ facts: [structuredClone(fact)], quotes: [structuredClone(quote)] })
const policy = (status = "supported", text = policies.passages[0].text) => ({ version: "support-evidence-v1", status,
  claims: [{ text, citation: { passageId: policies.passages[0].passageId, sourceId: policies.passages[0].sourceId,
    version: policies.passages[0].version } }] })
const execute = (output: unknown = decision(), evidence = data(), input = conditions, passages = [] as typeof policies.passages,
  requested = false) => advise("Tư vấn áo", evidence, input, context([jsonResponse(output)]), passages, requested)

describe("Advisor evidence and rendered advice acceptance", () => {
  it("rejects invented attributes and policy prose even with valid product IDs and citations", async () => {
    await expect(execute({ reply: "Chống nước; đổi trả30ngày.", productIds: ["p1"], citations: [policy().claims[0].citation] },
      data(), conditions, [policies.passages[0]], true)).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("renders source attributes and total quote without permitting added advantages", async () => {
    const result = await execute()
    expect(result.productIds).toEqual(["p1"])
    expect(result.reply).toContain("Áo nguồn demo")
    expect(result.reply).toContain("color: trắng")
    expect(result.reply).toContain("material: chưa có dữ liệu")
    expect(result.reply).toContain("29.99 USD")
    expect(result.reply).toContain("tổng cho 1")
    expect(result.reply).not.toMatch(/chống nước|tốt nhất|30 ngày/i)
  })
  it("preserves null price and unknown stock as missing evidence", async () => {
    const evidence = data(); evidence.quotes[0].amount = null; evidence.quotes[0].availability = "unknown"
    const result = await execute(decision(), evidence, { ...conditions, maxBudget: null })
    expect(result.reply).toContain("Giá: chưa có dữ liệu")
    expect(result.reply).toContain("Tồn kho: chưa xác minh")
    expect(result.reply).not.toMatch(/0 USD|còn hàng/)
  })
  it("preserves real zero price and insufficient stock without promising purchase", async () => {
    const evidence = data(); evidence.quotes[0].amount = "0"; evidence.quotes[0].availability = "unavailable"
    const result = await execute(decision(), evidence)
    expect(result.reply).toContain("0 USD")
    expect(result.reply).toContain("không đủ số lượng")
  })
  it.each([
    ["unit", "lt", "29.99", false], ["unit", "lte", "29.99", true],
    ["total", "lt", "59.98", false], ["total", "lte", "59.98", true],
  ] as const)("enforces %s/%s budget with quote total and quantity", async (scope, operator, amount, accepted) => {
    const evidence = data(); evidence.quotes[0].amount = "59.98"; evidence.quotes[0].quantity = 2
    const work = execute(decision(), evidence, { ...conditions, quantity: 2, maxBudget: { scope, operator, amount, currency: "USD" } })
    if (accepted) { expect((await work).reply).toContain("59.98 USD (tổng cho 2") }
    else { await expect(work).rejects.toMatchObject({ code: "invalid_output" }) }
  })
  it.each(["factRef", "quoteRef"])("rejects stale %s provenance rather than matching ID alone", async (field) => {
    const selection = { ...product(), [field]: { ...product()[field as "factRef" | "quoteRef"], version: "stale" } }
    await expect(execute(decision({ products: [selection] }))).rejects.toMatchObject({ code: "invalid_output" })
  })
  it.each([
    { variantId: "foreign" }, { reply: "chống nước" }, { amount: "1" }, { attributes: { material: "cotton" } },
  ])("rejects invented variant or product selection fields %j", async (patch) => {
    await expect(execute(decision({ products: [{ ...product(), ...patch }] }))).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("rejects duplicate choices, free prose and incompatible statuses", async () => {
    for (const output of [decision({ products: [product(), product()] }), decision({ reply: "free prose" }),
      decision({ products: [] }), decision({ status: "insufficient" }), decision({ status: "no-match" })]) {
      await expect(execute(output)).rejects.toMatchObject({ code: "invalid_output" })
    }
  })
  it("cannot declare no-match while eligible product evidence exists", async () => {
    await expect(execute(decision({ status: "no-match", products: [] }))).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("renders a bounded follow-up for actual no-match and can abstain from choosing", async () => {
    const missing = await execute(decision({ status: "no-match", products: [] }), { facts: [], quotes: [] })
    expect(missing.productIds).toEqual([])
    expect(missing.reply).toContain("nới điều kiện")
    const abstain = await execute(decision({ status: "insufficient", products: [] }))
    expect(abstain.productIds).toEqual([])
    expect(abstain.reply).toContain("Chưa có đủ bằng chứng")
  })
  it("marks requested missing attributes unknown instead of inferring from title", async () => {
    const result = await execute(decision(), data(), { ...conditions, attributes: { waterproof: ["có"] } })
    expect(result.reply).toContain("waterproof: chưa có dữ liệu")
    expect(result.reply).toContain("chưa đủ dữ liệu đối chiếu")
  })
  it("rejects a definite attribute mismatch and requested-ID escape", async () => {
    await expect(execute(decision(), data(), { ...conditions, attributes: { color: ["đen"] } }))
      .rejects.toMatchObject({ code: "invalid_output" })
    const ctx = context([jsonResponse(decision())])
    await expect(advise("Tư vấn", data(), { ...conditions, productIds: ["other"] }, ctx)).rejects.toMatchObject({ code: "invalid_output" })
    expect(ctx.budget.summary().modelCalls).toBe(0)
  })
  it("validates duplicate/ambiguous evidence and currency/quantity before model", async () => {
    const invalid = [
      { facts: [fact, fact], quotes: [quote] }, { facts: [fact], quotes: [quote, quote] },
      { facts: [fact], quotes: [{ ...quote, currency: "VND" }] },
      { facts: [fact], quotes: [{ ...quote, quantity: 2 }] },
      { facts: [fact], quotes: [{ ...quote, variantId: "unobserved" }] },
    ]
    for (const evidence of invalid) {
      const ctx = context([jsonResponse(decision())])
      await expect(advise("Tư vấn", evidence, conditions, ctx)).rejects.toMatchObject({ code: "invalid_output" })
      expect(ctx.budget.summary().modelCalls).toBe(0)
    }
  })
  it("keeps the validated input snapshot isolated from model-time caller mutation", async () => {
    const evidence = data(), ctx = context()
    ctx.provider.complete = async () => { evidence.quotes[0].amount = "1"; evidence.facts[0].attributes.color = "đen"; return jsonResponse(decision()) }
    const result = await advise("Tư vấn", evidence, conditions, ctx)
    expect(result.reply).toContain("29.99 USD")
    expect(result.reply).toContain("color: trắng")
  })
  it("renders combined policy exact qualifiers and explicit partial coverage", async () => {
    const result = await execute(decision({ policy: policy("partial") }), data(), conditions, [policies.passages[0]], true)
    expect(result.reply).toContain(policies.passages[0].text)
    expect(result.reply).toContain("một phần")
    expect(result.citations).toEqual([policy().claims[0].citation])
    await expect(execute(decision({ policy: policy("supported", "Đổi trả30ngày") }), data(), conditions, [policies.passages[0]], true))
      .rejects.toMatchObject({ code: "invalid_output" })
  })
  it("allows combined policy abstention with retrieved sources and still chooses products", async () => {
    const result = await execute(decision(), data(), conditions, [policies.passages[0]], true)
    expect(result.productIds).toEqual(["p1"])
    expect(result.citations).toEqual([])
    expect(result.reply).toContain("Chưa có đủ nguồn")
  })
  it("denies unsolicited policy claims and arbitrary tool requests", async () => {
    await expect(execute(decision({ policy: policy() }), data(), conditions, [policies.passages[0]], false))
      .rejects.toMatchObject({ code: "invalid_output" })
    await expect(advise("Tư vấn", data(), conditions, context([toolResponse([searchCall])])))
      .rejects.toMatchObject({ code: "invalid_tool" })
  })
  it("keeps independent policy evidence even when product search has no results", async () => {
    const result = await execute(decision({ status: "no-match", products: [], policy: policy() }),
      { facts: [], quotes: [] }, conditions, [policies.passages[0]], true)
    expect(result.productIds).toEqual([])
    expect(result.citations).toEqual([policy().claims[0].citation])
    expect(result.reply).toContain("14 ngày")
  })
  it("keeps combined abstention through final Coordinator validation", async () => {
    const ctx = context()
    const facts = await ctx.catalog.search(route.conditionsUpdate, ctx.sales)
    const quotes = await ctx.commerce.quote(["fixture-variant-001-a"], ctx.sales, 1)
    const responses = [jsonResponse({ ...route, branch: "combined", policyQuery: "đổi trả" }),
      toolResponse([searchCall]), toolResponse([quoteCall]), jsonResponse(decision({ products: [{ productId: facts[0].productId,
        variantId: quotes[0].variantId, factRef: facts[0].evidence, quoteRef: quotes[0].evidence }] }))]
    const result = await runMultiAgent("Tư vấn áo và hãng vận tải?", context(responses))
    expect(result.productIds).toEqual(["fixture-product-001"])
    expect(result.citations).toEqual([])
    expect(result.usage).toMatchObject({ modelCalls: 4, toolCalls: 3 })
  })
  it("fails closed on public reply overflow instead of dropping source qualifiers", async () => {
    const longFact = { ...fact, attributes: Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`attribute${i}`, "x".repeat(128)])) }
    const long = policies.passages.slice(0, 2).map((p, i) => ({ ...p, text: `${i} ` + "x".repeat(1450) }))
    const claims = long.map((p) => ({ text: p.text, citation: { passageId: p.passageId, sourceId: p.sourceId, version: p.version } }))
    await expect(execute(decision({ policy: { version: "support-evidence-v1", status: "supported", claims } }),
      { facts: [longFact], quotes: [quote] }, { ...conditions, attributes: {} }, long, true))
      .rejects.toMatchObject({ code: "invalid_output" })
  })
  it("requires the exact quote observation time as well as source/version", async () => {
    await expect(execute(decision({ products: [{ ...product(), quoteRef: { ...quote.evidence,
      observedAt: "2026-10-06T00:00:00.000Z" } }] }))).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("does not select unknown-price offers under a confirmed budget", async () => {
    const evidence = data(); evidence.quotes[0].amount = null
    await expect(execute(decision(), evidence)).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("checks conflicting source versions and mixed demo offer identity before model", async () => {
    for (const reference of [{ ...quote.evidence, sourceId: fact.evidence.sourceId }, { ...quote.evidence, demo: false }]) {
      const ctx = context([jsonResponse(decision())])
      await expect(advise("Tư vấn", { facts: [fact], quotes: [{ ...quote, evidence: reference }] }, conditions, ctx))
        .rejects.toMatchObject({ code: "invalid_output" })
      expect(ctx.budget.summary().modelCalls).toBe(0)
    }
  })
  it("enforces the active result limit rather than only the public ten-card cap", async () => {
    const otherFact = { ...fact, productId: "p2", variantIds: ["v2"] }, otherQuote = { ...quote, productId: "p2", variantId: "v2" }
    await expect(execute(decision({ products: [product(), { ...product(), productId: "p2", variantId: "v2" }] }),
      { facts: [fact, otherFact], quotes: [quote, otherQuote] }, { ...conditions, limit: 1 }))
      .rejects.toMatchObject({ code: "invalid_output" })
  })
  it("validates trusted currency and input before spending a model attempt", async () => {
    const ctx = context([jsonResponse(decision())])
    await expect(advise("Tư vấn", data(), { ...conditions, maxBudget: { amount: "30", currency: "VND" } }, ctx))
      .rejects.toMatchObject({ code: "currency_mismatch" })
    await expect(advise("", data(), conditions, ctx)).rejects.toMatchObject({ code: "invalid_input" })
    expect(ctx.budget.summary().modelCalls).toBe(0)
  })
  it("records sanitized advice validation without leaking raw source text", async () => {
    const ctx = context([jsonResponse(decision())])
    await advise("private-user-message", data(), conditions, ctx)
    expect(ctx.telemetry.events).toContainEqual(expect.objectContaining({ stage: "validation", agent: "advisor",
      adviceStatus: "selected", selectionCount: 1 }))
    expect(JSON.stringify(ctx.telemetry.events)).not.toMatch(/private-user-message|Áo nguồn demo|price_snapshot_1/)
  })
})
