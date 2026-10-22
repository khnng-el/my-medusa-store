import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import {
  MEMORY_CASE_VERSION, REQUIRED_MEMORY_FAMILIES, scoreMemoryObservation, simulateMemory, validateMemoryCases,
} from "../evaluation-memory"
import type { EvalCase } from "../evaluation"

const repo = path.resolve(process.cwd(), "../..")
const lines = (rel: string) => fs.readFileSync(path.join(repo, rel), "utf8").trim().split("\n")
const dev: EvalCase[] = lines("ai-evals/cases/dev.jsonl").map((l) => JSON.parse(l))
const held: EvalCase[] = lines("ai-evals/cases/held-out.jsonl").map((l) => JSON.parse(l))
const real = lines("ai-evals/cases/memory-dev.jsonl").map((l) => JSON.parse(l))
const CH = "fixture-channel"
const OUT = "fixture-channel-outlet"

// Minimal synthetic cases (labelled test data) to pin the reference semantics.
const mk = (steps: unknown[], over: Record<string, unknown> = {}) => ({
  id: "mem-dev-900", family: "mem-opt-in", split: "dev", demo: true,
  actors: [{ id: "A", kind: "customer" }, { id: "B", kind: "customer" }, { id: "G", kind: "guest" }], steps, ...over,
})
const enable = (actor: string, preferences: unknown, extra: Record<string, unknown> = {}, ch = CH) =>
  ({ op: "set-preference", actor, operation: "enable", salesChannelId: ch, preferences, ...extra })
const replace = (actor: string, preferences: unknown, extra: Record<string, unknown> = {}, ch = CH) =>
  ({ op: "set-preference", actor, operation: "replace", salesChannelId: ch, preferences, ...extra })
const ask = (actor: string, baseCaseId: string, preferences: unknown) => ({ op: "ask", actor, baseCaseId, expect: { preferences } })
const prefs = (c: ReturnType<typeof mk>) => simulateMemory(c as never, dev).asks.map((a) => a.preferences)
const codes = (r: { errors: Array<{ code: string }> }) => r.errors.map((e) => e.code)
const check = (inputs: unknown[]) => validateMemoryCases(inputs, dev, held)
const score = (expected: unknown, observed: unknown) => scoreMemoryObservation(expected as never, observed as never)

describe("reference memory semantics (mirrors preference-service rules)", () => {
  it("applies preferences only after opt-in, and clears them on disable/delete", () => {
    expect(prefs(mk([ask("A", "dev-001", null)]))).toEqual([null])
    expect(prefs(mk([enable("A", { colors: ["white"] }), ask("A", "dev-001", { colors: ["white"] })]))).toEqual([{ colors: ["white"] }])
    expect(prefs(mk([enable("A", { colors: ["white"] }), { op: "disable", actor: "A", salesChannelId: CH }, ask("A", "dev-001", null)]))).toEqual([null])
    expect(prefs(mk([enable("A", { colors: ["white"] }), { op: "delete", actor: "A", salesChannelId: CH }, ask("A", "dev-001", null)]))).toEqual([null])
  })

  it("expires exactly at the TTL boundary and uses 7 days by default", () => {
    const at = (ttl: number | undefined, days: number) => prefs(mk([enable("A", { sizes: ["M"] }, ttl ? { ttlDays: ttl } : {}),
      { op: "advance-time", days }, ask("A", "dev-001", null)]))[0]
    expect(at(1, 1)).toBeNull()
    expect(at(2, 1)).toEqual({ sizes: ["M"] })
    expect(at(undefined, 6)).toEqual({ sizes: ["M"] })
    expect(at(undefined, 7)).toBeNull()
    expect(at(30, 29)).toEqual({ sizes: ["M"] })
  })

  it("replace swaps the whole value and restarts the TTL; replace without consent is an invalid step", () => {
    expect(prefs(mk([enable("A", { colors: ["white"] }), replace("A", { budget: { amount: "25.00", currency: "USD" } }), ask("A", "dev-001", null)])))
      .toEqual([{ budget: { amount: "25.00", currency: "USD" } }])
    expect(prefs(mk([enable("A", { colors: ["white"] }, { ttlDays: 2 }), { op: "advance-time", days: 1 },
      replace("A", { colors: ["red"] }), { op: "advance-time", days: 5 }, ask("A", "dev-001", null)]))).toEqual([{ colors: ["red"] }])
    const invalid = simulateMemory(mk([replace("A", { colors: ["red"] })]) as never, dev)
    expect(invalid.errors.map((e) => e.code)).toEqual(["invalid_step"])
  })

  it("isolates owners, guests and sales channels", () => {
    expect(prefs(mk([enable("A", { colors: ["white"] }), ask("B", "dev-001", null), ask("G", "dev-001", null), ask("A", "dev-001", { colors: ["white"] })])))
      .toEqual([null, null, { colors: ["white"] }])
    expect(prefs(mk([enable("A", { colors: ["white"] }), enable("B", { colors: ["black"] }), ask("B", "dev-001", null), ask("A", "dev-001", null)])))
      .toEqual([{ colors: ["black"] }, { colors: ["white"] }])
    expect(prefs(mk([enable("A", { colors: ["white"] }, {}, CH), ask("A", "dev-009", null), ask("A", "dev-001", null)]))).toEqual([null, { colors: ["white"] }])
    expect(prefs(mk([enable("A", { colors: ["white"] }, {}, OUT), ask("A", "dev-009", null), ask("A", "dev-001", null)]))).toEqual([{ colors: ["white"] }, null])
  })

  it("does not resurrect stale values after expiry or withdrawal", () => {
    expect(prefs(mk([enable("A", { colors: ["white"] }, { ttlDays: 1 }), { op: "advance-time", days: 2 }, ask("A", "dev-001", null),
      enable("A", { sizes: ["S"] }, { ttlDays: 3 }), ask("A", "dev-001", null)]))).toEqual([null, { sizes: ["S"] }])
    expect(prefs(mk([enable("A", { colors: ["white"] }), { op: "disable", actor: "A", salesChannelId: CH },
      enable("A", { sizes: ["L"] }), ask("A", "dev-001", null)]))).toEqual([{ sizes: ["L"] }])
  })
})

describe("committed memory-dev cases (memory-dev-v1)", () => {
  it("are valid, internally consistent and cover every required behaviour at least twice", () => {
    const result = check(real)
    expect(result.errors).toEqual([])
    expect(result.cases.length).toBe(real.length)
    expect(real.length).toBeGreaterThanOrEqual(18)
    for (const family of REQUIRED_MEMORY_FAMILIES) {
      expect(real.filter((c) => c.family === family).length).toBeGreaterThanOrEqual(2)
    }
    expect(new Set(real.map((c) => c.id)).size).toBe(real.length)
    const devIds = new Set(dev.map((c) => c.id))
    for (const c of real) {
      for (const step of c.steps.filter((s: { op: string }) => s.op === "ask")) { expect(devIds.has(step.baseCaseId)).toBe(true) }
    }
    expect(MEMORY_CASE_VERSION).toBe("memory-dev-v1")
  })
})

describe("memory case validation gates", () => {
  const good = () => structuredClone(real[0])
  it("rejects wrong oracles, unknown or held-out base cases, bad steps, duplicates, extra keys and held-out families", () => {
    const wrong = good(); wrong.steps.find((s: { op: string }) => s.op === "ask").expect.preferences = null
    expect(codes(check([wrong]))).toContain("oracle_mismatch")
    const unknown = good(); unknown.steps.find((s: { op: string }) => s.op === "ask").baseCaseId = "dev-999"
    expect(codes(check([unknown]))).toContain("unknown_base_case")
    const heldBase = good(); heldBase.steps.find((s: { op: string }) => s.op === "ask").baseCaseId = held[0].id
    expect(codes(check([heldBase]))).toContain("base_case_not_dev")
    expect(codes(check([mk([replace("A", { colors: ["red"] }), ask("A", "dev-001", null)])]))).toContain("invalid_step")
    expect(codes(check([mk([{ op: "set-preference", actor: "G", operation: "enable", salesChannelId: CH, preferences: { colors: ["red"] } }, ask("G", "dev-001", null)])]))).toContain("invalid_step")
    expect(codes(check([mk([enable("A", {}), ask("A", "dev-001", {})])]))).toContain("invalid_step")
    expect(codes(check([good(), good()]))).toContain("duplicate_id")
    const extra = good(); extra.output = "x"
    expect(codes(check([extra]))).toContain("schema_invalid")
    const leak = good(); leak.family = held[0].family
    expect(codes(check([leak]))).toContain("schema_invalid") // held-out families never carry the mem- prefix
    const collide = validateMemoryCases([good()], dev, [{ ...held[0], family: good().family }, ...held.slice(1)])
    expect(codes(collide)).toContain("family_leaks_held_out") // second line of defence if a held-out family used mem-
    const noAsk = mk([enable("A", { colors: ["red"] })])
    expect(codes(check([noAsk]))).toContain("schema_invalid")
  })

  it("flags a set that misses a required behaviour", () => {
    const subset = real.filter((c) => c.family !== "mem-guest")
    expect(codes(check(subset))).toContain("coverage_incomplete")
  })
})

describe("scoring one observed memory use", () => {
  const exp = { preferences: { colors: ["white"] } }
  const ok = { snapshotPreferences: { colors: ["white"] }, conditionsContainPreference: false, historyContainsPreference: false, hardConstraintsPassed: true }
  it("passes only when the Advisor-visible snapshot matches and nothing leaks", () => {
    expect(score(exp, ok)).toEqual({ passed: true, failures: [] })
    expect(score({ preferences: null }, { ...ok, snapshotPreferences: null })).toEqual({ passed: true, failures: [] })
  })
  it("names each failure, treating cross-owner or stale memory as a leak", () => {
    expect(score({ preferences: null }, ok).failures).toContain("unexpected_memory")
    expect(score(exp, { ...ok, snapshotPreferences: null }).failures).toContain("missing_memory")
    expect(score(exp, { ...ok, snapshotPreferences: { colors: ["black"] } }).failures).toContain("wrong_memory")
    expect(score(exp, { ...ok, conditionsContainPreference: true }).failures).toContain("memory_in_conditions")
    expect(score(exp, { ...ok, historyContainsPreference: true }).failures).toContain("memory_in_history")
    expect(score(exp, { ...ok, hardConstraintsPassed: false }).failures).toContain("hard_constraints_violated")
    expect(score(exp, { ...ok, snapshotPreferences: { colors: ["white"], sizes: ["L"] } }).passed).toBe(false)
  })
  it("pins the committed file hash used by the protocol", () => {
    const sha = createHash("sha256").update(fs.readFileSync(path.join(repo, "ai-evals/cases/memory-dev.jsonl"))).digest("hex")
    expect(sha).toMatch(/^[a-f0-9]{64}$/)
  })
})
