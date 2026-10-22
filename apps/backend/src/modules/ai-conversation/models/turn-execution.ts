import { model } from "@medusajs/framework/utils"

const AiTurnExecution = model.define("ai_turn_execution", {
  id: model.id({ prefix: "aiexec" }).primaryKey(),
  conversation_id: model.text(),
  request_id: model.text(),
  request_hash: model.text(),
  expected_revision: model.number(),
  context_digest: model.text(),
  session_digest: model.text(),
  memory_digest: model.text().nullable(),
  native: model.boolean(),
  status: model.enum(["reserved", "dispatching", "recoverable", "committed", "failed", "ambiguous", "expired"]),
  fence: model.number().default(1),
  dispatch_count: model.number().default(0),
  trace_id: model.text(),
  started_at: model.dateTime(),
  deadline_at: model.dateTime(),
  owner_until: model.dateTime(),
  expires_at: model.dateTime(),
  failure_code: model.text().nullable(),
}).indexes([{ on: ["conversation_id", "request_id"], unique: true }, { on: ["expires_at"] }])

export default AiTurnExecution
