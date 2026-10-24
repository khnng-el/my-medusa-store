import { FixtureCatalog } from "../adapters/fixture-catalog"
import { mergeConditions } from "../agent-contracts"
import { ProductQuerySchema, queryBranches } from "../contracts"
import { eligible } from "../advisor-grounding"
import { attributeMatches } from "../adapters/fixture-common"

const sales = { regionId: "fixture-region", salesChannelId: "fixture-channel", currency: "USD" }
const base = { terms: [], attributes: {}, maxBudget: null, productIds: [], limit: 20 }

describe("D2: a query may carry alternatives, a product matches when any alternative matches", () => {
  const catalog = new FixtureCatalog()

  it("returns the union of two product searches, deduplicated and sorted", async () => {
    const one = await catalog.search({ ...base, terms: ["ao thun"] }, sales)
    const two = await catalog.search({ ...base, terms: ["quan jeans"] }, sales)
    const both = await catalog.search({ ...base, alternatives: [{ terms: ["ao thun"], attributes: {} },
      { terms: ["quan jeans"], attributes: {} }] }, sales)
    expect(both.map((fact) => fact.productId)).toEqual(
      [...new Set([...one, ...two].map((fact) => fact.productId))].sort())
    expect(two.length).toBeGreaterThan(0)
  })

  it("shares common terms, attributes and limit across alternatives", async () => {
    const found = await catalog.search({ ...base, limit: 1,
      alternatives: [{ terms: ["ao thun"], attributes: {} }, { terms: ["quan jeans"], attributes: {} }] }, sales)
    expect(found).toHaveLength(1)
    const white = await catalog.search({ ...base, attributes: { color: ["trắng"] },
      alternatives: [{ terms: ["ao thun"], attributes: {} }, { terms: ["quan jeans"], attributes: {} }] }, sales)
    expect(white.map((fact) => fact.productId)).toEqual(["fixture-product-001"])
  })

  it("keeps queries without alternatives unchanged and rejects empty or oversized alternatives", () => {
    expect(queryBranches(ProductQuerySchema.parse(base))).toEqual([{ terms: [], attributes: {} }])
    for (const alternatives of [[], [{ terms: [], attributes: {} }], Array(4).fill({ terms: ["a"], attributes: {} }),
      [{ terms: ["a"], attributes: { constructor: ["x"] } }]]) {
      expect(ProductQuerySchema.safeParse({ ...base, alternatives }).success).toBe(false)
    }
  })

  it("merges alternatives from the coordinator update, keeps them across turns, and clears them with an empty list", () => {
    const first = mergeConditions(null, { alternatives: [{ terms: ["ao thun"], attributes: {} },
      { terms: ["quan jeans"], attributes: {} }] }, false)!
    expect(first.alternatives).toHaveLength(2)
    expect(mergeConditions(first, { maxBudget: { amount: "50", currency: "USD", scope: "unit" } }, false)!.alternatives).toHaveLength(2)
    expect("alternatives" in mergeConditions(first, { alternatives: [], terms: ["x"] }, false)!).toBe(false)
    expect(mergeConditions(first, {}, true)).toBeNull()
  })

  it("treats a fact as eligible when any alternative's attributes fit", () => {
    const query = ProductQuerySchema.parse({ ...base, alternatives: [
      { terms: ["a"], attributes: { color: ["đen"] } }, { terms: ["b"], attributes: { color: ["trắng"] } }] })
    const fact = { productId: "p", variantIds: ["v"], title: "t", attributes: { color: "trắng" },
      evidence: { sourceId: "s", version: "v", observedAt: "2026-01-01T00:00:00.000Z", demo: true } }
    const quote = { productId: "p", variantId: "v", amount: "10", currency: "USD", quantity: 1,
      availability: "available" as const, evidence: fact.evidence }
    expect(eligible(fact, quote, query)).toBe(true)
    expect(eligible({ ...fact, attributes: { color: "đỏ" } }, quote, query)).toBe(false)
  })

  it("lets a general value match a more specific one, never the reverse", () => {
    expect(attributeMatches("xanh", "xanh navy")).toBe(true)
    expect(attributeMatches("Xanh dương", "xanh duong")).toBe(true)
    for (const [wanted, actual] of [["xanh navy", "xanh"], ["x", "xl"], ["xan", "xanh navy"], ["", "đen"]]) {
      expect(attributeMatches(wanted, actual)).toBe(false)
    }
  })
})

import { CoordinatorOutputSchema, normalizeCoordinatorOutput } from "../agent-contracts"

describe("null placeholders for optional update fields mean no change", () => {
  const plan = { branch: "product", resetConditions: false, quantity: null, policyQuery: null, clarification: null }
  it("accepts the nulls seen in the live pilot but keeps maxBudget:null as removal", () => {
    const raw = { ...plan, conditionsUpdate: { terms: ["áo"], attributes: null, alternatives: [], productIds: null, limit: null, maxBudget: null } }
    expect(CoordinatorOutputSchema.safeParse(raw).success).toBe(false)
    const parsed = CoordinatorOutputSchema.parse(normalizeCoordinatorOutput(raw))
    expect(parsed.conditionsUpdate).toEqual({ terms: ["áo"], alternatives: [], maxBudget: null })
    const policy = CoordinatorOutputSchema.parse(normalizeCoordinatorOutput({ ...plan, branch: "policy",
      conditionsUpdate: null, resetConditions: null, policyQuery: "đổi trả?" }))
    expect(policy.conditionsUpdate).toEqual({})
    expect(policy.resetConditions).toBe(false)
  })
  it("treats every null as a placeholder on a policy turn (live UI 24/10: all-null update incl. maxBudget)", () => {
    const allNull = { terms: null, attributes: null, alternatives: null, maxBudget: null, productIds: null, limit: null }
    const policy = CoordinatorOutputSchema.parse(normalizeCoordinatorOutput({ ...plan, branch: "policy",
      conditionsUpdate: allNull, policyQuery: "chính sách đổi trả thế nào" }))
    expect(policy.conditionsUpdate).toEqual({})
    expect(CoordinatorOutputSchema.safeParse(normalizeCoordinatorOutput({ ...plan, branch: "policy",
      conditionsUpdate: { terms: ["áo"] }, policyQuery: "đổi trả?" })).success).toBe(false)
  })
  it("still rejects unknown keys and non-null wrong types", () => {
    expect(CoordinatorOutputSchema.safeParse(normalizeCoordinatorOutput({ ...plan, conditionsUpdate: { limit: "5" } })).success).toBe(false)
    expect(CoordinatorOutputSchema.safeParse(normalizeCoordinatorOutput({ ...plan, conditionsUpdate: { foo: null } })).success).toBe(false)
    expect(normalizeCoordinatorOutput("x")).toBe("x")
  })
})
