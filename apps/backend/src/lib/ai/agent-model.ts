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

// Models sometimes wrap a JSON reply in one markdown fence. Exactly one ``` or ```json fence around the whole reply is
// removed; prose before or after, several fences, unclosed fences and other languages are left untouched and then fail
// to parse, so this is not a general "find the JSON somewhere" extractor.
export function unwrapJsonFence(content: string): string {
  const match = /^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/.exec(content.trim())
  return match && !match[1].includes("```") ? match[1] : content
}

export function parseAgentJson(content: string | null): unknown {
  if (!content || content.length > 16000) { throw new AiError("invalid_output") }
  try {
    return JSON.parse(unwrapJsonFence(content), (key, value) => {
      if (["__proto__", "constructor", "prototype"].includes(key)) { throw new AiError("invalid_output") }
      return value
    })
  } catch { throw new AiError("invalid_output") }
}
