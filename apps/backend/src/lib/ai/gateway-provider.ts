import fs from "node:fs"
import path from "node:path"
import { z } from "@medusajs/framework/zod"
import type { AiProvider, ModelRequest, ModelResponse } from "./contracts"
import { AiError } from "./errors"

// OpenAI-compatible gateway provider for evaluation runs. Every setting is explicit server configuration; nothing is
// taken from a request. The base URL must be an https DNS name with the exact /v1 path, redirects are refused, the
// model must be one of the approved ids, and every attempt is counted in a persistent ledger with a mandatory cap.
export const GATEWAY_MODELS: ReadonlySet<string> = new Set(["alitp-intl/deepseek-v4.1-flash", "cx/gpt-6.1-sol", "ag/gemini-3.8-flash-high"])
const HOST = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/

export function gatewayEndpoint(baseUrl: string): string {
  let url: URL
  try { url = new URL(baseUrl) } catch { throw new AiError("configuration") }
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
    (url.pathname !== "/v1" && url.pathname !== "/v1/") || !HOST.test(url.hostname) ||
    /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) || url.hostname === "localhost") {
    throw new AiError("configuration")
  }
  return `${url.origin}/v1/chat/completions`
}

// Append-only call counter. It stores a timestamp and a model id per attempt, never keys, messages or responses.
export class GatewayLedger {
  constructor(private readonly file: string, private readonly cap: number) {
    if (!Number.isInteger(cap) || cap < 1) { throw new AiError("configuration") }
  }

  used(): number {
    if (!fs.existsSync(this.file)) { return 0 }
    const lines = fs.readFileSync(this.file, "utf8").split("\n").filter((line) => line.trim())
    for (const line of lines) {
      try {
        const row = JSON.parse(line) as Record<string, unknown>
        if (typeof row.ts !== "string" || typeof row.model !== "string" || Object.keys(row).length !== 2) { throw new Error("shape") }
      } catch { throw new AiError("configuration") }
    }
    return lines.length
  }

  remaining(): number { return Math.max(0, this.cap - this.used()) }

  get limit(): number { return this.cap }

  reserve(model: string): void {
    if (this.used() >= this.cap) { throw new AiError("budget_exceeded") }
    fs.mkdirSync(path.dirname(this.file), { recursive: true })
    fs.appendFileSync(this.file, `${JSON.stringify({ ts: new Date().toISOString(), model })}\n`)
  }
}

const responseSchema = z.object({
  model: z.string().min(1).max(128).regex(/^[A-Za-z0-9][A-Za-z0-9._/:-]*$/),
  choices: z.array(z.object({
    finish_reason: z.string(),
    message: z.object({
      role: z.literal("assistant"), content: z.string().max(16000).nullable(),
      tool_calls: z.array(z.object({
        id: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/), type: z.literal("function"),
        function: z.object({ name: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/), arguments: z.string().max(12000) }),
      })).max(6).optional(),
    }),
  })).length(1),
  usage: z.object({ prompt_tokens: z.number().int().nonnegative(), completion_tokens: z.number().int().nonnegative() }).optional(),
})

export class GatewayProvider implements AiProvider {
  private readonly apiKey: string
  private readonly endpoint: string
  private readonly model: string
  private readonly fetcher: typeof fetch
  private readonly ledger: GatewayLedger
  private readonly reported = new Set<string>()
  private readonly maxOutputTokens: number

  // maxOutputTokens defaults to the frozen evaluation setting (1536); only offline data tools (catalog translation) raise it.
  constructor(config: { apiKey: string; baseUrl: string; model: string; ledger: GatewayLedger; fetcher?: typeof fetch; maxOutputTokens?: number }) {
    const maxOutputTokens = config.maxOutputTokens ?? 1536
    if (!GATEWAY_MODELS.has(config.model) || !config.apiKey.trim() || !Number.isInteger(maxOutputTokens) ||
      maxOutputTokens < 256 || maxOutputTokens > 8192) { throw new AiError("configuration") }
    this.maxOutputTokens = maxOutputTokens
    this.endpoint = gatewayEndpoint(config.baseUrl)
    this.apiKey = config.apiKey
    this.model = config.model
    this.ledger = config.ledger
    this.fetcher = config.fetcher ?? fetch
  }

  get requestedModel(): string { return this.model }
  reportedModels(): string[] { return [...this.reported] }
  ledgerStatus(): { used: number; remaining: number; limit: number } {
    return { used: this.ledger.used(), remaining: this.ledger.remaining(), limit: this.ledger.limit }
  }

  async complete(request: ModelRequest, signal: AbortSignal): Promise<ModelResponse> {
    if (signal.aborted) { throw new AiError("timeout") }
    this.ledger.reserve(this.model)
    try {
      const response = await this.fetcher(this.endpoint, {
        method: "POST", signal, redirect: "error",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          model: this.model, temperature: 0.2, max_tokens: this.maxOutputTokens, stream: false, response_format: { type: "json_object" },
          tool_choice: request.tools.length ? "auto" : "none",
          messages: request.messages.map((message) => ({
            role: message.role, content: message.content,
            ...(message.toolCallId ? { tool_call_id: message.toolCallId } : {}),
            ...(message.toolCalls ? { tool_calls: message.toolCalls.map((call) => ({
              id: call.id, type: "function", function: { name: call.name, arguments: JSON.stringify(call.arguments) } })) } : {}),
          })),
          ...(request.tools.length ? { tools: request.tools.map((tool) => ({ type: "function", function: { ...tool } })) } : {}),
        }),
      })
      if (!response.ok) {
        await response.body?.cancel()
        throw new AiError(response.status === 401 || response.status === 403 ? "auth" : response.status === 429 ? "rate_limit" : "upstream")
      }
      const text = await response.text()
      if (text.length > 262144) { throw new AiError("invalid_response") }
      let raw: unknown
      try { raw = JSON.parse(text) } catch { throw new AiError("invalid_response") }
      const parsed = responseSchema.safeParse(raw)
      if (!parsed.success) { throw new AiError("invalid_response") }
      this.reported.add(parsed.data.model)
      const choice = parsed.data.choices[0]
      if (choice.finish_reason === "length") { throw new AiError("truncated") }
      if (choice.finish_reason !== "stop" && choice.finish_reason !== "tool_calls") { throw new AiError("invalid_response") }
      const calls = choice.message.tool_calls ?? []
      if ((choice.finish_reason === "tool_calls") !== (calls.length > 0) || (!calls.length && !choice.message.content?.trim()) ||
        new Set(calls.map((call) => call.id)).size !== calls.length) { throw new AiError("invalid_response") }
      const toolCalls = calls.map((call) => {
        try {
          const args: unknown = JSON.parse(call.function.arguments)
          if (!args || typeof args !== "object" || Array.isArray(args)) { throw new AiError("invalid_response") }
          return { id: call.id, name: call.function.name, arguments: args }
        } catch { throw new AiError("invalid_response") }
      })
      // The requested id is reported as the model so traces stay inside the approved set; the model the gateway says
      // it served is kept separately (reportedModels) so substitution can be detected and disclosed.
      return { model: this.model, content: choice.message.content, toolCalls, finishReason: choice.finish_reason,
        usage: { inputTokens: parsed.data.usage?.prompt_tokens ?? null, outputTokens: parsed.data.usage?.completion_tokens ?? null } }
    } catch (error) {
      if (signal.aborted) { throw new AiError("timeout") }
      if (error instanceof AiError) { throw error }
      throw new AiError("network")
    }
  }
}

export function gatewayFromEnv(env: Record<string, string | undefined>, ledgerFile: string, options: { maxOutputTokens?: number } = {}): GatewayProvider {
  const cap = env.AI_GATEWAY_MAX_MODEL_CALLS ?? ""
  if (env.AI_PROVIDER !== "openai-compatible" || !env.AI_GATEWAY_BASE_URL || !env.AI_GATEWAY_API_KEY || !env.AI_MODEL ||
    !/^[1-9]\d{0,6}$/.test(cap)) { throw new AiError("configuration") }
  return new GatewayProvider({ apiKey: env.AI_GATEWAY_API_KEY, baseUrl: env.AI_GATEWAY_BASE_URL, model: env.AI_MODEL,
    ledger: new GatewayLedger(ledgerFile, Number(cap)), maxOutputTokens: options.maxOutputTokens })
}

const GATEWAY_KEYS = new Set(["AI_PROVIDER", "AI_GATEWAY_BASE_URL", "AI_GATEWAY_API_KEY", "AI_MODEL", "AI_GATEWAY_MAX_MODEL_CALLS"])

// Reads the gateway settings from a dedicated, git-ignored file so the key never has to live in the main .env.
// Only the five known names are accepted; comments, blank lines and other names are ignored; values are never logged.
export function loadGatewayEnv(file: string): Record<string, string> {
  if (!fs.existsSync(file)) { return {} }
  const out: Record<string, string> = {}
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
    if (!match || line.trim().startsWith("#") || !GATEWAY_KEYS.has(match[1])) { continue }
    out[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2")
  }
  return out
}
