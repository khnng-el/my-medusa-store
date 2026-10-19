import { userInfo } from "node:os"
import { MedusaContainer, IProductModuleService, IRegionModuleService, ISalesChannelModuleService,
  IInventoryService, IStockLocationService, IPricingModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import { createProductsWorkflow, createSalesChannelsWorkflow, createInventoryLevelsWorkflow,
  linkSalesChannelsToStockLocationWorkflow } from "@medusajs/medusa/core-flows"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const names = ["shirt", "free", "foreign", "draft", "kit"] as const
const handle = (name: string) => `ai-smoke-fixture-${name}`
const marker = { ai_source: "ai-smoke-fixture", ai_attributes: { material: "Cotton" } }

export async function adapterFixtures(container: MedusaContainer) {
  assertPipelineEnvironment(process.env, userInfo().username)
  const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
  const regions = container.resolve<IRegionModuleService>(Modules.REGION)
  const channels = container.resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
  const locations = container.resolve<IStockLocationService>(Modules.STOCK_LOCATION)
  const inventory = container.resolve<IInventoryService>(Modules.INVENTORY)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const existing = await products.listProducts({ handle: { $in: names.map(handle) } })
  if (existing.length && (existing.length !== 5 || existing.some((row) => row.metadata?.ai_source !== marker.ai_source))) {
    throw new Error("AI_TEST_FIXTURE_CONFLICT")
  }
  if (!existing.length) {
    const r = await regions.createRegions([
      { name: handle("vnd"), currency_code: "vnd", countries: [] },
      { name: handle("vnd-other"), currency_code: "vnd", countries: [] },
      { name: handle("usd"), currency_code: "usd", countries: [] },
      { name: handle("kwd"), currency_code: "kwd", countries: [] },
    ])
    const { result: c } = await createSalesChannelsWorkflow(container).run({ input: {
      salesChannelsData: [{ name: handle("main") }, { name: handle("other") }],
    } })
    const l = await locations.createStockLocations([{ name: handle("main") }, { name: handle("other") }])
    for (let i = 0; i < 2; i++) {
      await linkSalesChannelsToStockLocationWorkflow(container).run({ input: { id: l[i].id, add: [c[i].id] } })
    }
    const items = await inventory.createInventoryItems([{ sku: "AI-KIT-A" }, { sku: "AI-KIT-B" }])
    const defaultOptions = [{ title: "Size", values: ["One"] }]
    const oneVariant = (sku: string, prices: { amount: number; currency_code: string }[]) =>
      [{ title: "One", sku, options: { Size: "One" }, manage_inventory: false, prices }]
    await createProductsWorkflow(container).run({ input: { products: [
      { title: "Áo cotton", handle: handle("shirt"), status: ProductStatus.PUBLISHED, metadata: marker,
        sales_channels: [{ id: c[0].id }], options: [{ title: "Size", values: ["M", "L"] }, { title: "Color", values: ["Đỏ", "Xanh"] }],
        variants: [
          { title: "M đỏ", sku: "AI-SHIRT-M", options: { Size: "M", Color: "Đỏ" }, manage_inventory: true,
            prices: [{ amount: 12.34, currency_code: "usd" }, { amount: 1.234, currency_code: "kwd" }] },
          { title: "L xanh", sku: "AI-SHIRT-L", options: { Size: "L", Color: "Xanh" }, manage_inventory: true,
            prices: [{ amount: 300000, currency_code: "vnd" }] },
        ] },
      { title: "Áo chưa có giá VND", handle: handle("free"), status: ProductStatus.PUBLISHED, metadata: marker,
        sales_channels: [{ id: c[0].id }], options: defaultOptions, variants: oneVariant("AI-FREE", [{ amount: 0, currency_code: "usd" }]) },
      { title: "Áo kênh khác", handle: handle("foreign"), status: ProductStatus.PUBLISHED, metadata: marker,
        sales_channels: [{ id: c[1].id }], options: defaultOptions, variants: oneVariant("AI-FOREIGN", [{ amount: 1, currency_code: "vnd" }]) },
      { title: "Áo bản nháp", handle: handle("draft"), status: ProductStatus.DRAFT, metadata: marker,
        sales_channels: [{ id: c[0].id }], options: defaultOptions, variants: oneVariant("AI-DRAFT", [{ amount: 1, currency_code: "vnd" }]) },
      { title: "Bộ phụ kiện", handle: handle("kit"), status: ProductStatus.PUBLISHED, metadata: marker,
        sales_channels: [{ id: c[0].id }], options: defaultOptions,
        variants: [{ title: "One", sku: "AI-KIT", options: { Size: "One" }, manage_inventory: true,
          inventory_items: [{ inventory_item_id: items[0].id, required_quantity: 2 }, { inventory_item_id: items[1].id, required_quantity: 3 }],
          prices: [{ amount: 15, currency_code: "usd" }, { amount: 10, currency_code: "usd", min_quantity: 3 }] }] },
    ] } })
    const { data: priced } = await query.graph({ entity: "variant", fields: ["sku", "price_set.id"],
      filters: { sku: ["AI-SHIRT-M", "AI-KIT"] } })
    const pricing = container.resolve<IPricingModuleService>(Modules.PRICING)
    for (const variant of priced) {
      if (!variant.price_set) { throw new Error("AI_TEST_FIXTURE_CONFLICT") }
      await pricing.addPrices({ priceSetId: variant.price_set.id, prices: [
        { amount: variant.sku === "AI-SHIRT-M" ? 250000 : 100000, currency_code: "vnd", rules: { region_id: r[0].id } },
        { amount: variant.sku === "AI-SHIRT-M" ? 275000 : 120000, currency_code: "vnd", rules: { region_id: r[1].id } },
      ] })
    }
    const { data: links } = await query.graph({ entity: "product_variant_inventory_items",
      fields: ["variant.sku", "inventory.id"], filters: {} })
    await createInventoryLevelsWorkflow(container).run({ input: { inventory_levels: links.flatMap((link) => {
      if (!link.variant || !link.inventory) { throw new Error("AI_TEST_FIXTURE_CONFLICT") }
      const sku = link.variant.sku
      const stock = sku === "AI-SHIRT-M" ? 5 : sku === "AI-SHIRT-L" ? 0 : link.inventory.id === items[0].id ? 10 : 12
      return [{ location_id: l[0].id, inventory_item_id: link.inventory.id, stocked_quantity: stock },
        { location_id: l[1].id, inventory_item_id: link.inventory.id, stocked_quantity: 1000 }]
    }) } })
    await inventory.createReservationItems({ inventory_item_id: items[0].id, location_id: l[0].id, quantity: 6 })
  }
  const rows = await products.listProducts({ handle: { $in: names.map(handle) } }, { relations: ["variants"] })
  const byName = Object.fromEntries(names.map((name) => [name, rows.find((row) => row.handle === handle(name))!]))
  const r = await regions.listRegions({ name: { $in: [handle("vnd"), handle("vnd-other"), handle("usd"), handle("kwd")] } })
  const c = await channels.listSalesChannels({ name: [handle("main"), handle("other")] })
  const l = await locations.listStockLocations({ name: [handle("main"), handle("other")] })
  const kitItems = await inventory.listInventoryItems({ sku: ["AI-KIT-A", "AI-KIT-B"] })
  if (r.length !== 4 || c.length !== 2 || l.length !== 2 || kitItems.length !== 2) { throw new Error("AI_TEST_FIXTURE_CONFLICT") }
  return {
    products: byName,
    variants: { m: byName.shirt.variants.find((v) => v.sku === "AI-SHIRT-M")!.id,
      l: byName.shirt.variants.find((v) => v.sku === "AI-SHIRT-L")!.id,
      free: byName.free.variants[0].id, foreign: byName.foreign.variants[0].id,
      draft: byName.draft.variants[0].id, kit: byName.kit.variants[0].id },
    regions: { vnd: r.find((v) => v.name === handle("vnd"))!.id, other: r.find((v) => v.name === handle("vnd-other"))!.id,
      usd: r.find((v) => v.name === handle("usd"))!.id, kwd: r.find((v) => v.name === handle("kwd"))!.id },
    channels: { main: c.find((v) => v.name === handle("main"))!.id, other: c.find((v) => v.name === handle("other"))!.id },
    location: l.find((v) => v.name === handle("main"))!.id,
    kitItemB: kitItems.find((v) => v.sku === "AI-KIT-B")!.id,
  }
}
