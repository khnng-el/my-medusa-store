import type { CatalogProvider, ProductFact, ProductQuery } from "../../ai/contracts"
import { RagCatalog } from "../rag-catalog"

const sales = { regionId: "reg_1", salesChannelId: "sc_1", currency: "USD" }
const fact = (productId: string): ProductFact => ({ productId, variantIds: [`${productId}_v`], title: productId, attributes: {},
  evidence: { sourceId: "s", version: "v", observedAt: "2026-01-01T00:00:00.000Z", demo: false } })
const base: ProductQuery = { terms: [], attributes: {}, maxBudget: null, productIds: [], limit: 5 }

function setup(hits: string[], medusaKeeps: (id: string) => boolean = () => true,
  attributes: Record<string, Record<string, string>> = {}) {
  const calls: { retrieve: Array<{ q: string; filter: unknown }>; medusa: ProductQuery[] } = { retrieve: [], medusa: [] }
  const medusa: CatalogProvider = {
    search: async (q) => { calls.medusa.push(q)
      return q.productIds.filter(medusaKeeps).sort().map((id) => ({ ...fact(id), attributes: attributes[id] ?? {} })) },
    getProducts: async (ids) => ids.map(fact),
  }
  const retriever = { retrieve: async (q: string, o: { filter?: unknown }) => { calls.retrieve.push({ q, filter: o.filter }); return hits.map((h) => ({ handle: h })) } }
  const resolve = async (handles: string[]) => new Map(handles.filter((h) => h !== "p-missing").map((h) => [h, `prod_${h.slice(2)}`]))
  return { catalog: new RagCatalog(medusa, retriever, resolve), calls }
}

describe("RAG-backed catalog provider", () => {
  it("retrieves candidates semantically, lets Medusa filter them and keeps the retrieval order", async () => {
    const { catalog, calls } = setup(["p-c", "p-a", "p-missing", "p-b"], (id) => id !== "prod_b")
    const facts = await catalog.search({ ...base, terms: ["ví da"], attributes: { color: ["đen"], category: ["túi"] },
      maxBudget: { amount: "50", currency: "USD", operator: "lte", scope: "unit" } }, sales)
    expect(facts.map((f) => f.productId)).toEqual(["prod_c", "prod_a"])
    expect(calls.retrieve[0]).toEqual({ q: "ví da đen", filter: { category: "túi", maxPriceUsd: 50 } })
    expect(calls.medusa[0]).toMatchObject({ terms: [], attributes: { category: ["túi"] }, productIds: ["prod_c", "prod_a", "prod_b"] })
    expect(calls.medusa[0].maxBudget).toMatchObject({ amount: "50" })
  })

  it("drops a known other colour or pattern before the limit and keeps unknown values (vi-traits-v1)", async () => {
    const { catalog } = setup(["p-a", "p-b", "p-c", "p-d"], () => true, {
      prod_a: { pattern: "trơn" }, prod_b: { pattern: "kẻ caro", color: "đỏ" }, prod_c: {}, prod_d: { pattern: "kẻ caro", color: "xanh navy" } })
    const facts = await catalog.search({ ...base, limit: 2, terms: ["áo sơ mi"], attributes: { pattern: ["kẻ caro"], color: ["xanh"] } }, sales)
    expect(facts.map((f) => f.productId)).toEqual(["prod_c", "prod_d"])
  })

  it("puts products labelled for the occasion named in the terms first", async () => {
    const { catalog } = setup(["p-a", "p-b", "p-c"], () => true, {
      prod_a: { usage: "thường ngày" }, prod_b: { usage: "công sở" }, prod_c: { usage: "công sở" } })
    const facts = await catalog.search({ ...base, terms: ["quần tây nam", "công sở"] }, sales)
    expect(facts.map((f) => f.productId)).toEqual(["prod_b", "prod_c", "prod_a"])
    const plain = await catalog.search({ ...base, terms: ["quần tây nam"] }, sales)
    expect(plain.map((f) => f.productId)).toEqual(["prod_a", "prod_b", "prod_c"])
  })

  it("passes explicit product ids straight to Medusa and searches each alternative separately", async () => {
    const direct = setup([])
    await direct.catalog.search({ ...base, productIds: ["prod_x"] }, sales)
    expect(direct.calls.retrieve).toEqual([])
    const two = setup(["p-a", "p-b"])
    await two.catalog.search({ ...base, alternatives: [{ terms: ["túi"], attributes: {} }, { terms: ["balo"], attributes: {} }] }, sales)
    expect(two.calls.retrieve.map((r) => r.q)).toEqual(["túi", "balo"])
  })

  it("sends gender and dress-or-skirt words as hard filters, from terms or attribute values", async () => {
    const { catalog, calls } = setup(["p-a"])
    await catalog.search({ ...base, terms: ["đầm"], attributes: { color: ["đen"], gender: ["nữ"] } }, sales)
    await catalog.search({ ...base, terms: ["áo sơ mi nam"], attributes: {} }, sales)
    expect(calls.retrieve.map((r) => r.filter)).toEqual([
      { category: undefined, maxPriceUsd: undefined, audience: "nu", subcategories: ["dam"] },
      { category: undefined, maxPriceUsd: undefined, audience: "nam", subcategories: ["ao-so-mi"] }])
  })

  it("does not send a total budget or an unknown category to the retriever and respects the limit", async () => {
    const { catalog, calls } = setup(["p-a", "p-b", "p-c"])
    const facts = await catalog.search({ ...base, limit: 2, quantity: 2, terms: ["áo"], attributes: { category: ["khác"] },
      maxBudget: { amount: "50", currency: "USD", operator: "lte", scope: "total" } }, sales)
    expect(calls.retrieve[0].filter).toEqual({ category: undefined, maxPriceUsd: undefined,
      subcategories: ["ao-thun", "ao-so-mi", "ao-kieu", "ao-khoac-ao-ni"] })
    expect(facts).toHaveLength(2)
    await expect(catalog.search({ ...base, limit: 99 } as ProductQuery, sales)).rejects.toMatchObject({ code: "invalid_input" })
  })
})
