import { createHash } from "node:crypto"
import { ProtocolSchema } from "./schema"
import type { Protocol } from "./schema"

export type ProtocolErrorCode =
  | "schema_invalid" | "case_hash_mismatch" | "case_count_mismatch" | "runs_insufficient"
  | "memory_cases_mismatch" | "held_out_executed_before_freeze" | "frozen_incomplete" | "frozen_with_pending" | "frozen_hash_mismatch"
export type ProtocolContext = {
  devText: string
  heldText: string
  memoryText?: string
  runs: ReadonlyArray<{ runId: string; configurationId: string; heldOutExecuted: boolean }>
}

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex")
const countLines = (text: string) => text.split("\n").filter((line) => line.trim()).length
function canonical(value: unknown): string {
  if (Array.isArray(value)) { return `[${value.map(canonical).join(",")}]` }
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k])}`).join(",")}}`
  }
  return JSON.stringify(value)
}
// Content hash ignores the freeze bookkeeping so it is stable regardless of when the freeze ran.
export function protocolContentHash(protocol: Protocol): string {
  const { frozenAt: _a, protocolSha256: _b, ...rest } = protocol
  return sha256(canonical({ ...rest, status: "frozen" }))
}

export function pendingItems(m: Protocol): string[] {
  const pending: string[] = []
  if (m.shared.model === null) { pending.push("shared.model") }
  if (m.shared.toolContractVersion === null) { pending.push("shared.toolContractVersion") }
  if (m.shared.generation === null) { pending.push("shared.generation") }
  if (m.shared.ceilings === null) { pending.push("shared.ceilings") }
  // verified:false with source:null is an explicit "no pricing available" declaration; reports must then not claim cost.
  if (m.shared.pricing === null) { pending.push("shared.pricing") }
  if (m.audit.seed === null) { pending.push("audit.seed") }
  if (m.studies.memory.cases === null) { pending.push("studies.memory.cases") }
  for (const id of ["B0", "B1", "B2"] as const) {
    if (m.perConfig[id].promptVersion === null) { pending.push(`perConfig.${id}.promptVersion`) }
  }
  for (const [key, done] of Object.entries(m.readiness)) { if (!done) { pending.push(`readiness.${key}`) } }
  return pending
}

export function checkProtocol(input: unknown, ctx: ProtocolContext) {
  const errors: Array<{ code: ProtocolErrorCode; message: string }> = []
  const add = (code: ProtocolErrorCode, message: string) => errors.push({ code, message })
  const parsed = ProtocolSchema.safeParse(input)
  if (!parsed.success) {
    add("schema_invalid", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "))
    return { errors, pending: [] as string[], freezable: false }
  }
  const m = parsed.data
  if (sha256(ctx.devText) !== m.caseSets.devSha256) { add("case_hash_mismatch", "dev case file differs from the protocol") }
  if (sha256(ctx.heldText) !== m.caseSets.heldOutSha256) { add("case_hash_mismatch", "held-out case file differs from the protocol") }
  if (countLines(ctx.devText) !== m.caseSets.devCount || countLines(ctx.heldText) !== m.caseSets.heldOutCount ||
    m.caseSets.devCount !== 60 || m.caseSets.heldOutCount !== 60) {
    add("case_count_mismatch", "protocol requires 60 dev and 60 held-out scenarios matching the files")
  }
  if (m.runs.heldOutRunsPerConfiguration < 2 || m.runs.heldOutRunsPerConfiguration * 3 * m.runs.scenariosPerRun < m.runs.minimumTotalRuns ||
    m.runs.minimumTotalRuns < 360) {
    add("runs_insufficient", "need >= 2 held-out runs per configuration and >= 360 scenario runs in total")
  }
  if (m.studies.memory.cases) {
    const cases = m.studies.memory.cases
    if (ctx.memoryText === undefined || sha256(ctx.memoryText) !== cases.sha256 || countLines(ctx.memoryText) !== cases.count) {
      add("memory_cases_mismatch", "memory study cases file is missing or differs from the protocol")
    }
  }
  const pending = pendingItems(m)
  if (m.status === "draft") {
    if (ctx.runs.some((run) => run.heldOutExecuted)) { add("held_out_executed_before_freeze", "a run already executed held-out cases before the freeze") }
  } else {
    if (!m.frozenAt || !m.protocolSha256) { add("frozen_incomplete", "frozen protocol needs frozenAt and protocolSha256") }
    if (pending.length) { add("frozen_with_pending", `frozen protocol still has pending items: ${pending.join(", ")}`) }
    if (m.protocolSha256 && m.protocolSha256 !== protocolContentHash(m)) { add("frozen_hash_mismatch", "protocol content changed after the freeze") }
  }
  return { errors, pending, freezable: m.status === "draft" && errors.length === 0 && pending.length === 0 }
}

// Returns a new frozen object; never mutates the draft. Refuses unless everything is specified and clean.
export function freezeProtocol(input: unknown, ctx: ProtocolContext, now: Date): Protocol {
  const result = checkProtocol(input, ctx)
  if (result.errors.length) { throw new Error(`protocol has errors: ${result.errors.map((e) => e.code).join(", ")}`) }
  if (result.pending.length) { throw new Error(`protocol has pending items: ${result.pending.join(", ")}`) }
  const draft = ProtocolSchema.parse(input)
  const frozen: Protocol = { ...structuredClone(draft), status: "frozen", frozenAt: now.toISOString() }
  return { ...frozen, protocolSha256: protocolContentHash(frozen) }
}
