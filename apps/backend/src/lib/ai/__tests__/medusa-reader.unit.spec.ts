import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { MedusaCatalog } from "../adapters/medusa-catalog"
import { readMedusa } from "../adapters/medusa-common"
import { AiError } from "../errors"

const sales = { regionId: "reg_test", salesChannelId: "sc_test", currency: "VND" }
const search = { terms: ["target"], attributes: {}, maxBudget: null, productIds: [], limit: 1 }
const rows = (count: number) => Array.from({ length: count }, (_, i) => ({
  id: `prod_${String(i).padStart(3, "0")}`, title: "Other", description: null, metadata: {},
  variants: [{ id: `variant_${i}`, options: [], manage_inventory: false, allow_backorder: false, calculated_price: null }],
}))

// Only the slow Medusa query/service boundary is replaced; reader/filter/schema/error logic stays real.
function containerFor(products: ReturnType<typeof rows>, allowed: Set<string>) {
  let candidateReads = 0
  const graph = async (request: any) => {
    if (request.entity === "product_sales_channel") {
      if (request.filters.sales_channel_id !== sales.salesChannelId) { throw new Error("Wrong channel") }
      return { data: request.filters.product_id.filter((id: string) => allowed.has(id)).map((id: string) => ({ product_id: id })) }
    }
    if (request.entity !== "product" || request.filters.status !== "published") { throw new Error("Wrong product scope") }
    const selected = products.filter((p) => !request.filters.id || request.filters.id.includes(p.id))
    const start = request.pagination.skip ?? 0
    const data = selected.slice(start, start + request.pagination.take)
    if (request.fields.length === 1) { candidateReads++; return { data: data.map((p) => ({ id: p.id })) } }
    return { data }
  }
  const container = { resolve: (name: string) => {
    if (name === ContainerRegistrationKeys.QUERY) { return { graph } }
    if (name === Modules.REGION) { return { listRegions: async () => [{ id: sales.regionId, currency_code: "vnd" }] } }
    if (name === Modules.SALES_CHANNEL) { return { listSalesChannels: async () => [{ id: sales.salesChannelId, is_disabled: false }] } }
    throw new Error("Unexpected dependency")
  } } as unknown as MedusaContainer
  return { container, candidateReads: () => candidateReads }
}

describe("Medusa reader bounded search and failures", () => {
  it("continues after a full page with no channel matches instead of declaring empty", async () => {
    const products = rows(51)
    products[50].title = "Target"
    const fake = containerFor(products, new Set([products[50].id]))
    const facts = await new MedusaCatalog(fake.container).search(search, sales)
    expect(facts.map((fact) => fact.productId)).toEqual(["prod_050"])
    expect(fake.candidateReads()).toBe(2)
  })

  it("stops after finding the requested limit without scanning all candidates", async () => {
    const products = rows(201)
    products[0].title = "Target"
    const fake = containerFor(products, new Set(products.map((p) => p.id)))
    expect(await new MedusaCatalog(fake.container).search(search, sales)).toHaveLength(1)
    expect(fake.candidateReads()).toBe(1)
  })

  it("raises an explicit scan-budget error when a match could exist beyond 200 candidates", async () => {
    const products = rows(201)
    products[200].title = "Target"
    const fake = containerFor(products, new Set(products.map((p) => p.id)))
    await expect(new MedusaCatalog(fake.container).search(search, sales)).rejects.toMatchObject({ code: "budget_exceeded" })
    expect(fake.candidateReads()).toBe(5)
  })

  it("returns an honest empty result when the bounded candidate set is exhausted", async () => {
    const products = rows(200)
    const fake = containerFor(products, new Set(products.map((p) => p.id)))
    expect(await new MedusaCatalog(fake.container).search(search, sales)).toEqual([])
  })

  it("rejects more variants than the fact contract allows rather than silently truncating", async () => {
    const products = rows(1)
    products[0].title = "Target"
    products[0].variants = rows(21).flatMap((p) => p.variants)
    const fake = containerFor(products, new Set([products[0].id]))
    await expect(new MedusaCatalog(fake.container).search(search, sales)).rejects.toMatchObject({ code: "invalid_output" })
  })

  it("sanitizes upstream failures instead of returning raw connection details", async () => {
    const error = await readMedusa(async () => { throw new Error("synthetic private database details") }).catch((e) => e)
    expect(error).toBeInstanceOf(AiError)
    expect(error.code).toBe("upstream")
    expect(error.message).toBe("AI request failed: upstream")
    expect(error.cause).toBeUndefined()
  })

  it("retains known AI failure classifications", async () => {
    await expect(readMedusa(async () => { throw new AiError("timeout") })).rejects.toMatchObject({ code: "timeout" })
  })
})
