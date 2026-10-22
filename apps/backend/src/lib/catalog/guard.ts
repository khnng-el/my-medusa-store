import { MedusaError } from "@medusajs/framework/utils"

export type CatalogTarget = { databaseUrl: string; owner: string; marker: string | null }

// The catalog import may only write to the owned throwaway database from infra/catalog/compose.yaml: local host,
// database "medusa_catalog_demo", and a database-level marker "catalog-demo:<owner>" for this compose project.
export function assertCatalogTarget(target: CatalogTarget): void {
  const refuse = (): never => { throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "catalog import target refused") }
  let url: URL
  try { url = new URL(target.databaseUrl) } catch { return refuse() }
  if (!["127.0.0.1", "localhost", "postgres"].includes(url.hostname) || url.pathname !== "/medusa_catalog_demo") { refuse() }
  if (!/^catalogdemo[a-z0-9]{0,24}$/.test(target.owner) || target.marker !== `catalog-demo:${target.owner}`) { refuse() }
}
