import fs from "node:fs"
import path from "node:path"

import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createSalesChannelsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
} from "@medusajs/medusa/core-flows"

export default async function bootstrapP00({ container }: ExecArgs) {
  const database = new URL(process.env.DATABASE_URL ?? "")
  if (
    database.hostname !== "localhost" ||
    database.pathname !== "/medusa_ai_dev_20261005_clean"
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "P00 bootstrap only supports its dedicated clean local database"
    )
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id"],
    pagination: { take: 1 },
  })
  if (products.length) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "P00 bootstrap requires an empty catalog")
  }

  const channelName = "P00 bootstrap"
  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id"],
    filters: { name: channelName },
  })
  let channelId = channels[0]?.id
  if (!channelId) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: { salesChannelsData: [{ name: channelName }] },
    })
    channelId = result[0].id
  }

  const keyTitle = "P00 storefront bootstrap"
  const { data: keys } = await query.graph({
    entity: "api_key",
    fields: ["id", "token", "sales_channels.id"],
    filters: { title: keyTitle, type: "publishable" },
  })
  let keyId = keys[0]?.id
  let keyToken = keys[0]?.token
  const linked = keys[0]?.sales_channels?.some((channel) => channel?.id === channelId)
  if (!keyId) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: {
        api_keys: [{ title: keyTitle, type: "publishable", created_by: "" }],
      },
    })
    keyId = result[0].id
    keyToken = result[0].token
  }
  if (!linked) {
    await linkSalesChannelsToApiKeyWorkflow(container).run({
      input: { id: keyId, add: [channelId] },
    })
  }
  if (!keyToken) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Publishable key is unavailable")
  }

  const envPath = path.resolve(process.cwd(), "../storefront/.env.local")
  const env = fs.readFileSync(envPath, "utf8")
  if (!/^NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=.*$/m.test(env)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Storefront local environment is missing its publishable key setting"
    )
  }
  fs.writeFileSync(
    envPath,
    env.replace(
      /^NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=.*$/m,
      `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=${keyToken}`
    ),
    { mode: 0o600 }
  )
  fs.chmodSync(envPath, 0o600)
  logger.info("P00 storefront configuration ready; catalog and regions remain unseeded")
}
