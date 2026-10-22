import { sha256 } from "./validate"
import type { ReviewRecord } from "./schema"

export const MIN_AUDIT_RATE = 0.2

// Deterministic stratified sample by family; every family gets at least one case and the total is >= rate.
export function sampleForAudit(
  items: ReadonlyArray<{ caseId: string; family: string }>, seed: string, rate: number = MIN_AUDIT_RATE,
): string[] {
  if (!seed.trim() || !(rate >= MIN_AUDIT_RATE) || rate > 1) { throw new Error("invalid_audit_sampling_config") }
  const byFamily = new Map<string, string[]>()
  for (const item of items) { byFamily.set(item.family, [...(byFamily.get(item.family) ?? []), item.caseId]) }
  const chosen = new Set<string>()
  for (const ids of byFamily.values()) {
    const ranked = [...ids].sort((a, b) => sha256(`${seed}|${a}`).localeCompare(sha256(`${seed}|${b}`)))
    ranked.slice(0, Math.ceil(ids.length * rate)).forEach((id) => chosen.add(id))
  }
  return items.map((item) => item.caseId).filter((id) => chosen.has(id))
}

type AuditReview = Pick<ReviewRecord, "caseId" | "reviewerRole" | "verdict"> & { turnIndex?: number }

export function auditCoverage(reviews: readonly AuditReview[], minRate: number = MIN_AUDIT_RATE) {
  const key = (r: AuditReview) => `${r.caseId}|${r.turnIndex ?? 0}`
  const humans = new Map<string, AuditReview>()
  for (const r of reviews) { if (r.reviewerRole === "human" && !humans.has(key(r))) { humans.set(key(r), r) } }
  const judged = new Map<string, AuditReview>()
  for (const r of reviews) { if (r.reviewerRole === "llm-judge" && !judged.has(key(r))) { judged.set(key(r), r) } }
  const audited = [...judged.keys()].filter((k) => humans.has(k))
  const rate = judged.size === 0 ? 1 : audited.length / judged.size
  return {
    judged: judged.size, audited: audited.length, rate, minRate, meetsMinimum: rate >= minRate,
    disagreements: audited.flatMap((k) => {
      const llm = judged.get(k)!
      const human = humans.get(k)!
      return llm.verdict === human.verdict ? [] : [{ caseId: llm.caseId, turnIndex: llm.turnIndex ?? null,
        llmVerdict: llm.verdict, humanVerdict: human.verdict }]
    }),
  }
}
