import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { ChatResultSchema } from "../lib/ai/contracts"
import { AiError } from "../lib/ai/errors"

// Development-only compatibility check, not a Medusa HTTP bridge or provider-quality evaluation.
const target = resolve(__dirname, "../../../../docs/evidence/logs/2026-10-07-py01/python-smoke-release.json")
const input = JSON.parse(readFileSync(target, "utf8")) as {
  version: string
  records: { branch: string; result: unknown }[]
}
if (input.version !== "py01-smoke-v1" || input.records.length !== 4) {
  throw new AiError("invalid_output")
}
const records = input.records.map((record) => {
  const result = ChatResultSchema.parse(record.result)
  return { branch: record.branch, traceId: result.traceId, modelCalls: result.usage.modelCalls,
    toolCalls: result.usage.toolCalls, publicSchemaValid: true }
})
console.log(JSON.stringify({ version: "python-public-schema-verification-v1", records, heldOutRead: false, llmApiCalls: 0 }))
