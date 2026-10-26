import fs from "node:fs"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow, createCollectionsWorkflow, createInventoryLevelsWorkflow, createProductCategoriesWorkflow, createProductsWorkflow, createRegionsWorkflow,
  createSalesChannelsWorkflow, createShippingProfilesWorkflow, createStockLocationsWorkflow, createStoresWorkflow,
  linkSalesChannelsToApiKeyWorkflow, linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"
import { assertCatalogTarget } from "../lib/catalog/guard"
import { setupDemoCheckout } from "../lib/catalog/checkout"
import { toProductInput, stockBySku } from "../lib/catalog/plan"
import { loadCatalog } from "../lib/catalog/load"
import { categoryTree, COLLECTIONS } from "../lib/catalog/taxonomy"

const CHANNEL = "Catalog demo channel"
const KEY_TITLE = "Catalog demo publishable key"

// Imports the real fashion catalog (data/catalog/*.jsonl, see scripts/catalog) into the owned throwaway database only.
// Usage: CATALOG_FILE=<abs path> CATALOG_OWNER=catalogdemo1 medusa exec ./src/scripts/catalog-import.ts
export default async function catalogImport({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const marker = await pg.raw("select shobj_description(oid, 'pg_database') as marker from pg_database where datname = current_database()")
  assertCatalogTarget({ databaseUrl: process.env.DATABASE_URL ?? "", owner: process.env.CATALOG_OWNER ?? "", marker: marker.rows?.[0]?.marker ?? null })

  const file = process.env.CATALOG_FILE ?? ""
  if (!file.startsWith("/") || !fs.existsSync(file)) { throw new MedusaError(MedusaError.Types.INVALID_DATA, "CATALOG_FILE must be an existing absolute path") }
  // Optional Vietnamese translations (data/catalog/translations-vi.jsonl); products without one keep the English text.
  let records
  try { records = loadCatalog(file, process.env.CATALOG_TRANSLATIONS || undefined) }
  catch { throw new MedusaError(MedusaError.Types.INVALID_DATA, "invalid catalog or translations file") }

  const { data: existing } = await query.graph({ entity: "sales_channel", fields: ["id"], filters: { name: CHANNEL } })
  if (existing.length) { throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, "catalog already imported") }

  const { result: [channel] } = await createSalesChannelsWorkflow(container).run({ input: { salesChannelsData: [{ name: CHANNEL }] } })
  const { data: stores } = await query.graph({ entity: "store", fields: ["id"] })
  if (!stores.length) {
    await createStoresWorkflow(container).run({ input: { stores: [{ name: "Catalog demo store",
      supported_currencies: [{ currency_code: "usd", is_default: true }], default_sales_channel_id: channel.id }] } })
  }
  const { result: [region] } = await createRegionsWorkflow(container).run({
    input: { regions: [{ name: "Demo US", currency_code: "usd", countries: ["us"] }] } })
  const { result: [key] } = await createApiKeysWorkflow(container).run({
    input: { api_keys: [{ title: KEY_TITLE, type: "publishable", created_by: "catalog-import" }] } })
  await linkSalesChannelsToApiKeyWorkflow(container).run({ input: { id: key.id, add: [channel.id] } })
  const { result: [profile] } = await createShippingProfilesWorkflow(container).run({ input: { data: [{ name: "Catalog default", type: "default" }] } })
  const { result: [location] } = await createStockLocationsWorkflow(container).run({
    input: { locations: [{ name: "Catalog demo warehouse", address: { country_code: "us", city: "Demo", address_1: "1 Demo St" } }] } })
  await linkSalesChannelsToStockLocationWorkflow(container).run({ input: { id: location.id, add: [channel.id] } })

  // Store taxonomy (display): product-type category tree and audience collections, created before the products.
  const categoryIds = new Map<string, string>()
  const tree = categoryTree(records)
  for (const level of [tree.filter((c) => !c.parent), tree.filter((c) => c.parent)]) {
    const { result } = await createProductCategoriesWorkflow(container).run({ input: { product_categories: level.map((c) => ({
      name: c.name, handle: c.handle, is_active: true, is_internal: false,
      // Top-level categories opt into the storefront category bar, in this order (see modules/layout/components/category-bar).
      ...(c.parent ? {} : { metadata: { nav_order: tree.findIndex((t) => t.handle === c.handle) } }),
      ...(c.parent ? { parent_category_id: categoryIds.get(c.parent)! } : {}) })) } })
    for (const created of result as Array<{ id: string; handle: string }>) { categoryIds.set(created.handle, created.id) }
  }
  const { result: collections } = await createCollectionsWorkflow(container).run({ input: { collections:
    Object.entries(COLLECTIONS).map(([handle, title]) => ({ handle, title })) } })
  const collectionIds = new Map((collections as Array<{ id: string; handle: string }>).map((c) => [c.handle, c.id]))
  const ids = { salesChannelId: channel.id, shippingProfileId: profile.id, categoryIds, collectionIds }
  for (let i = 0; i < records.length; i += 25) {
    await createProductsWorkflow(container).run({ input: { products: records.slice(i, i + 25).map((r) => toProductInput(r, ids)) } })
  }

  const stock = stockBySku(records)
  const { data: items } = await query.graph({ entity: "inventory_item", fields: ["id", "sku"] })
  const levels = items.flatMap((item: { id: string; sku?: string | null }) =>
    item.sku && stock.has(item.sku.toUpperCase()) ? [{ location_id: location.id, inventory_item_id: item.id, stocked_quantity: stock.get(item.sku.toUpperCase())! }] : [])
  for (let i = 0; i < levels.length; i += 200) {
    await createInventoryLevelsWorkflow(container).run({ input: { inventory_levels: levels.slice(i, i + 200) } })
  }
  // Shipping for the region's country and a payment provider, so the storefront checkout can complete.
  await setupDemoCheckout(container, { regionId: region.id, locationId: location.id, shippingProfileId: profile.id, countryCode: "us" })
  console.log(JSON.stringify({ salesChannelId: channel.id, regionId: region.id, publishableKey: key.token, products: records.length, inventoryLevels: levels.length }))
}
