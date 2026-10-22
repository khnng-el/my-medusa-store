import { model } from "@medusajs/framework/utils"
import AiMessage from "./message"

const AiConversation = model.define("ai_conversation", {
  id: model.id({ prefix: "aic" }).primaryKey(),
  capability_hash: model.text(),
  customer_id: model.text().nullable(),
  sales: model.json(),
  configuration_id: model.enum(["B0", "B1", "B2"]),
  prompt_version: model.text(),
  state: model.json(),
  revision: model.number().default(0),
  expires_at: model.dateTime(),
  messages: model.hasMany(() => AiMessage, { mappedBy: "conversation" }),
}).cascades({ delete: ["messages"] }).indexes([{ on: ["expires_at"] }])

export default AiConversation
