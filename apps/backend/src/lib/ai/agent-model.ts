import type { ModelMessage, RunContext, ToolDefinition } from "./contracts"
import { AiError } from "./errors"
import { callModel } from "./provider"

export async function callAgent(
  agent: "coordinator" | "product" | "advisor" | "support", promptVersion: string,
  messages: ModelMessage[], tools: ToolDefinition[], context: RunContext
) {
  const startedAt = Date.now()
  const metadata = { agent, promptVersion, configurationId: context.configurationId }
  try {
    const response = await callModel(context.provider, { messages, tools }, context.budget)
    context.telemetry.record({ ...metadata, stage: "model", status: "ok",
      durationMs: Date.now() - startedAt, model: response.model })
    return response
  } catch (error) {
    const safe = error instanceof AiError ? error : new AiError("invalid_response")
    context.telemetry.record({ ...metadata, stage: "model", status: "error",
      durationMs: Date.now() - startedAt, code: safe.code })
    throw safe
  }
}

export function parseAgentJson(content: string | null): unknown {
  if (!content || content.length > 16000) { throw new AiError("invalid_output") }
  try {
    return JSON.parse(content, (key, value) => {
      if (["__proto__", "constructor", "prototype"].includes(key)) { throw new AiError("invalid_output") }
      return value
    })
  } catch { throw new AiError("invalid_output") }
}
