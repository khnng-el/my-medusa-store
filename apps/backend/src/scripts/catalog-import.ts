import fs from "node:fs"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow, createInventoryLevelsWorkflow, createProductsWorkflow, createRegionsWorkflow,
  createSalesChannelsWorkflow, createShippingProfilesWorkflow, createStockLocationsWorkflow, createStoresWorkflow,
  linkSalesChannelsToApiKeyWorkflow, linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"
import { assertCatalogTarget } from "../lib/catalog/guard"
import { toProductInput, stockBySku } from "../lib/catalog/plan"
import { CatalogRecordSchema } from "../lib/catalog/schema"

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
  const records = fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((line, i) => {
    const parsed = CatalogRecordSchema.safeParse(JSON.parse(line))
    if (!parsed.success) { throw new MedusaError(MedusaError.Types.INVALID_DATA, `invalid catalog record on line ${i + 1}`) }
    return parsed.data
  })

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

  const ids = { salesChannelId: channel.id, shippingProfileId: profile.id }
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
  console.log(JSON.stringify({ salesChannelId: channel.id, regionId: region.id, publishableKey: key.token, products: records.length, inventoryLevels: levels.length }))
}
