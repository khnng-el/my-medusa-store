import { model } from "@medusajs/framework/utils"

const AiPreference = model.define("ai_preference", {
  id: model.id({ prefix: "aipref" }).primaryKey(),
  sales_channel_id: model.text(),
  revision: model.number().default(0),
  enabled: model.boolean().default(false),
  preferences: model.json().nullable(),
  provenance: model.json().nullable(),
  expires_at: model.dateTime().nullable(),
}).indexes([{ on: ["expires_at"] }])

export default AiPreference
