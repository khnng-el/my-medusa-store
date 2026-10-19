import { existsSync } from "node:fs"
import { resolve } from "node:path"
import { createHmac } from "node:crypto"

const helper = () => {
  expect(existsSync(resolve(__dirname, "../python-bridge/checkpoint.ts"))).toBe(true)
  return require("../python-bridge/checkpoint")
}
const key = "a".repeat(32)
const runtime = "py_rt_" + "b".repeat(64)
const session = { id: "session_test", revision: 0, sales: { regionId: "reg1", salesChannelId: "sc1", currency: "VND" },
  expiresAt: new Date(1000000), configurationId: "B1", promptVersion: "prompt_v1", state: { conditions: null, history: [] } }
const authority = { leaseId: "lease_test", issuedAt: 1000, expiresAt: 20000 }
const chat = { version: "python-chat-v1", traceId: "trace_test", message: "Đổi trả áo?", sales: session.sales, state: session.state }
const seal = () => helper().issueExecution({ session, authority, chat, requestId: "request_1",
  policyGeneration: "pysnap_" + "e".repeat(64), runtimeVersion: runtime, key })

describe("checkpoint authority transport", () => {
  it("validates a signed cumulative receipt against attempt delta and result core", () => {
    const h = helper(), execution = seal()
    const result = { reply: "Đổi trả", productIds: [], citations: [], traceId: "trace_test",
      nextState: { conditions: null, history: [] }, usage: { modelCalls: 4, toolCalls: 2, retries: 0, totalMs: 50,
        inputTokens: null, outputTokens: null, costUsd: null } }
    const { usage, ...core } = result
    const body = { version: "checkpoint-receipt-v1", runId: "11111111-1111-4111-8111-111111111111",
      threadId: "22222222-2222-4222-8222-222222222222", leaseId: execution.leaseId, traceId: execution.traceId,
      bindingDigest: h.bindingDigest(execution.proof.binding), sessionRevision: 0, intent: execution.intent,
      startedAt: 1000, deadlineAt: 20000, attemptUsage: { modelCalls: 2, toolCalls: 1, retries: 0 },
      usage: { modelCalls: 4, toolCalls: 2, retries: 0 }, resultDigest: h.sha256(core) }
    const receipt = { ...body, signature: h.signCheckpoint(body, key) }
    expect(h.verifyReceipt(receipt, execution, result, key, 1, 1050)).toEqual(receipt)
    expect(() => h.verifyReceipt(receipt, execution, result, key, 2, 1050)).toThrow("invalid_response")
    expect(() => h.verifyReceipt(receipt, execution, { ...result, reply: "forged" }, key, 1, 1050)).toThrow("invalid_response")
  })
  it("canonicalizes Vietnamese exactly and omits only chat trace from input identity", () => {
    const h = helper()
    expect(h.canonical({ z: "Đổi trả", a: { x: null, b: 2 } })).toBe('{"a":{"b":2,"x":null},"z":"Đổi trả"}')
    const execution = seal()
    const { signature, ...payload } = execution
    expect(signature).toBe(createHmac("sha256", key).update(h.canonical(payload)).digest("hex"))
    const same = h.issueExecution({ session, authority, chat: { ...chat, traceId: "fresh_trace" }, requestId: "request_1",
      policyGeneration: execution.policyGeneration, runtimeVersion: runtime, key })
    expect(same.intent).toEqual(execution.intent)
    expect(JSON.stringify(execution)).not.toContain("capability")
  })
  it("rejects tampered intent, purpose, trace, scope and expiry", () => {
    const h = helper(), execution = seal()
    expect(h.verifyExecution(execution, key, 1000)).toEqual(execution)
    for (const patch of [{ intent: { ...execution.intent, requestKey: "f".repeat(64) } },
      { purpose: "delete" }, { traceId: "other" }, { policyGeneration: "pysnap_" + "f".repeat(64) }]) {
      expect(() => h.verifyExecution({ ...execution, ...patch }, key, 1000)).toThrow("auth")
    }
    expect(() => h.verifyExecution(execution, key, 20000)).toThrow("auth")
  })
  it("uses a separate deletion envelope and explicit mode configuration", () => {
    const h = helper(), deletion = h.issueDeletion(session, runtime, key, 1000)
    expect(h.verifyDeletion(deletion, key, 1000)).toEqual(deletion)
    expect(() => h.verifyExecution(deletion, key, 1000)).toThrow("auth")
    expect(h.checkpointFromEnv({})).toBe(null)
    expect(() => h.checkpointFromEnv({ AI_PYTHON_CHECKPOINT_MODE: "postgres" })).toThrow("configuration")
  })
})
