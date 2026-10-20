import { runtimeConfiguration } from "../runtime-configuration"
import { callPython } from "../python-bridge/client"

const sales = { regionId: "reg1", salesChannelId: "sc1", currency: "VND" }
const chat = { version: "python-chat-v1" as const, traceId: "trace1", message: "Tìm áo",
  sales, state: { conditions: null, history: [] } }
const result = { reply: "Bạn cần tìm gì?", productIds: [], citations: [], traceId: "trace1",
  nextState: { conditions: null, history: [] },
  usage: { modelCalls: 1, toolCalls: 0, retries: 0, totalMs: 1, inputTokens: null, outputTokens: null, costUsd: null } }
const envelope = () => ({ version: "python-medusa-v1" as const, chat,
  authority: { leaseId: "unit", issuedAt: Date.now(), expiresAt: Date.now() + 20000 } })
const token = "ephemeral-unit-token-32-characters-long"

describe("deployment-wide runtime configuration (B1 default, B2 opt-in)", () => {
  afterEach(() => { delete process.env.AI_RUNTIME_CONFIGURATION; delete process.env.AI_PYTHON_CHECKPOINT_MODE })

  it("defaults to B1 and exposes B2 only when the deployment asks for it", () => {
    expect(runtimeConfiguration({})).toEqual({ configurationId: "B1", promptVersion: "b1-p03-v1" })
    expect(runtimeConfiguration({ AI_RUNTIME_CONFIGURATION: "B1" })).toEqual({ configurationId: "B1", promptVersion: "b1-p03-v1" })
    expect(runtimeConfiguration({ AI_RUNTIME_CONFIGURATION: "B2" })).toEqual({ configurationId: "B2", promptVersion: "b2-pl12-v1" })
  })

  it.each(["B0", "B3", "", " B2", "b2", "B2 "])("rejects the unknown value %j", (value) => {
    expect(() => runtimeConfiguration({ AI_RUNTIME_CONFIGURATION: value })).toThrow("configuration")
  })

  it("fails closed when B2 is combined with native checkpoints, which have their own graph", () => {
    expect(() => runtimeConfiguration({ AI_RUNTIME_CONFIGURATION: "B2", AI_PYTHON_CHECKPOINT_MODE: "postgres" })).toThrow("configuration")
    expect(runtimeConfiguration({ AI_RUNTIME_CONFIGURATION: "B2", AI_PYTHON_CHECKPOINT_MODE: "off" }).configurationId).toBe("B2")
    expect(runtimeConfiguration({ AI_RUNTIME_CONFIGURATION: "B1", AI_PYTHON_CHECKPOINT_MODE: "postgres" }).configurationId).toBe("B1")
  })

  it("is read from the server environment only and tells Python which configuration it expects", async () => {
    const seen: string[] = []
    const fetcher = async (_url: unknown, options?: RequestInit) => {
      seen.push(String((options?.headers as Record<string, string>)["x-ai-configuration"]))
      return new Response(JSON.stringify(result))
    }
    await callPython(envelope(), "http://127.0.0.1:9999", token, fetcher as typeof fetch)
    process.env.AI_RUNTIME_CONFIGURATION = "B2"
    await callPython(envelope(), "http://127.0.0.1:9999", token, fetcher as typeof fetch)
    expect(seen).toEqual(["B1", "B2"])
  })
})
