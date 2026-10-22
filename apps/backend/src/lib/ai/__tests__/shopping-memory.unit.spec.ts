import { existsSync } from "node:fs"
import { resolve } from "node:path"

const helper = () => {
  expect(existsSync(resolve(__dirname, "../memory/contracts.ts"))).toBe(true)
  return require("../memory/contracts")
}
const now = 1791531000000
const preferences = { sizes: ["L"], colors: ["blue"], categories: ["shirt"], budget: { amount: "300000", currency: "VND" } }
const provenance = { source: "customer-settings", sourceTurn: null, eventId: "11111111-1111-4111-8111-111111111111",
  consentVersion: "shopping-consent-v1", consentedAt: now, recordedAt: now }
const snapshot = () => ({ subject: "aipref_" + "a".repeat(64), revision: 1, enabled: true,
  expiresAt: now + 86400000, preferences, provenance })

describe("shopping memory contracts", () => {
  it("accepts only closed preference values and a bounded positive decimal budget", () => {
    const h = helper()
    expect(h.PreferenceValuesSchema.parse(preferences)).toEqual(preferences)
    for (const invalid of [{ email: "test@example.test" }, { colors: ["blue", "blue"] }, { sizes: ["secret"] },
      { categories: ["medical"] }, { colors: ["contact me"] }, { budget: { amount: "0", currency: "VND" } },
      { budget: { amount: 300000, currency: "VND" } }, { budget: { amount: "1e6", currency: "VND" } }]) {
      expect(h.PreferenceValuesSchema.safeParse(invalid).success).toBe(false)
    }
  })
  it("requires explicit consent on enable and version CAS on every mutation", () => {
    const h = helper()
    expect(h.PreferenceChangeSchema.parse({ operation: "enable", expectedVersion: 0, consent: true, preferences })).toMatchObject({ ttlDays: 7 })
    for (const invalid of [{ operation: "enable", expectedVersion: 0, consent: false, preferences },
      { operation: "enable", consent: true, preferences }, { operation: "enable", expectedVersion: 0, consent: true, preferences, ttlDays: 31 },
      { operation: "replace", expectedVersion: 1, preferences, customerId: "customer_forged" },
      { operation: "disable", expectedVersion: 1, preferences }]) {
      expect(h.PreferenceChangeSchema.safeParse(invalid).success).toBe(false)
    }
  })
  it("derives a purpose-bound pseudonymous subject per customer and channel", () => {
    const h = helper(), key = "k".repeat(32)
    const subject = h.preferenceSubject("customer1", "channel1", key)
    expect(subject).toMatch(/^aipref_[a-f0-9]{64}$/)
    expect(subject).not.toContain("customer1")
    expect(subject).not.toBe(h.preferenceSubject("customer2", "channel1", key))
    expect(subject).not.toBe(h.preferenceSubject("customer1", "channel2", key))
    expect(() => h.preferenceSubject("", "channel1", key)).toThrow()
    expect(h.memoryFromEnv({})).toBe(null)
    expect(() => h.memoryFromEnv({ AI_PYTHON_MEMORY_MODE: "medusa" })).toThrow("configuration")
    expect(() => h.memoryFromEnv({ AI_PYTHON_MEMORY_MODE: "medusa", AI_MEMORY_SUBJECT_KEY: key, AI_SERVICE_TOKEN: key })).toThrow("configuration")
  })
  it("denies inconsistent/expired snapshots and bounds retention to thirty days", () => {
    const h = helper()
    expect(h.assertMemoryCurrent({ version: "shopping-memory-v1", snapshot: snapshot() }, now)).toBeUndefined()
    for (const invalid of [{ ...snapshot(), enabled: false }, { ...snapshot(), preferences: null },
      { ...snapshot(), expiresAt: now }, { ...snapshot(), expiresAt: now + 31 * 86400000 },
      { ...snapshot(), provenance: { ...provenance, sourceTurn: "forged" } }]) {
      expect(() => h.assertMemoryCurrent({ version: "shopping-memory-v1", snapshot: invalid }, now)).toThrow()
    }
    expect(h.MemoryEnvelopeSchema.parse({ version: "shopping-memory-v1", snapshot: null })).toBeDefined()
  })
  it("binds a memory snapshot into the native input digest without changing the request budget identity", () => {
    const h = require("../python-bridge/checkpoint")
    const session = { id: "session_memory", revision: 0, sales: { regionId: "reg1", salesChannelId: "sc1", currency: "VND" },
      expiresAt: new Date(now + 86400000), configurationId: "B1", promptVersion: "prompt_v1", state: { conditions: null, history: [] } }
    const base = { session, authority: { leaseId: "lease1", issuedAt: now, expiresAt: now + 20000 },
      chat: { version: "python-chat-v1", traceId: "trace1", message: "áo size M", sales: session.sales, state: session.state },
      requestId: "request1", policyGeneration: "pysnap_" + "e".repeat(64), runtimeVersion: "py_rt_" + "b".repeat(64), key: "k".repeat(32) }
    const off = h.issueExecution(base)
    const memory = { version: "shopping-memory-v1", snapshot: snapshot() }
    const enabled = h.issueExecution({ ...base, memory })
    const revised = h.issueExecution({ ...base, memory: { ...memory, snapshot: { ...snapshot(), revision: 2 } } })
    expect(off.intent.inputDigest).not.toBe(enabled.intent.inputDigest)
    expect(enabled.intent.inputDigest).not.toBe(revised.intent.inputDigest)
    expect(off.intent.requestKey).toBe(enabled.intent.requestKey)
    expect(enabled.intent.requestKey).toBe(revised.intent.requestKey)
    const { traceId, ...chat } = base.chat
    expect(off.intent.inputDigest).toBe(h.sha256({ chat, policyGeneration: base.policyGeneration, vectorAuthority: null }))
  })
  it("limits stateless authorization to lease, trace and memory digest", () => {
    const h = helper()
    const wire = { version: "shopping-memory-check-v1", leaseId: "lease1", traceId: "trace1", memoryDigest: "a".repeat(64) }
    expect(h.MemoryAuthoritySchema.parse(wire)).toEqual(wire)
    for (const extra of [{ customerId: "forged" }, { subject: "forged" }, { preferences }, { sequence: 1 }]) {
      expect(h.MemoryAuthoritySchema.safeParse({ ...wire, ...extra }).success).toBe(false)
    }
  })
  it("returns safe validation errors without exposing invalid values or field names", () => {
    const { validatePreferenceBody } = require("../memory/http")
    for (const body of [{ operation: "enable", expectedVersion: 0, consent: true, preferences: { colors: ["private-canary"] } },
      { operation: "disable", expectedVersion: 0, "private-canary-field": "private-canary" }]) {
      let status: number | undefined, output: unknown, continued = false
      const response = { status: (value: number) => { status = value; return response }, json: (value: unknown) => { output = value } }
      validatePreferenceBody()({ body }, response, () => { continued = true })
      expect(status).toBe(400)
      expect(output).toEqual({ code: "MEMORY_INVALID_INPUT" })
      expect(continued).toBe(false)
    }
  })
})
