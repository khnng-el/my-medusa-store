import { z } from "@medusajs/framework/zod"
import type { AiProvider, BudgetController, ModelRequest, ModelResponse } from "./contracts"
import { AiError } from "./errors"

const modelSchema = z.enum(["deepseek-flash", "deepseek-v4-pro"])
const responseSchema = z.object({
  model: z.string().min(1).max(128).regex(/^deepseek-[a-zA-Z0-9.-]+$/i),
  choices: z.array(z.object({
    finish_reason: z.string(),
    message: z.object({
      role: z.literal("assistant"), content: z.string().max(16000).nullable(),
      tool_calls: z.array(z.object({
        id: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/), type: z.literal("function"),
        function: z.object({
          name: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
          arguments: z.string().max(12000),
        }),
      })).max(6).optional(),
    }),
  })).length(1),
  usage: z.object({
    prompt_tokens: z.number().int().nonnegative(), completion_tokens: z.number().int().nonnegative(),
  }).optional(),
})

export class DeepSeekProvider implements AiProvider {
  private readonly apiKey: string
  readonly model: z.infer<typeof modelSchema>
  private readonly fetcher: typeof fetch

  constructor(config: { apiKey: string; model: string; fetcher?: typeof fetch }) {
    const model = modelSchema.safeParse(config.model)
    if (!model.success || !config.apiKey.trim()) {
      throw new AiError("configuration")
    }
    this.apiKey = config.apiKey
    this.model = model.data
    this.fetcher = config.fetcher ?? fetch
  }

  async complete(request: ModelRequest, signal: AbortSignal): Promise<ModelResponse> {
    if (signal.aborted) {
      throw new AiError("timeout")
    }
    try {
      const response = await this.fetcher("https://api.deepseek.com/chat/completions", {
        method: "POST", signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          model: this.model, thinking: { type: "disabled" }, temperature: 0.2,
          max_tokens: 1536, stream: false, response_format: { type: "json_object" },
          tool_choice: request.tools.length ? "auto" : "none",
          messages: request.messages.map((message) => ({
            role: message.role, content: message.content,
            ...(message.toolCallId ? { tool_call_id: message.toolCallId } : {}),
            ...(message.toolCalls ? { tool_calls: message.toolCalls.map((call) => ({
              id: call.id, type: "function", function: { name: call.name, arguments: JSON.stringify(call.arguments) },
            })) } : {}),
          })),
          ...(request.tools.length ? { tools: request.tools.map((tool) => ({
            type: "function", function: { ...tool, strict: false },
          })) } : {}),
        }),
      })
      if (!response.ok) {
        await response.body?.cancel()
        const code = response.status === 401 || response.status === 403 ? "auth"
          : response.status === 429 ? "rate_limit" : "upstream"
        throw new AiError(code)
      }
      const text = await response.text()
      if (text.length > 262144) {
        throw new AiError("invalid_response")
      }
      let raw: unknown
      try {
        raw = JSON.parse(text)
      } catch {
        throw new AiError("invalid_response")
      }
      const parsed = responseSchema.safeParse(raw)
      if (!parsed.success) {
        throw new AiError("invalid_response")
      }
      const choice = parsed.data.choices[0]
      if (choice.finish_reason === "length") {
        throw new AiError("truncated")
      }
      if (choice.finish_reason !== "stop" && choice.finish_reason !== "tool_calls") {
        throw new AiError("invalid_response")
      }
      const calls = choice.message.tool_calls ?? []
      if ((choice.finish_reason === "tool_calls") !== (calls.length > 0) ||
        (!calls.length && !choice.message.content?.trim()) ||
        new Set(calls.map((call) => call.id)).size !== calls.length) {
        throw new AiError("invalid_response")
      }
      const toolCalls = calls.map((call) => {
        try {
          const args: unknown = JSON.parse(call.function.arguments)
          if (!args || typeof args !== "object" || Array.isArray(args)) {
            throw new AiError("invalid_response")
          }
          return { id: call.id, name: call.function.name, arguments: args }
        } catch {
          throw new AiError("invalid_response")
        }
      })
      return {
        model: parsed.data.model, content: choice.message.content, toolCalls,
        finishReason: choice.finish_reason,
        usage: { inputTokens: parsed.data.usage?.prompt_tokens ?? null,
          outputTokens: parsed.data.usage?.completion_tokens ?? null },
      }
    } catch (error) {
      if (signal.aborted) {
        throw new AiError("timeout")
      }
      if (error instanceof AiError) {
        throw error
      }
      throw new AiError("network")
    }
  }
}

export async function withinDeadline<T>(
  work: (signal: AbortSignal) => Promise<T>, budget: BudgetController
): Promise<T> {
  const remaining = budget.remainingMs()
  if (!remaining) {
    throw new AiError("timeout")
  }
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new AiError("timeout"))
    }, remaining)
  })
  try {
    return await Promise.race([work(controller.signal), timeout])
  } finally {
    clearTimeout(timer)
  }
}

export async function callModel(
  provider: AiProvider, request: ModelRequest, budget: BudgetController
): Promise<ModelResponse> {
  let attempt = 0
  while (true) {
    budget.takeModel()
    try {
      const result = await withinDeadline((signal) => provider.complete(request, signal), budget)
      budget.addUsage(result.usage)
      return result
    } catch (error) {
      budget.addUsage({ inputTokens: null, outputTokens: null })
      const safe = error instanceof AiError ? error : new AiError("network")
      if (attempt > 0 || (safe.code !== "network" && safe.code !== "rate_limit")) {
        throw safe
      }
      budget.takeRetry()
      attempt++
      await withinDeadline(() => new Promise<void>((resolve) => setTimeout(resolve, 100)), budget)
    }
  }
}
