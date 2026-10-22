import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingProfilesWorkflow,
  createStoresWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
} from "@medusajs/medusa/core-flows"
import { assertStagingTarget } from "../lib/ai/staging-guard"

const CHANNEL = "Staging demo channel"
const KEY_TITLE = "Staging demo publishable key"

const PRODUCTS = [
  { title: "Ao thun cotton trang", sku: "STG-TEE", prices: [150000, 160000] },
  { title: "Giay chay bo nhe", sku: "STG-RUN", prices: [890000, 920000] },
  { title: "Tui deo cheo vai", sku: "STG-BAG", prices: [320000, 340000] },
]

// Demo fixture for the owned staging database only. Refuses any other target before reading or writing.
export default async function stagingFixture({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const marker = await pg.raw("select shobj_description(oid, 'pg_database') as marker from pg_database where datname = current_database()")
  assertStagingTarget({
    databaseUrl: process.env.DATABASE_URL ?? "",
    owner: process.env.STAGING_OWNER ?? "",
    marker: marker.rows?.[0]?.marker ?? null,
  })

  const { data: existing } = await query.graph({ entity: "sales_channel", fields: ["id"], filters: { name: CHANNEL } })
  if (existing.length) {
    throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, "fixture already applied")
  }

  const { data: stores } = await query.graph({ entity: "store", fields: ["id"] })
  const {
    result: [channel],
  } = await createSalesChannelsWorkflow(container).run({ input: { salesChannelsData: [{ name: CHANNEL }] } })
  if (!stores.length) {
    await createStoresWorkflow(container).run({
      input: {
        stores: [
          {
            name: "Staging demo store",
            supported_currencies: [{ currency_code: "vnd", is_default: true }],
            default_sales_channel_id: channel.id,
          },
        ],
      },
    })
  }
  const {
    result: [region],
  } = await createRegionsWorkflow(container).run({
    input: { regions: [{ name: "Viet Nam", currency_code: "vnd", countries: ["vn"] }] },
  })
  const {
    result: [key],
  } = await createApiKeysWorkflow(container).run({
    input: { api_keys: [{ title: KEY_TITLE, type: "publishable", created_by: "staging-fixture" }] },
  })
  await linkSalesChannelsToApiKeyWorkflow(container).run({ input: { id: key.id, add: [channel.id] } })
  const {
    result: [profile],
  } = await createShippingProfilesWorkflow(container).run({
    input: { data: [{ name: "Staging default", type: "default" }] },
  })
  await createProductsWorkflow(container).run({
    input: {
      products: PRODUCTS.map((p) => ({
        title: p.title,
        status: "published" as const,
        shipping_profile_id: profile.id,
        options: [{ title: "Size", values: ["S", "M"] }],
        variants: ["S", "M"].map((size, i) => ({
          title: size,
          sku: `${p.sku}-${size}`,
          options: { Size: size },
          manage_inventory: false,
          prices: [{ amount: p.prices[i], currency_code: "vnd" }],
        })),
        sales_channels: [{ id: channel.id }],
      })),
    },
  })
  console.log(JSON.stringify({ salesChannelId: channel.id, regionId: region.id, publishableKey: key.token, products: PRODUCTS.length }))
}
