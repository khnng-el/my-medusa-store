import { ConversationStateSchema, ProductQuerySchema } from "../contracts"
import type { ProductQuery } from "../contracts"
import { coordinate } from "../agents/coordinator"
import { runProductTask } from "../agents/product"
import { runBaseline } from "../baseline"
import { runMultiAgent } from "../orchestrator"
import { validateChatResult } from "../validation"
import { withinBudget } from "../commerce-semantics"
import { context, jsonResponse, query, route, toolResponse, answer } from "./agent-test-utils"

const totalQuery = {
  terms: [], attributes: {}, productIds: ["fixture-product-002"], limit: 5, quantity: 2,
  maxBudget: { amount: "40.00", currency: "USD", operator: "lte", scope: "total" },
} as ProductQuery

describe("commerce semantics across routing, tools and validation", () => {
  it("compares a valid large unit budget without overflowing the amount schema at quantity100", () => {
    expect(withinBudget("999999999999", 100, { amount: "999999999999", currency: "USD" })).toBe(true)
  })
  it("compares catalog unit amounts to a total budget before expanding to a quote", () => {
    expect(withinBudget("20", 2, { amount: "30", currency: "USD", scope: "total" }, "unit")).toBe(false)
  })
  it.each(["lt", "lte"])("keeps unit-budget meaning for quantity2 with %s", async (operator) => {
    const ctx = context()
    const conditions = { ...totalQuery,
      maxBudget: { amount: "20.00", currency: "USD", operator, scope: "unit" },
    } as ProductQuery
    const facts = await ctx.catalog.search(conditions, ctx.sales)
    expect(facts.map((fact) => fact.productId)).toEqual(operator === "lt" ? [] : totalQuery.productIds)
    if (facts.length) {
      const quotes = await ctx.commerce.quote(["fixture-variant-002-a"], ctx.sales, 2)
      expect(validateChatResult({ ...answer, productIds: totalQuery.productIds }, facts, [], quotes, conditions).productIds)
        .toEqual(totalQuery.productIds)
    }
  })

  it("keeps quantity in B0 when a follow-up search omits it", async () => {
    const legacySearch = { ...query, attributes: { color: ["đen"] } }
    const ctx = context([toolResponse([{ id: "search_followup", name: "catalog_search", arguments: legacySearch }]),
      jsonResponse({ reply: "Chưa có quote demo.", productIds: [], citations: [] })])
    ctx.configurationId = "B0"
    ctx.state.conditions = { ...query, quantity: 2 }
    const result = await runBaseline("Đổi màu đen", ctx)
    expect(result.nextState.conditions?.quantity).toBe(2)
  })

  it.each(["lt", "lte"])("filters the total quantity threshold with %s", async (operator) => {
    const ctx = context()
    const facts = await ctx.catalog.search({ ...totalQuery,
      maxBudget: { ...totalQuery.maxBudget!, operator },
    } as ProductQuery, ctx.sales)
    expect(facts.map((fact) => fact.productId)).toEqual(operator === "lt" ? [] : ["fixture-product-002"])
  })

  it("excludes products whose unit price fits but quantity total exceeds the ceiling", async () => {
    const ctx = context()
    expect(await ctx.catalog.search({ ...totalQuery,
      maxBudget: { ...totalQuery.maxBudget!, amount: "39.9999" },
    }, ctx.sales)).toEqual([])
  })

  it.each(["lt", "lte"])("validates exact quote totals at the %s boundary", async (operator) => {
    const ctx = context()
    const facts = await ctx.catalog.getProducts(totalQuery.productIds, ctx.sales)
    const quotes = await ctx.commerce.quote(["fixture-variant-002-a"], ctx.sales, 2)
    const conditions = { ...totalQuery, maxBudget: { ...totalQuery.maxBudget!, operator } } as ProductQuery
    const result = { ...answer, productIds: totalQuery.productIds }
    const validate = () => validateChatResult(result, facts, [], quotes, conditions)
    if (operator === "lt") { expect(validate).toThrow("invalid_output") }
    else {
      expect(validate().productIds).toEqual(totalQuery.productIds)
      expect(quotes[0].availability).toBe("unavailable")
    }
  })

  it.each([
    { quantity: 1 }, { amount: null }, { amount: "40.0001" },
    { currency: "EUR" }, { variantId: "foreign_variant" },
  ])("rejects a quote that cannot support the confirmed budget/quantity/variant: %j", async (patch) => {
    const ctx = context()
    const facts = await ctx.catalog.getProducts(totalQuery.productIds, ctx.sales)
    const quotes = await ctx.commerce.quote(["fixture-variant-002-a"], ctx.sales, 2)
    expect(() => validateChatResult({ ...answer, productIds: totalQuery.productIds }, facts, [],
      [{ ...quotes[0], ...patch }], totalQuery)).toThrow("invalid_output")
  })

  it("keeps legacy JSON unchanged and requires quantity for an explicit total budget", () => {
    const legacy = { conditions: query, history: [] }
    expect(ConversationStateSchema.parse(legacy)).toEqual(legacy)
    const { quantity: _quantity, ...missing } = totalQuery
    expect(ProductQuerySchema.safeParse(missing).success).toBe(false)
    expect(ProductQuerySchema.safeParse(totalQuery).success).toBe(true)
    expect(ProductQuerySchema.safeParse({ ...totalQuery, quantity: 101 }).success).toBe(false)
    expect(ProductQuerySchema.safeParse({ ...totalQuery,
      maxBudget: { ...totalQuery.maxBudget!, scope: "cart" },
    }).success).toBe(false)
  })

  it("keeps trusted quantity and total budget when only color changes", async () => {
    const ctx = context([jsonResponse({ ...route, quantity: null,
      conditionsUpdate: { attributes: { color: ["đen"] } },
    })])
    ctx.state.conditions = { ...totalQuery, terms: ["áo thun"], productIds: [] }
    const before = structuredClone(ctx.state)
    const plan = await coordinate("Đổi sang đen", ctx)
    expect(plan.quantity).toBe(2)
    expect(plan.conditions).toEqual({ ...before.conditions, attributes: { color: ["đen"] } })
    expect(ctx.state).toEqual(before)
  })

  it("resets quantity to one only when starting a new search", async () => {
    const ctx = context([jsonResponse({ ...route, quantity: null, resetConditions: true,
      conditionsUpdate: { terms: ["túi"] },
    })])
    ctx.state.conditions = totalQuery
    const plan = await coordinate("Tìm mới túi", ctx)
    expect(plan.quantity).toBe(1)
    expect(plan.conditions?.maxBudget).toBeNull()
  })

  it("retains quantity through a clarification before product terms are known", async () => {
    const ctx = context([jsonResponse({ ...route, branch: "clarify", quantity: 2,
      conditionsUpdate: {}, clarification: "Bạn muốn hai chiếc sản phẩm nào?",
    })])
    const result = await runMultiAgent("Tôi muốn hai chiếc", ctx)
    expect(result.nextState.conditions).toMatchObject({ terms: [], quantity: 2 })
    expect(result.usage).toMatchObject({ modelCalls: 1, toolCalls: 0 })
  })

  it("does not allow a policy branch to change trusted quantity", async () => {
    const ctx = context([jsonResponse({ ...route, branch: "policy", policyQuery: "đổi trả",
      conditionsUpdate: {}, quantity: 3,
    })])
    ctx.state.conditions = totalQuery
    await expect(coordinate("Đổi trả thế nào?", ctx)).rejects.toMatchObject({ code: "invalid_output" })
    expect(ctx.state.conditions).toEqual(totalQuery)
  })

  it("rejects a Product plan with inconsistent query/quote quantity before the model", async () => {
    const ctx = context([jsonResponse({ done: true })])
    await expect(runProductTask({ branch: "product", conditions: totalQuery, quantity: 1,
      policyQuery: null, clarification: null,
    }, ctx)).rejects.toMatchObject({ code: "invalid_input" })
    expect(ctx.budget.summary().modelCalls).toBe(0)
  })

  it("uses the same total-budget semantics in B0 and B1 and persists quantity", async () => {
    const search = { id: "search_total", name: "catalog_search", arguments: totalQuery }
    const quote = { id: "quote_total", name: "commerce_quote",
      arguments: { variantIds: ["fixture-variant-002-a"], quantity: 2 } }
    const final = { ...answer, productIds: totalQuery.productIds,
      reply: "Demo: hai chiếc tổng40USD, hiện không khả dụng." }
    const { quantity: _quantity, ...patch } = totalQuery
    for (const configurationId of ["B0", "B1"] as const) {
      const responses = [toolResponse([search]), toolResponse([quote]), jsonResponse(final)]
      if (configurationId === "B1") {
        const seed = context(), facts = await seed.catalog.search(totalQuery, seed.sales)
        const quotes = await seed.commerce.quote(["fixture-variant-002-a"], seed.sales, 2)
        responses[2] = jsonResponse({ version: "advisor-evidence-v1", mode: "recommend", status: "selected",
          products: [{ productId: facts[0].productId, variantId: quotes[0].variantId, factRef: facts[0].evidence, quoteRef: quotes[0].evidence }],
          policy: { version: "support-evidence-v1", status: "insufficient", claims: [] } })
        responses.unshift(jsonResponse({ ...route, quantity: 2, conditionsUpdate: patch }))
      }
      const ctx = context(responses)
      ctx.configurationId = configurationId
      const result = await (configurationId === "B0" ? runBaseline : runMultiAgent)("Hai chiếc tổng tối đa40USD", ctx)
      expect(result.nextState.conditions).toEqual(totalQuery)
      expect(result.productIds).toEqual(totalQuery.productIds)
    }
  })

  it("prevents B0 from quoting a different quantity than the confirmed query", async () => {
    const ctx = context([toolResponse([{ id: "search_total", name: "catalog_search", arguments: totalQuery }]),
      toolResponse([{ id: "quote_wrong", name: "commerce_quote",
        arguments: { variantIds: ["fixture-variant-002-a"], quantity: 1 } }]), jsonResponse(answer)])
    ctx.configurationId = "B0"
    await expect(runBaseline("Hai chiếc tổng40USD", ctx)).rejects.toMatchObject({ code: "invalid_input" })
    expect(ctx.telemetry.events.filter((event) => event.tool === "commerce_quote" && event.status === "ok")).toHaveLength(0)
  })
})
