import { model } from "@medusajs/framework/utils"
import AiConversation from "./conversation"

const AiMessage = model.define("ai_message", {
  id: model.id({ prefix: "aim" }).primaryKey(),
  conversation: model.belongsTo(() => AiConversation, { mappedBy: "messages" }),
  request_id: model.text(),
  request_hash: model.text(),
  role: model.enum(["user", "assistant"]),
  sequence: model.number(),
  content: model.text(),
  result: model.json().nullable(),
}).indexes([
  { on: ["conversation_id", "request_id", "role"], unique: true },
  { on: ["conversation_id", "sequence"], unique: true },
])

export default AiMessage
