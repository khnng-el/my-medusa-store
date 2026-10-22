import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { GATEWAY_MODELS, GatewayLedger, GatewayProvider, gatewayEndpoint, gatewayFromEnv, loadGatewayEnv } from "../gateway-provider"
import { callModel } from "../provider"
import { Budget } from "../budget"
import { Telemetry } from "../telemetry"
import type { ModelRequest } from "../contracts"

const BASE = "https://router.example.test/v1"
const MODEL = "alitp-intl/deepseek-v4.1-flash"
const KEY = "synthetic-gateway-key-not-real"
const request: ModelRequest = {
  messages: [{ role: "system", content: "Return JSON." }, { role: "user", content: "Tìm áo thun" }],
  tools: [{ name: "catalog_search", description: "Search catalog", parameters: { type: "object" } }],
}
const payload = (over: Record<string, unknown> = {}) => ({
  id: "x", object: "chat.completion", created: 1, model: MODEL,
  choices: [{ index: 0, finish_reason: "tool_calls", message: { role: "assistant", content: null,
    tool_calls: [{ id: "call_1", type: "function", function: { name: "catalog_search", arguments: "{\"terms\":[\"áo\"]}" } }] } }],
  usage: { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30 }, ...over,
})
let dir = ""
const ledgerFile = () => path.join(dir, "ledger.jsonl")
const make = (fetcher: typeof fetch, cap = 10, model = MODEL) =>
  new GatewayProvider({ apiKey: KEY, baseUrl: BASE, model, fetcher, ledger: new GatewayLedger(ledgerFile(), cap) })

beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "gateway-test-")) })
afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }) })

describe("gateway URL and model allowlist", () => {
  it("accepts only an https DNS host with the exact /v1 path", () => {
    expect(gatewayEndpoint("https://router.example.test/v1")).toBe("https://router.example.test/v1/chat/completions")
    expect(gatewayEndpoint("https://router.example.test/v1/")).toBe("https://router.example.test/v1/chat/completions")
    for (const bad of ["http://router.example.test/v1", "https://router.example.test", "https://router.example.test/v2",
      "https://router.example.test/v1/extra", "https://user:pw@router.example.test/v1", "https://router.example.test/v1?x=1",
      "https://router.example.test/v1#frag", "https://router.example.test:8443/v1", "https://127.0.0.1/v1", "https://localhost/v1",
      "https://[::1]/v1", "https://singlelabel/v1", "not a url", ""]) {
      expect(() => gatewayEndpoint(bad)).toThrow("configuration")
    }
  })

  it("accepts only the three approved model ids", () => {
    expect([...GATEWAY_MODELS].sort()).toEqual(["ag/gemini-3.8-flash-high", "alitp-intl/deepseek-v4.1-flash", "cx/gpt-6.1-sol"])
    for (const bad of ["gpt-4", "deepseek-flash", "alitp-intl/other", "", "../x"]) {
      expect(() => make(async () => new Response("{}"), 10, bad)).toThrow("configuration")
    }
    expect(() => new GatewayProvider({ apiKey: " ", baseUrl: BASE, model: MODEL, ledger: new GatewayLedger(ledgerFile(), 1) })).toThrow("configuration")
  })
})

describe("gateway transport", () => {
  it("sends an OpenAI-compatible request to the fixed endpoint without provider-specific fields", async () => {
    let seen: { url: string; init?: RequestInit; body: Record<string, unknown> } | undefined
    const client = make(async (url, init) => {
      seen = { url: String(url), init, body: JSON.parse(String(init?.body)) }
      return new Response(JSON.stringify(payload()))
    })
    const result = await client.complete(request, new AbortController().signal)
    expect(seen!.url).toBe("https://router.example.test/v1/chat/completions")
    expect(seen!.init?.redirect).toBe("error")
    expect((seen!.init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${KEY}`)
    expect(seen!.body).toMatchObject({ model: MODEL, temperature: 0.2, max_tokens: 1536, stream: false,
      response_format: { type: "json_object" }, tool_choice: "auto" })
    expect(seen!.body).not.toHaveProperty("thinking")
    expect(result).toMatchObject({ model: MODEL, finishReason: "tool_calls", usage: { inputTokens: 20, outputTokens: 10 },
      toolCalls: [{ id: "call_1", name: "catalog_search", arguments: { terms: ["áo"] } }] })
  })

  it("keeps the frozen 1536-token default and lets only an explicit option raise it within bounds", async () => {
    const bodies: Array<Record<string, unknown>> = []
    const fetcher = async (_url: unknown, init?: RequestInit) => { bodies.push(JSON.parse(String(init?.body))); return new Response(JSON.stringify(payload())) }
    const raised = new GatewayProvider({ apiKey: KEY, baseUrl: BASE, model: MODEL, ledger: new GatewayLedger(ledgerFile(), 5), fetcher: fetcher as typeof fetch, maxOutputTokens: 4096 })
    await raised.complete(request, new AbortController().signal)
    expect(bodies[0].max_tokens).toBe(4096)
    for (const bad of [100, 9000, 1.5]) {
      expect(() => new GatewayProvider({ apiKey: KEY, baseUrl: BASE, model: MODEL, ledger: new GatewayLedger(ledgerFile(), 5), maxOutputTokens: bad })).toThrow("configuration")
    }
  })

  it("maps failures to safe codes and never leaks the key, body or upstream detail", async () => {
    const run = async (response: () => Response | Promise<Response>) => {
      try { await make(async () => response()).complete(request, new AbortController().signal) } catch (error) { return error as Error }
      throw new Error("expected failure")
    }
    expect((await run(() => new Response(`${KEY} private-body`, { status: 401 }))).message).toContain("auth")
    expect((await run(() => new Response("{}", { status: 403 }))).message).toContain("auth")
    expect((await run(() => new Response("{}", { status: 429 }))).message).toContain("rate_limit")
    expect((await run(() => new Response("{}", { status: 502 }))).message).toContain("upstream")
    expect((await run(() => new Response("not json"))).message).toContain("invalid_response")
    expect((await run(() => new Response("x".repeat(262145)))).message).toContain("invalid_response")
    expect((await run(() => new Response(JSON.stringify(payload({ choices: [] }))))).message).toContain("invalid_response")
    expect((await run(() => new Response(JSON.stringify(payload({ choices: [{ index: 0, finish_reason: "length", message: { role: "assistant", content: "x" } }] }))))).message).toContain("truncated")
    expect((await run(() => { throw new Error(`socket ${KEY}`) })).message).toContain("network")
    for (const error of [await run(() => new Response(`${KEY} private-body`, { status: 401 })), await run(() => { throw new Error(`socket ${KEY}`) })]) {
      expect(error.message).not.toContain(KEY)
      expect(error.message).not.toContain("private-body")
    }
    const aborted = new AbortController(); aborted.abort()
    await expect(make(async () => new Response("{}")).complete(request, aborted.signal)).rejects.toThrow("timeout")
  })

  it("records which model the gateway says it served, because a router may substitute models", async () => {
    const client = make(async () => new Response(JSON.stringify(payload({ model: "some-other/backend-model" }))))
    const result = await client.complete(request, new AbortController().signal)
    expect(result.model).toBe(MODEL)
    expect(client.reportedModels()).toEqual(["some-other/backend-model"])
    expect(client.requestedModel).toBe(MODEL)
    const same = make(async () => new Response(JSON.stringify(payload())))
    await same.complete(request, new AbortController().signal)
    expect(same.reportedModels()).toEqual([MODEL])
    const hostile = make(async () => new Response(JSON.stringify(payload({ model: "x".repeat(300) }))))
    await expect(hostile.complete(request, new AbortController().signal)).rejects.toThrow("invalid_response")
  })

  it("produces model names the telemetry accepts, so traces keep working", async () => {
    const result = await make(async () => new Response(JSON.stringify(payload()))).complete(request, new AbortController().signal)
    const telemetry = new Telemetry()
    expect(() => telemetry.record({ stage: "model", status: "ok", durationMs: 1, model: result.model })).not.toThrow()
    expect(() => telemetry.record({ stage: "model", status: "ok", durationMs: 1, model: "evil model" })).toThrow()
  })
})

describe("persistent model-call ceiling", () => {
  it("counts every attempt, including failures and retries, and stops before calling once the cap is reached", async () => {
    let calls = 0
    const client = make(async () => { calls++; return new Response("{}", { status: 502 }) }, 3)
    for (let i = 0; i < 3; i++) { await expect(client.complete(request, new AbortController().signal)).rejects.toThrow("upstream") }
    await expect(client.complete(request, new AbortController().signal)).rejects.toThrow("budget_exceeded")
    expect(calls).toBe(3)
    expect(new GatewayLedger(ledgerFile(), 3).used()).toBe(3)
  })

  it("persists across provider instances and processes", async () => {
    const ok = async () => new Response(JSON.stringify(payload()))
    await make(ok, 2).complete(request, new AbortController().signal)
    await make(ok, 2).complete(request, new AbortController().signal)
    await expect(make(ok, 2).complete(request, new AbortController().signal)).rejects.toThrow("budget_exceeded")
    expect(new GatewayLedger(ledgerFile(), 2).remaining()).toBe(0)
  })

  it("stores only a timestamp and the model, never keys, messages or responses", async () => {
    await make(async () => new Response(JSON.stringify(payload()))).complete(request, new AbortController().signal)
    const text = fs.readFileSync(ledgerFile(), "utf8")
    expect(text).not.toContain(KEY)
    expect(text).not.toContain("Tìm áo")
    expect(text).not.toContain("catalog_search")
    const row = JSON.parse(text.trim())
    expect(Object.keys(row).sort()).toEqual(["model", "ts"])
  })

  it("refuses to run without an explicit positive integer cap and fails closed on a corrupt ledger", () => {
    for (const cap of [0, -1, 1.5, Number.NaN]) { expect(() => new GatewayLedger(ledgerFile(), cap)).toThrow("configuration") }
    fs.writeFileSync(ledgerFile(), '{"ts":"2026-10-20T00:00:00Z","model":"x"}\nnot json\n')
    expect(() => new GatewayLedger(ledgerFile(), 5).used()).toThrow("configuration")
  })

  it("is wired into the bounded retry loop: a retried transient failure uses two ledger entries", async () => {
    let n = 0
    const client = make(async () => { n++; return n === 1 ? new Response("{}", { status: 429 }) : new Response(JSON.stringify(payload())) })
    const result = await callModel(client, request, new Budget())
    expect(result.toolCalls).toHaveLength(1)
    expect(new GatewayLedger(ledgerFile(), 10).used()).toBe(2)
  })
})

describe("environment wiring", () => {
  const env = (extra: Record<string, string | undefined> = {}) => ({ AI_PROVIDER: "openai-compatible", AI_GATEWAY_BASE_URL: BASE,
    AI_GATEWAY_API_KEY: KEY, AI_MODEL: MODEL, AI_GATEWAY_MAX_MODEL_CALLS: "300", ...extra })
  it("requires every setting explicitly, with no defaults for the cap", () => {
    expect(gatewayFromEnv(env(), ledgerFile()).requestedModel).toBe(MODEL)
    for (const missing of ["AI_GATEWAY_BASE_URL", "AI_GATEWAY_API_KEY", "AI_MODEL", "AI_GATEWAY_MAX_MODEL_CALLS"]) {
      expect(() => gatewayFromEnv(env({ [missing]: undefined }), ledgerFile())).toThrow("configuration")
    }
    expect(() => gatewayFromEnv(env({ AI_PROVIDER: "deepseek" }), ledgerFile())).toThrow("configuration")
    expect(() => gatewayFromEnv(env({ AI_GATEWAY_MAX_MODEL_CALLS: "abc" }), ledgerFile())).toThrow("configuration")
    expect(() => gatewayFromEnv(env({ AI_GATEWAY_MAX_MODEL_CALLS: "0" }), ledgerFile())).toThrow("configuration")
  })
})

describe("dedicated gateway env file", () => {
  it("reads only the five known names, ignores comments and unknown names, strips quotes and tolerates a missing file", () => {
    expect(loadGatewayEnv(path.join(dir, "missing"))).toEqual({})
    const file = path.join(dir, ".env.gateway")
    fs.writeFileSync(file, ["# comment", "", "AI_PROVIDER=openai-compatible", `AI_GATEWAY_BASE_URL="${BASE}"`, `AI_GATEWAY_API_KEY='${KEY}'`,
      "AI_MODEL = " + MODEL, "AI_GATEWAY_MAX_MODEL_CALLS=300", "DATABASE_URL=postgres://secret", "NODE_OPTIONS=--evil", "lowercase=x"].join("\n"))
    expect(loadGatewayEnv(file)).toEqual({ AI_PROVIDER: "openai-compatible", AI_GATEWAY_BASE_URL: BASE, AI_GATEWAY_API_KEY: KEY,
      AI_MODEL: MODEL, AI_GATEWAY_MAX_MODEL_CALLS: "300" })
  })

  it("exposes ledger status for the run summary", async () => {
    const client = make(async () => new Response(JSON.stringify(payload())), 5)
    await client.complete(request, new AbortController().signal)
    expect(client.ledgerStatus()).toEqual({ used: 1, remaining: 4, limit: 5 })
  })
})
