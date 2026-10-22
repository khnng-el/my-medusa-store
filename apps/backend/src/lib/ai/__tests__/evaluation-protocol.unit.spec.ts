import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import { checkProtocol, freezeProtocol, pendingItems, PROTOCOL_VERSION } from "../evaluation-protocol"

const repo = path.resolve(process.cwd(), "../..")
const read = (rel: string) => fs.readFileSync(path.join(repo, rel), "utf8")
const sha = (text: string) => createHash("sha256").update(text).digest("hex")
const devText = read("ai-evals/cases/dev.jsonl")
const heldText = read("ai-evals/cases/held-out.jsonl")
const memoryText = read("ai-evals/cases/memory-dev.jsonl")
const draft = () => JSON.parse(read("ai-evals/manifests/protocol/evaluation-protocol-v1.json"))
const ctx = (runs: Array<{ runId: string; configurationId: string; heldOutExecuted: boolean }> = []) =>
  ({ devText, heldText, memoryText, runs })
const codes = (r: { errors: Array<{ code: string }> }) => r.errors.map((e) => e.code)

// The committed manifest as it was before the pilot filled the pending items (synthetic blanking for the tests).
function blank() {
  const m = draft()
  m.shared.model = null; m.shared.toolContractVersion = null; m.shared.generation = null; m.shared.ceilings = null
  m.shared.pricing = null; m.audit.seed = null
  m.perConfig = { B0: { promptVersion: null }, B1: { promptVersion: null }, B2: { promptVersion: null } }
  m.readiness = { b2Implemented: true, liveProviderPilotDone: false, humanRubricAvailable: false, allEngineeringGatesVerified: false }
  return m
}

// Fully specified synthetic manifest (labelled test data): everything pending in the real draft is filled.
function complete() {
  const m = draft()
  m.shared.model = "synthetic-test-model"
  m.shared.toolContractVersion = "synthetic-tools-v1"
  m.perConfig = { B0: { promptVersion: "syn-b0" }, B1: { promptVersion: "syn-b1" }, B2: { promptVersion: "syn-b2" } }
  m.shared.generation = { temperature: 0.2, maxOutputTokens: 1536 }
  m.shared.ceilings = { maxModelCalls: 12, maxToolCalls: 12, deadlineMs: 60000 }
  m.shared.pricing = { verified: true, source: "synthetic-test" }
  m.audit.seed = "synthetic-audit-seed"
  m.readiness = { b2Implemented: true, liveProviderPilotDone: true, humanRubricAvailable: true, allEngineeringGatesVerified: true }
  return m
}

describe("evaluation protocol check and freeze (PL12-S2)", () => {
  it("the committed draft is valid, unfrozen and lists what blocks a freeze", () => {
    const result = checkProtocol(blank(), ctx())
    expect(result.errors).toEqual([])
    expect(result.freezable).toBe(false)
    expect(checkProtocol(draft(), ctx()).errors).toEqual([])
    expect(result.pending).toEqual(expect.arrayContaining([
      "shared.model", "shared.toolContractVersion", "perConfig.B0.promptVersion", "perConfig.B1.promptVersion", "perConfig.B2.promptVersion", "shared.generation", "shared.ceilings", "shared.pricing", "audit.seed",
      "readiness.liveProviderPilotDone",
      "readiness.humanRubricAvailable", "readiness.allEngineeringGatesVerified",
    ]))
    expect(result.pending).not.toContain("readiness.b2Implemented")
    expect(result.pending).not.toContain("studies.memory.cases")
    expect(draft().readiness.b2Implemented).toBe(true)
    expect(draft().protocolVersion).toBe(PROTOCOL_VERSION)
    expect(draft().status).toBe("draft")
  })

  it("binds the protocol to the exact case files and 60/60 split", () => {
    expect(codes(checkProtocol({ ...draft(), caseSets: { ...draft().caseSets, devSha256: "0".repeat(64) } }, ctx()))).toContain("case_hash_mismatch")
    expect(codes(checkProtocol({ ...draft(), caseSets: { ...draft().caseSets, heldOutSha256: "f".repeat(64) } }, ctx()))).toContain("case_hash_mismatch")
    expect(codes(checkProtocol(draft(), { ...ctx(), devText: devText + devText.split("\n")[0] + "\n" }))).toContain("case_hash_mismatch")
    expect(codes(checkProtocol({ ...draft(), caseSets: { ...draft().caseSets, devCount: 59 } }, ctx()))).toContain("case_count_mismatch")
  })

  it("keeps the three configurations fair: only the declared ablation differs and the validator stays", () => {
    const m = draft()
    expect(Object.keys(m.configurations)).toEqual(["B0", "B1", "B2"])
    expect(m.configurations.B2.removed).toEqual(["advisor-agent"])
    expect(m.configurations.B0.removed).toEqual([])
    const noValidator = structuredClone(m); noValidator.configurations.B2.validatorRetained = false
    expect(codes(checkProtocol(noValidator, ctx()))).toContain("schema_invalid")
    const twoRemoved = structuredClone(m); twoRemoved.configurations.B2.removed = ["advisor-agent", "support-agent"]
    expect(codes(checkProtocol(twoRemoved, ctx()))).toContain("schema_invalid")
    const b1Ablated = structuredClone(m); b1Ablated.configurations.B1.removed = ["advisor-agent"]
    expect(codes(checkProtocol(b1Ablated, ctx()))).toContain("schema_invalid")
    const extra = structuredClone(m); extra.configurations.B3 = extra.configurations.B2
    expect(codes(checkProtocol(extra, ctx()))).toContain("schema_invalid")
    const perConfigShared = structuredClone(m); perConfigShared.perConfig.B0.model = "other"
    expect(codes(checkProtocol(perConfigShared, ctx()))).toContain("schema_invalid")
  })

  it("binds the memory study to the exact memory-dev case file", () => {
    expect(draft().studies.memory.cases).toMatchObject({ version: "memory-dev-v1", count: memoryText.trim().split("\n").length })
    expect(codes(checkProtocol(draft(), { ...ctx(), memoryText: memoryText + "{}\n" }))).toContain("memory_cases_mismatch")
    expect(codes(checkProtocol(draft(), { devText, heldText, runs: [] }))).toContain("memory_cases_mismatch")
    const wrongHash = draft(); wrongHash.studies.memory.cases.sha256 = "0".repeat(64)
    expect(codes(checkProtocol(wrongHash, ctx()))).toContain("memory_cases_mismatch")
  })

  it("requires at least two held-out runs per configuration (360 runs minimum)", () => {
    const m = draft()
    m.runs.heldOutRunsPerConfiguration = 1
    expect(codes(checkProtocol(m, ctx()))).toContain("runs_insufficient")
    m.runs.heldOutRunsPerConfiguration = 2
    expect(codes(checkProtocol(m, ctx()))).not.toContain("runs_insufficient")
    expect(draft().runs.heldOutRunsPerConfiguration * 3 * draft().runs.scenariosPerRun).toBeGreaterThanOrEqual(360)
  })

  it("blocks held-out execution before the freeze", () => {
    const leak = checkProtocol(draft(), ctx([{ runId: "r1", configurationId: "B1", heldOutExecuted: true }]))
    expect(codes(leak)).toContain("held_out_executed_before_freeze")
    expect(checkProtocol(draft(), ctx([{ runId: "r1", configurationId: "B1", heldOutExecuted: false }])).errors).toEqual([])
  })

  it("cannot freeze while anything is pending, and never freezes with errors", () => {
    expect(() => freezeProtocol(blank(), ctx(), new Date("2026-10-20T10:00:00Z"))).toThrow(/pending/)
    const bad = complete(); bad.caseSets.devSha256 = "0".repeat(64)
    expect(() => freezeProtocol(bad, ctx(), new Date("2026-10-20T10:00:00Z"))).toThrow(/errors/)
    const leaked = complete()
    expect(() => freezeProtocol(leaked, ctx([{ runId: "r", configurationId: "B0", heldOutExecuted: true }]), new Date())).toThrow(/errors/)
  })

  it("freezes a complete protocol into a new object with a stable content hash and keeps the draft untouched", () => {
    const m = complete()
    const before = JSON.stringify(m)
    expect(checkProtocol(m, ctx()).freezable).toBe(true)
    const a = freezeProtocol(m, ctx(), new Date("2026-10-20T10:00:00Z"))
    expect(JSON.stringify(m)).toBe(before)
    expect(a).toMatchObject({ status: "frozen", frozenAt: "2026-10-20T10:00:00.000Z" })
    const b = freezeProtocol(m, ctx(), new Date("2026-10-21T11:00:00Z"))
    expect(b.protocolSha256).toBe(a.protocolSha256)
    expect(a.protocolSha256).toMatch(/^[a-f0-9]{64}$/)
    const changed = complete(); changed.shared.model = "another-model"
    expect(freezeProtocol(changed, ctx(), new Date()).protocolSha256).not.toBe(a.protocolSha256)
    expect(checkProtocol(a, ctx()).errors).toEqual([])
    const tampered = { ...a, shared: { ...a.shared, model: "edited-after-freeze" } }
    expect(codes(checkProtocol(tampered, ctx()))).toContain("frozen_hash_mismatch")
  })

  it("documents the same protocol version that the manifest declares", () => {
    const doc = read("docs/report/evaluation-protocol.md")
    expect(doc).toContain(PROTOCOL_VERSION)
    expect(sha(devText)).toBe(draft().caseSets.devSha256)
  })
})

describe("pricing declaration", () => {
  it("treats an explicit unverified/no-source declaration as decided, but null as pending", () => {
    const manifest = blank()
    manifest.shared.pricing = null
    expect(pendingItems(manifest)).toContain("shared.pricing")
    manifest.shared.pricing = { verified: false, source: null }
    expect(pendingItems(manifest)).not.toContain("shared.pricing")
  })
})
