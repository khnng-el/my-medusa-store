import { LeaseRegistry } from "../python-bridge/lease"
import { turnContextDigest, turnId, TurnReserveSchema } from "../execution/contracts"

const session = { id: "session_test", sales: { regionId: "region_test", salesChannelId: "channel_test", currency: "VND" },
  configurationId: "B1" as const, promptVersion: "prompt_test", state: { conditions: null, history: [] }, revision: 0,
  expiresAt: new Date(100000) }
const context = { sessionId: session.id, sales: session.sales, configurationId: session.configurationId,
  promptVersion: session.promptVersion, state: session.state, policyGeneration: null, vectorAuthority: null,
  memory: null, checkpointRuntime: null }

describe("durable turn boundaries", () => {
  it("binds all current execution context and mode without accepting injected identity", () => {
    const digest = turnContextDigest(context)
    expect(digest).toMatch(/^[a-f0-9]{64}$/)
    for (const patch of [{ promptVersion: "new_prompt" }, { sales: { ...session.sales, currency: "USD" } },
      { state: { conditions: null, history: [{ role: "user", content: "new" }] } },
      { checkpointRuntime: "py_rt_" + "a".repeat(64) }, { policyGeneration: "pysnap_" + "b".repeat(64) },
      { memory: { version: "shopping-memory-v1", snapshot: null } }]) {
      expect(turnContextDigest({ ...context, ...patch })).not.toBe(digest)
    }
    expect(() => turnContextDigest({ ...context, capability: "private" })).toThrow()
  })
  it("separates request namespaces across sessions and refuses client quota/fence fields", () => {
    expect(turnId("session_a", "request1")).not.toBe(turnId("session_b", "request1"))
    expect(turnId("session_a", "request1")).not.toBe(turnId("session_a", "request2"))
    const input = { sessionId: "session_a", credentials: { capability: "secret", allowedSalesChannelIds: ["channel_a"] },
      requestId: "request1", expectedRevision: 0, message: "Hello", native: false, contextDigest: "a".repeat(64),
      sessionDigest: "b".repeat(64), memoryDigest: null, traceId: "trace1" }
    expect(TurnReserveSchema.safeParse(input).success).toBe(true)
    for (const patch of [{ fence: 1 }, { quota: 0 }, { deadlineAt: 100000 }, { expectedRevision: -1 }]) {
      expect(TurnReserveSchema.safeParse({ ...input, ...patch }).success).toBe(false)
    }
  })
  it("caps a reissued lease to the original deadline and session expiry", () => {
    const registry = new LeaseRegistry(() => 1000)
    const authority = registry.issue(session, { capability: "test" }, "trace1", null, undefined, undefined, 1500)
    expect(authority).toMatchObject({ issuedAt: 1000, expiresAt: 1500 })
    registry.revoke(authority.leaseId)
    expect(registry.issue({ ...session, expiresAt: new Date(1200) }, { capability: "test" }, "trace2",
      null, undefined, undefined, 1500).expiresAt).toBe(1200)
    expect(() => new LeaseRegistry(() => 2000).issue(session, { capability: "test" }, "late",
      null, undefined, undefined, 1500)).toThrow("auth")
  })
})
