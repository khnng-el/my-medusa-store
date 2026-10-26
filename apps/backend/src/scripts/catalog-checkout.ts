import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { assertCatalogTarget } from "../lib/catalog/guard"
import { setupDemoCheckout } from "../lib/catalog/checkout"

// Makes an already imported demo catalog checkout-ready (shipping for its country, payment provider on its region),
// without re-importing. Owned throwaway database only, like the import.
// Usage: CATALOG_OWNER=catalogdemo1 medusa exec ./src/scripts/catalog-checkout.ts
export default async function catalogCheckout({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const marker = await pg.raw("select shobj_description(oid, 'pg_database') as marker from pg_database where datname = current_database()")
  assertCatalogTarget({ databaseUrl: process.env.DATABASE_URL ?? "", owner: process.env.CATALOG_OWNER ?? "", marker: marker.rows?.[0]?.marker ?? null })

  const one = async (entity: string, filters: Record<string, unknown>, fields: string[]) => {
    const { data } = await query.graph({ entity, filters, fields })
    if (data.length !== 1) { throw new MedusaError(MedusaError.Types.NOT_FOUND, `expected one ${entity}`) }
    return data[0]
  }
  const region = await one("region", { name: "Demo US" }, ["id", "countries.iso_2"])
  const location = await one("stock_location", { name: "Catalog demo warehouse" }, ["id"])
  const profile = await one("shipping_profile", { name: "Catalog default" }, ["id"])
  const created = await setupDemoCheckout(container, { regionId: region.id, locationId: location.id,
    shippingProfileId: profile.id, countryCode: region.countries?.[0]?.iso_2 ?? "us" })
  console.log(JSON.stringify({ created }))
}
