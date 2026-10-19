import { callPython, validatePythonResult, fixedBaseUrl } from "../python-bridge/client"
import { LeaseRegistry } from "../python-bridge/lease"

const sales = { regionId: "reg1", salesChannelId: "sc1", currency: "VND" }
const chat = { version: "python-chat-v1" as const, traceId: "trace1", message: "Tìm áo",
  sales, state: { conditions: null, history: [] } }
const result = { reply: "Bạn cần tìm gì?", productIds: [], citations: [], traceId: "trace1",
  nextState: { conditions: null, history: [] },
  usage: { modelCalls: 1, toolCalls: 0, retries: 0, totalMs: 1, inputTokens: null, outputTokens: null, costUsd: null } }
const envelope = () => ({ version: "python-medusa-v1" as const, chat,
  authority: { leaseId: "unit", issuedAt: Date.now(), expiresAt: Date.now() + 20000 } })
const token = "ephemeral-unit-token-32-characters-long"
describe("Medusa Python HTTP client", () => {
  it.each(["http://evil.test", "https://user:secret@host.test", "http://localhost:9000/path", "https://host.test?x=1"])("denies unsafe fixed URL %s", (url) => {
    expect(() => fixedBaseUrl(url)).toThrow("configuration")
  })
  it("validates trace/shape/budget before returning a result", async () => {
    for (const body of [{ ...result, traceId: "other" }, { ...result, secret: "hidden" },
      { ...result, usage: { ...result.usage, modelCalls: 5 } }]) {
      await expect(callPython(envelope(), "http://127.0.0.1:9999", token,
        async () => new Response(JSON.stringify(body)))).rejects.toThrow("invalid_response")
    }
  })
  it("refuses redirects without forwarding tokens", async () => {
    await expect(callPython(envelope(), "http://127.0.0.1:9999", token,
      async () => new Response(null, { status: 302, headers: { Location: "http://evil.test" } }))).rejects.toThrow("upstream")
  })
  it("returns safe upstream error and rejects oversized response", async () => {
    await expect(callPython(envelope(), "http://127.0.0.1:9999", token,
      async () => new Response(JSON.stringify({ errorCode: "auth" }), { status: 401 }))).rejects.toThrow("auth")
    await expect(callPython(envelope(), "http://127.0.0.1:9999", token,
      async () => new Response("x".repeat(131073)))).rejects.toThrow("invalid_response")
  })
  it("accepts valid response from the fixed endpoint", async () => {
    const answer = await callPython(envelope(), "http://127.0.0.1:9999", token, async (url, options) => {
      expect(url).toBe("http://127.0.0.1:9999/internal/v1/medusa-chat")
      expect(options?.redirect).toBe("error")
      return new Response(JSON.stringify(result))
    })
    expect(answer.reply).toBe("Bạn cần tìm gì?")
  })
  it("rejects fabricated cards, citations, conditions and mismatched tool counts", () => {
    const registry = new LeaseRegistry()
    const authority = registry.issue({ id: "session", sales, revision: 0, expiresAt: new Date(Date.now() + 100000),
      configurationId: "B1", promptVersion: "test", state: chat.state }, { capability: "private" }, "trace1")
    const lease = registry.get(authority.leaseId)
    for (const bad of [{ ...result, productIds: ["foreign"] },
      { ...result, citations: [{ passageId: "invented", sourceId: "p", version: "v1" }] },
      { ...result, usage: { ...result.usage, toolCalls: 2 } }]) {
      expect(() => validatePythonResult(bad, lease)).toThrow("invalid_response")
    }
    lease.query = { terms: ["ao"], attributes: {}, maxBudget: null, productIds: [], limit: 5 }
    expect(() => validatePythonResult(result, lease)).toThrow("invalid_response")
  })
})
