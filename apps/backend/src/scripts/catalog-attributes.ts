import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import { assertCatalogTarget } from "../lib/catalog/guard"
import { loadCatalog } from "../lib/catalog/load"
import { aiAttributes } from "../lib/catalog/plan"
import type { CatalogRecord } from "../lib/catalog/schema"

// Re-derives `metadata.ai_attributes` (vi-traits-v1: pattern, sleeve, fabric, occasion) for an already imported catalog,
// without re-importing: products, ids and the publishable key stay. Owned throwaway database only, like the import.
// Usage: CATALOG_FILE=<abs path> CATALOG_OWNER=catalogdemo1 medusa exec ./src/scripts/catalog-attributes.ts
export default async function catalogAttributes({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const marker = await pg.raw("select shobj_description(oid, 'pg_database') as marker from pg_database where datname = current_database()")
  assertCatalogTarget({ databaseUrl: process.env.DATABASE_URL ?? "", owner: process.env.CATALOG_OWNER ?? "", marker: marker.rows?.[0]?.marker ?? null })

  const file = process.env.CATALOG_FILE ?? ""
  let records: CatalogRecord[]
  try { records = loadCatalog(file, process.env.CATALOG_TRANSLATIONS || undefined) }
  catch { throw new MedusaError(MedusaError.Types.INVALID_DATA, "invalid catalog or translations file") }

  const byHandle = new Map(records.map((r) => [`p-${r.sourceId.toLowerCase()}`, aiAttributes(r)]))
  const { data: products } = await query.graph({ entity: "product", fields: ["id", "handle", "metadata"],
    filters: { handle: [...byHandle.keys()] } })
  const updates = products.flatMap((p: { id: string; handle: string; metadata?: Record<string, unknown> | null }) =>
    byHandle.has(p.handle) ? [{ id: p.id, metadata: { ...(p.metadata ?? {}), ai_attributes: byHandle.get(p.handle)! } }] : [])
  for (let i = 0; i < updates.length; i += 50) {
    await updateProductsWorkflow(container).run({ input: { products: updates.slice(i, i + 50) } })
  }
  const counts: Record<string, number> = {}
  for (const u of updates) { for (const key of Object.keys(u.metadata.ai_attributes)) { counts[key] = (counts[key] ?? 0) + 1 } }
  console.log(JSON.stringify({ products: updates.length, records: records.length, attributes: counts }))
}
