import { DeepSeekProvider, callModel } from "../provider"
import { Budget } from "../budget"
import type { ModelRequest } from "../contracts"

const request: ModelRequest = {
  messages: [{ role: "system", content: "Return JSON with reply, productIds and citations." },
    { role: "user", content: "Tìm áo thun" }],
  tools: [{ name: "catalog_search", description: "Search catalog", parameters: { type: "object" } }],
}
const payload = {
  id: "synthetic-completion", object: "chat.completion", created: 1, model: "deepseek-flash",
  choices: [{ index: 0, finish_reason: "tool_calls", message: {
    role: "assistant", content: null,
    tool_calls: [{ id: "call_1", type: "function", function: { name: "catalog_search", arguments: "{\"terms\":[\"áo thun\"]}" } }],
  } }],
  usage: { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30 },
}
function provider(fetcher: typeof fetch) {
  return new DeepSeekProvider({ apiKey: "synthetic-key", model: "deepseek-flash", fetcher })
}

describe("provider transport and bounded retries", () => {
  it("emits documented JSON/tool protocol and normalizes tool arguments/usage", async () => {
    let sent: Record<string, unknown> = {}
    const client = provider(async (url, init) => {
      expect(url).toBe("https://api.deepseek.com/chat/completions")
      sent = JSON.parse(String(init?.body))
      return new Response(JSON.stringify(payload))
    })
    const result = await client.complete(request, new AbortController().signal)
    expect(sent).toMatchObject({ model: "deepseek-flash", thinking: { type: "disabled" },
      response_format: { type: "json_object" }, tool_choice: "auto" })
    expect(result.toolCalls).toEqual([{ id: "call_1", name: "catalog_search", arguments: { terms: ["áo thun"] } }])
    expect(result.usage).toEqual({ inputTokens: 20, outputTokens: 10 })
  })

  it("does not retry auth failure or leak raw body, header or key", async () => {
    let attempts = 0
    const client = provider(async () => {
      attempts++
      return new Response('synthetic-key raw-upstream-sensitive-body', { status: 401 })
    })
    try {
      await callModel(client, request, new Budget())
      throw new Error("Expected auth failure")
    } catch (error) {
      expect(error).toMatchObject({ code: "auth" })
      expect(JSON.stringify(error)).not.toContain("synthetic-key")
      expect(String(error)).not.toContain("raw-upstream-sensitive-body")
    }
    expect(attempts).toBe(1)
  })

  it("retries transient failures once while counting every attempt within the budget", async () => {
    let attempts = 0
    const client = provider(async () => {
      attempts++
      return attempts === 1 ? new Response("rate limit", { status: 429 }) : new Response(JSON.stringify(payload))
    })
    const budget = new Budget()
    const result = await callModel(client, request, budget)
    expect(result.toolCalls[0].name).toBe("catalog_search")
    expect(attempts).toBe(2)
    expect(budget.summary()).toMatchObject({ modelCalls: 2, retries: 1, inputTokens: null, costUsd: null })
  })

  it("does not retry malformed JSON or truncated output", async () => {
    for (const [body, code] of [
      ["not-json", "invalid_response"],
      [JSON.stringify({ ...payload, choices: [{ ...payload.choices[0], finish_reason: "length" }] }), "truncated"],
      [JSON.stringify({ ...payload, choices: [] }), "invalid_response"],
    ]) {
      let attempts = 0
      const client = provider(async () => { attempts++; return new Response(body) })
      await expect(callModel(client, request, new Budget())).rejects.toMatchObject({ code })
      expect(attempts).toBe(1)
    }
  })

  it("does not expose transport errors and bounds repeated network failures", async () => {
    const client = provider(async () => { throw new TypeError("synthetic-key raw-network-error") })
    const budget = new Budget()
    await expect(callModel(client, request, budget)).rejects.toMatchObject({ code: "network" })
    expect(budget.summary()).toMatchObject({ modelCalls: 2, retries: 1 })
  })

  it("ends a stalled provider at the shared deadline even if the transport ignores abort", async () => {
    const client = provider(async () => new Promise<Response>(() => {}))
    await expect(callModel(client, request, new Budget({ deadlineMs: 15 }))).rejects.toMatchObject({ code: "timeout" })
  })

  it("rejects malformed tool arguments and preserves unknown usage", async () => {
    const bad = { ...payload, choices: [{ ...payload.choices[0], message: { ...payload.choices[0].message,
      tool_calls: [{ id: "call_1", type: "function", function: { name: "catalog_search", arguments: "broken-json" } }],
    } }] }
    await expect(provider(async () => new Response(JSON.stringify(bad))).complete(request, new AbortController().signal))
      .rejects.toMatchObject({ code: "invalid_response" })
    const unknown = await provider(async () => new Response(JSON.stringify({ ...payload, usage: undefined })))
      .complete(request, new AbortController().signal)
    expect(unknown.usage).toEqual({ inputTokens: null, outputTokens: null })
  })
})
