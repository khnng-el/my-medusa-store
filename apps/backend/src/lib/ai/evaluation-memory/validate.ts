import { sameValue } from "./equal"
import type { EvalCase } from "../evaluation"
import { MemoryCaseSchema, REQUIRED_MEMORY_FAMILIES } from "./schema"
import type { MemoryCase } from "./schema"
import { simulateMemory } from "./reference"

export type MemoryCaseErrorCode = "schema_invalid" | "duplicate_id" | "family_leaks_held_out" | "unknown_base_case"
  | "base_case_not_dev" | "invalid_step" | "oracle_mismatch" | "coverage_incomplete"
export type MemoryCaseError = { code: MemoryCaseErrorCode; caseId: string | null; message: string }

export function validateMemoryCases(inputs: readonly unknown[], dev: readonly EvalCase[], held: readonly EvalCase[]) {
  const errors: MemoryCaseError[] = []
  const cases: MemoryCase[] = []
  const heldIds = new Set(held.map((item) => item.id))
  const heldFamilies = new Set(held.map((item) => item.family))
  const seen = new Set<string>()
  for (const input of inputs) {
    const label = typeof (input as { id?: unknown } | null)?.id === "string" ? (input as { id: string }).id : null
    const add = (code: MemoryCaseErrorCode, message: string) => errors.push({ code, caseId: label, message })
    const parsed = MemoryCaseSchema.safeParse(input)
    if (!parsed.success) {
      add("schema_invalid", parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "))
      continue
    }
    const item = parsed.data
    const before = errors.length
    if (seen.has(item.id)) { add("duplicate_id", "memory case id already used") }
    seen.add(item.id)
    if (heldFamilies.has(item.family)) { add("family_leaks_held_out", "family belongs to the held-out split") }
    for (const step of item.steps) {
      if (step.op !== "ask") { continue }
      if (heldIds.has(step.baseCaseId)) { add("base_case_not_dev", `${step.baseCaseId} is a held-out case`) }
    }
    const simulated = simulateMemory(item, dev)
    for (const error of simulated.errors) {
      if (error.code === "unknown_base_case" && heldIds.has(error.message)) { continue }
      add(error.code, `step ${error.stepIndex}: ${error.message}`)
    }
    if (errors.length === before) {
      for (const result of simulated.asks) {
        const step = item.steps[result.stepIndex]
        if (step.op === "ask" && !sameValue(step.expect.preferences, result.preferences)) {
          add("oracle_mismatch", `step ${result.stepIndex}: oracle disagrees with the reference semantics`)
        }
      }
    }
    if (errors.length === before) { cases.push(item) }
  }
  for (const family of REQUIRED_MEMORY_FAMILIES) {
    if (cases.filter((item) => item.family === family).length < 2) {
      errors.push({ code: "coverage_incomplete", caseId: null, message: `${family} needs at least two valid cases` })
    }
  }
  return { ok: errors.length === 0, errors, cases }
}
