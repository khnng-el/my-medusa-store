import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { IInventoryService, IProductModuleService, ISalesChannelModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { adapterFixtures } from "./adapter-fixtures"
import { ProductQuery, SalesContext } from "../../src/lib/ai/contracts"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
jest.setTimeout(120000)

medusaIntegrationTestRunner({ dbName, inApp: true, testSuite: ({ getContainer }) => {
  let fixture: Awaited<ReturnType<typeof adapterFixtures>>
  let sales: SalesContext
  const adapters = () => ({
    catalog: new (require("../../src/lib/ai/adapters/medusa-catalog").MedusaCatalog)(getContainer()),
    commerce: new (require("../../src/lib/ai/adapters/medusa-commerce").MedusaCommerce)(getContainer()),
  })
  const query = (patch: Partial<ProductQuery> = {}): ProductQuery => ({
    terms: [], attributes: {}, maxBudget: null, productIds: [], limit: 20, ...patch,
  })
  beforeAll(async () => {
    fixture = await adapterFixtures(getContainer())
    sales = { regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" }
  })

  it("reuses the marked test fixture without duplicating catalog", async () => {
    const second = await adapterFixtures(getContainer())
    expect(second.variants).toEqual(fixture.variants)
    const products = getContainer().resolve<IProductModuleService>(Modules.PRODUCT)
    expect((await products.listProducts()).length).toBe(5)
  })

  it("returns only published products in the sales channel, including lookups by ID", async () => {
    const { catalog } = adapters()
    const facts = await catalog.search(query(), sales)
    expect(facts.map((f) => f.productId).sort()).toEqual([fixture.products.shirt.id, fixture.products.free.id, fixture.products.kit.id].sort())
    expect(await catalog.getProducts([fixture.products.foreign.id, fixture.products.draft.id, "prod_missing"], sales)).toEqual([])
    expect(await catalog.getProducts([], sales)).toEqual([])
  })

  it("rechecks product scope for quote IDs instead of trusting caller IDs", async () => {
    expect(await adapters().commerce.quote([fixture.variants.foreign, fixture.variants.draft, "variant_missing"], sales, 1)).toEqual([])
    expect(await adapters().commerce.quote([], sales, 1)).toEqual([])
  })

  it("supports accent-insensitive text and filters attributes on the same variant", async () => {
    const { catalog } = adapters()
    const facts = await catalog.search(query({ terms: ["ao", "cotton"], attributes: { size: ["M"], color: ["do"] } }), sales)
    expect(facts).toHaveLength(1)
    expect(facts[0]).toMatchObject({ productId: fixture.products.shirt.id, variantIds: [fixture.variants.m], attributes: { size: "M", color: "Đỏ" } })
    expect(await catalog.search(query({ attributes: { size: ["M"], color: ["Xanh"] } }), sales)).toEqual([])
    expect(await catalog.search(query({ attributes: { invented: ["yes"] } }), sales)).toEqual([])
  })

  it.each([
    ["USD", "usd", 3, "37.02"], ["VND", "vnd", 2, "500000"], ["KWD", "kwd", 3, "3.702"],
  ])("preserves major-unit %s prices and computes exact quantity totals", async (currency, region, quantity, want) => {
    const context = { ...sales, currency, regionId: fixture.regions[region] }
    const quotes = await adapters().commerce.quote([fixture.variants.m], context, quantity)
    expect(quotes[0]).toMatchObject({ variantId: fixture.variants.m, currency, quantity, amount: want, availability: "available", evidence: { demo: true } })
  })

  it("selects region-specific prices rather than only filtering by currency", async () => {
    const quotes = await adapters().commerce.quote([fixture.variants.m], { ...sales, regionId: fixture.regions.other }, 1)
    expect(quotes[0].amount).toBe("275000")
  })

  it("passes quantity to Medusa tier pricing before multiplying the unit amount", async () => {
    const context = { ...sales, regionId: fixture.regions.usd, currency: "USD" }
    expect((await adapters().commerce.quote([fixture.variants.kit], context, 2))[0].amount).toBe("30")
    expect((await adapters().commerce.quote([fixture.variants.kit], context, 3))[0].amount).toBe("30")
    expect(await adapters().catalog.search(query({ productIds: [fixture.products.kit.id], quantity: 3,
      maxBudget: { amount: "30", currency: "USD", scope: "total", operator: "lte" } }), context)).toHaveLength(1)
  })

  it.each([
    ["unit", "lt", 1, "250000", 0], ["unit", "lte", 1, "250000", 1],
    ["total", "lt", 2, "500000", 0], ["total", "lte", 2, "500000", 1],
    ["unit", "lte", 2, "250000", 1],
  ] as const)("enforces budget %s/%s for quantity%s", async (scope, operator, quantity, amount, count) => {
    const facts = await adapters().catalog.search(query({ productIds: [fixture.products.shirt.id], attributes: { size: ["M"] },
      quantity, maxBudget: { amount, currency: "VND", scope, operator } }), sales)
    expect(facts).toHaveLength(count)
    if (count) { expect(facts[0].variantIds).toEqual([fixture.variants.m]) }
  })

  it("preserves null price, real zero price and untracked inventory", async () => {
    const { commerce, catalog } = adapters()
    expect((await commerce.quote([fixture.variants.free], sales, 1))[0]).toMatchObject({ amount: null, availability: "unknown" })
    const usd = { ...sales, regionId: fixture.regions.usd, currency: "USD" }
    expect((await commerce.quote([fixture.variants.free], usd, 1))[0]).toMatchObject({ amount: "0", availability: "unknown" })
    expect(await catalog.search(query({ productIds: [fixture.products.free.id], maxBudget: { amount: "999999", currency: "VND" } }), sales)).toEqual([])
    expect(await catalog.getProducts([fixture.products.free.id], sales)).toHaveLength(1)
  })

  it("accounts for reservations, required inventory units and channel-linked locations", async () => {
    const { commerce } = adapters()
    expect((await commerce.quote([fixture.variants.kit], sales, 2))[0].availability).toBe("available")
    expect((await commerce.quote([fixture.variants.kit], sales, 3))[0].availability).toBe("unavailable")
    const inventory = getContainer().resolve<IInventoryService>(Modules.INVENTORY)
    await inventory.createReservationItems({ inventory_item_id: fixture.kitItemB, location_id: fixture.location, quantity: 9 })
    expect((await commerce.quote([fixture.variants.kit], sales, 2))[0].availability).toBe("unavailable")
    expect((await commerce.quote([fixture.variants.l], sales, 1))[0].availability).toBe("unavailable")
  })

  it("does not claim in-stock availability just because backorders are allowed", async () => {
    const products = getContainer().resolve<IProductModuleService>(Modules.PRODUCT)
    await products.updateProductVariants(fixture.variants.l, { allow_backorder: true })
    expect((await adapters().commerce.quote([fixture.variants.l], sales, 1))[0].availability).toBe("unknown")
  })

  it("rejects invalid region/channel/currency/quantity and malformed queries", async () => {
    const { catalog, commerce } = adapters()
    for (const patch of [{ regionId: "reg_missing" }, { salesChannelId: "sc_missing" }]) {
      await expect(catalog.search(query(), { ...sales, ...patch })).rejects.toMatchObject({ code: "invalid_input" })
    }
    await expect(commerce.quote([fixture.variants.m], { ...sales, currency: "USD" }, 1)).rejects.toMatchObject({ code: "currency_mismatch" })
    await expect(catalog.search(query({ maxBudget: { amount: "1", currency: "USD" } }), sales)).rejects.toMatchObject({ code: "currency_mismatch" })
    await expect(commerce.quote([fixture.variants.m], sales, 0)).rejects.toMatchObject({ code: "invalid_input" })
    await expect(catalog.search(query({ limit: 21 }), sales)).rejects.toMatchObject({ code: "invalid_input" })
  })

  it("rejects a disabled channel on every call", async () => {
    const { catalog, commerce } = adapters()
    await catalog.getProducts([fixture.products.shirt.id], sales)
    await getContainer().resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
      .updateSalesChannels(fixture.channels.main, { is_disabled: true })
    await expect(catalog.getProducts([fixture.products.shirt.id], sales)).rejects.toMatchObject({ code: "invalid_input" })
    await expect(commerce.quote([fixture.variants.m], sales, 1)).rejects.toMatchObject({ code: "invalid_input" })
  })

  it("reflects updated/deleted products and versions without stale adapter caches", async () => {
    const { catalog, commerce } = adapters()
    const old = (await catalog.getProducts([fixture.products.shirt.id], sales))[0]
    const products = getContainer().resolve<IProductModuleService>(Modules.PRODUCT)
    await products.updateProducts(fixture.products.shirt.id, { title: "Áo mới" })
    const changed = (await catalog.getProducts([fixture.products.shirt.id], sales))[0]
    expect(changed.title).toBe("Áo mới")
    expect(changed.evidence.version).not.toBe(old.evidence.version)
    await products.softDeleteProducts([fixture.products.shirt.id])
    expect(await catalog.getProducts([fixture.products.shirt.id], sales)).toEqual([])
    expect(await commerce.quote([fixture.variants.m], sales, 1)).toEqual([])
  })

  it("bounds output count and preserves requested quote ordering", async () => {
    expect(await adapters().catalog.search(query({ limit: 1 }), sales)).toHaveLength(1)
    const quotes = await adapters().commerce.quote([fixture.variants.l, fixture.variants.m], sales, 1)
    expect(quotes.map((q) => q.variantId)).toEqual([fixture.variants.l, fixture.variants.m])
  })
} })
