import { FixtureCatalog } from "../adapters/fixture-catalog"
import { FixtureCommerce } from "../adapters/fixture-commerce"
import { FixtureKnowledge } from "../adapters/fixture-knowledge"
import { FixtureDatasetSchema, FixturePoliciesSchema } from "../contracts"
import products from "../fixtures/products.json"
import policies from "../fixtures/policies.json"

const sales = { regionId: "fixture-region", salesChannelId: "fixture-channel", currency: "USD" }
const query = { terms: [], attributes: {}, maxBudget: null, productIds: [], limit: 20 }

describe("fixture providers use scoped, deterministic evidence", () => {
  const catalog = new FixtureCatalog()
  const commerce = new FixtureCommerce()
  const knowledge = new FixtureKnowledge()

  it("loads demo-only fixtures with unique references and versioned sources", () => {
    const dataset = FixtureDatasetSchema.parse(products)
    expect(dataset.products).toHaveLength(24)
    expect(FixturePoliciesSchema.parse(policies).passages).toHaveLength(10)
  })

  it("includes both budget boundaries while excluding above-budget and missing-price products", async () => {
    const facts = await catalog.search({
      ...query, productIds: ["fixture-product-001", "fixture-product-004", "fixture-product-007", "fixture-product-008"],
      maxBudget: { amount: "30.00", currency: "USD" },
    }, sales)
    expect(facts.map((fact) => fact.productId)).toEqual(["fixture-product-001", "fixture-product-007"])
    await expect(catalog.search({
      ...query, maxBudget: { amount: "30", currency: "EUR" },
    }, sales)).rejects.toMatchObject({ code: "currency_mismatch" })
  })

  it("normalizes Vietnamese search but applies all attribute constraints without guessing null values", async () => {
    const found = await catalog.search({
      ...query, terms: ["ao thun"], attributes: { color: ["trắng"] },
    }, sales)
    expect(found.map((fact) => fact.productId)).toEqual(["fixture-product-001"])
    expect(await catalog.search({ ...query, attributes: { nonexistent: ["yes"] } }, sales)).toEqual([])
    expect(await catalog.search({ ...query, attributes: { constructor: ["yes"] } }, sales)).toEqual([])
    const facts = await catalog.getProducts(["fixture-product-003"], sales)
    expect(facts[0].attributes.material).toBeNull()
    expect(await catalog.search({
      ...query, productIds: ["fixture-product-003"], attributes: { material: ["cotton"] },
    }, sales)).toEqual([])
  })

  it("honors region/channel/currency and only returns variants available in that scope", async () => {
    expect(await catalog.getProducts(["fixture-product-006"], sales)).toEqual([])
    expect(await commerce.quote(["fixture-variant-006-a"], sales, 1)).toEqual([])
    expect(await commerce.quote(["fixture-variant-001-a"], { ...sales, currency: "EUR" }, 1)).toEqual([])
    const outlet = await commerce.quote(["fixture-variant-005-a"], {
      ...sales, salesChannelId: "fixture-channel-outlet",
    }, 1)
    expect(outlet[0].amount).toBe("15.00")
    const regular = await commerce.quote(["fixture-variant-005-a"], sales, 1)
    expect(regular[0].amount).toBe("35.00")
  })

  it("quotes the requested quantity exactly and distinguishes zero, missing and insufficient stock", async () => {
    const quotes = await commerce.quote([
      "fixture-variant-001-a", "fixture-variant-002-a", "fixture-variant-003-a", "fixture-variant-004-a",
    ], sales, 3)
    expect(quotes.map((q) => [q.variantId, q.availability, q.amount])).toEqual([
      ["fixture-variant-001-a", "unavailable", "89.97"],
      ["fixture-variant-002-a", "unavailable", "60.00"],
      ["fixture-variant-003-a", "unknown", "54.00"],
      ["fixture-variant-004-a", "available", null],
    ])
    expect(await commerce.quote(["unknown-variant"], sales, 1)).toEqual([])
    await expect(commerce.quote(["fixture-variant-001-a"], sales, 0)).rejects.toThrow()
  })

  it("limits results deterministically, returns no fabricated IDs and isolates returned objects", async () => {
    const first = await catalog.search({ ...query, limit: 1 }, sales)
    expect(first[0].productId).toBe("fixture-product-001")
    expect(first[0].variantIds).toEqual(["fixture-variant-001-a", "fixture-variant-001-b"])
    first[0].attributes.color = "altered"
    expect((await catalog.getProducts(["fixture-product-001"], sales))[0].attributes.color).toBe("trắng")
    expect(await catalog.getProducts(["unknown-product"], sales)).toEqual([])
  })

  it("retrieves policy evidence with sources and returns empty for no relevant passage", async () => {
    const results = await knowledge.retrieve("đổi trả", 1)
    expect(results[0]).toMatchObject({
      passageId: "fixture-policy-return", sourceId: "fixture-policy", version: "p01-policies-v1", demo: true,
    })
    expect(await knowledge.retrieve("hạt nhân lượng tử", 3)).toEqual([])
    await expect(knowledge.retrieve("giao hàng", 0)).rejects.toThrow()
  })
})
