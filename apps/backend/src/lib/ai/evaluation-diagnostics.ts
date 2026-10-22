import type { AiProvider, ModelRequest, ModelResponse } from "./contracts"
import { AiError } from "./errors"

export type Exchange = {
  systemHead: string
  tools: string[]
  lastRole: string
  last: string
  outcome: { finishReason: string; content: string; toolCalls: Array<{ name: string; arguments: string }> } | { error: string }
}

const MAX_EXCHANGES = 8
const cut = (value: string | null | undefined, max: number) => (value ?? "").slice(0, max)

// Wraps a provider and keeps the last few exchanges in a bounded, sanitized form so a failed turn can be diagnosed
// from its run record without paying for a rerun. It never stores the full system prompt, tool descriptions or
// schemas, credentials or raw errors: only the head of the system prompt, tool names, truncated last input and
// truncated output, or a safe error code.
export class RecordingProvider implements AiProvider {
  private readonly items: Exchange[] = []
  constructor(private readonly inner: AiProvider) {}

  exchanges(): Exchange[] { return this.items.map((item) => ({ ...item })) }

  async complete(request: ModelRequest, signal: AbortSignal): Promise<ModelResponse> {
    const last = request.messages[request.messages.length - 1]
    const base = { systemHead: cut(request.messages[0]?.content, 60), tools: request.tools.map((tool) => tool.name),
      lastRole: last?.role ?? "", last: cut(last?.content, 700) }
    try {
      const response = await this.inner.complete(request, signal)
      this.push({ ...base, outcome: { finishReason: response.finishReason, content: cut(response.content, 900),
        toolCalls: response.toolCalls.map((call) => ({ name: call.name, arguments: cut(JSON.stringify(call.arguments), 400) })) } })
      return response
    } catch (error) {
      this.push({ ...base, outcome: { error: error instanceof AiError ? error.code : "network" } })
      throw error
    }
  }

  private push(entry: Exchange): void {
    this.items.push(entry)
    if (this.items.length > MAX_EXCHANGES) { this.items.shift() }
  }
}
