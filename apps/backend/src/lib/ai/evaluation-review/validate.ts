import { createHash } from "node:crypto"
import { REDACTION_PATTERNS, ReviewRecordSchema } from "./schema"
import type { ReviewRecord } from "./schema"
import type { EvalCase } from "../evaluation"

export type ReviewErrorCode =
  | "schema_invalid" | "run_mismatch" | "case_not_in_run" | "config_mismatch" | "version_mismatch"
  | "raw_hash_mismatch" | "case_set_hash_mismatch" | "turn_out_of_range" | "duplicate_review"
  | "duplicate_review_id" | "held_out_not_frozen" | "redaction"
export type ReviewError = { code: ReviewErrorCode; reviewId: string | null; message: string }

export type RunManifestView = {
  runId: string
  configurationId: string
  promptVersion: string
  model: string
  retrieval: { version: string }
  hashes: { dev: string; heldOut: string }
  frozen?: boolean
}
export type ValidateInput = {
  manifest: RunManifestView
  recordsText: string
  cases: EvalCase[]
  reviews: unknown[]
}

export const sha256 = (text: string) => createHash("sha256").update(text).digest("hex")

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") { out.push(value) }
  else if (Array.isArray(value)) { value.forEach((item) => strings(item, out)) }
  else if (value && typeof value === "object") { Object.values(value).forEach((item) => strings(item, out)) }
  return out
}

export function parseRunRecords(recordsText: string): Map<string, number> {
  const turns = new Map<string, number>()
  for (const line of recordsText.split("\n")) {
    if (!line.trim()) { continue }
    const record = JSON.parse(line) as { caseId: string; turns?: unknown[] }
    turns.set(record.caseId, record.turns?.length ?? 0)
  }
  return turns
}

export function validateReviews(input: ValidateInput): { ok: boolean; errors: ReviewError[]; accepted: ReviewRecord[] } {
  const { manifest, recordsText, cases, reviews } = input
  const errors: ReviewError[] = []
  const accepted: ReviewRecord[] = []
  const runTurns = parseRunRecords(recordsText)
  const rawHash = sha256(recordsText)
  const splitOf = new Map(cases.map((item) => [item.id, item.split]))
  const seenIds = new Set<string>()
  const seenKeys = new Set<string>()

  for (const raw of reviews) {
    const rawId = (raw as { reviewId?: unknown } | null)?.reviewId
    const label = typeof rawId === "string" ? rawId : null
    const found: ReviewError[] = []
    const add = (code: ReviewErrorCode, message: string) => found.push({ code, reviewId: label, message })

    for (const text of strings(raw)) {
      const hit = REDACTION_PATTERNS.find(([, pattern]) => pattern.test(text))
      if (hit) { add("redaction", `text matches ${hit[0]} shape`); break }
    }
    const parsed = ReviewRecordSchema.safeParse(raw)
    if (!parsed.success) {
      add("schema_invalid", parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "))
    } else {
      const review = parsed.data
      if (review.runId !== manifest.runId) { add("run_mismatch", "runId differs from the run manifest") }
      const turnCount = runTurns.get(review.caseId)
      if (turnCount === undefined || !splitOf.has(review.caseId)) {
        add("case_not_in_run", "case is not part of this run")
      } else if (review.turnIndex !== undefined && review.turnIndex > turnCount) {
        add("turn_out_of_range", "turnIndex exceeds the turns recorded for the case")
      }
      if (review.configurationId !== manifest.configurationId) { add("config_mismatch", "configuration differs from the run") }
      if (review.versions.promptVersion !== manifest.promptVersion ||
        review.versions.retrievalVersion !== manifest.retrieval.version ||
        review.versions.model !== manifest.model) {
        add("version_mismatch", "prompt/retrieval/model version differs from the run manifest")
      }
      if (review.rawRecordsSha256 !== rawHash) { add("raw_hash_mismatch", "raw records changed or review targets another file") }
      const split = splitOf.get(review.caseId)
      if (split) {
        if (split === "held-out" && manifest.frozen !== true) {
          add("held_out_not_frozen", "held-out cases stay closed until the run manifest is frozen")
        }
        const expectedHash = split === "dev" ? manifest.hashes.dev : manifest.hashes.heldOut
        if (review.caseSetSha256 !== expectedHash) { add("case_set_hash_mismatch", "case set hash differs from the manifest") }
      }
      if (seenIds.has(review.reviewId)) { add("duplicate_review_id", "reviewId already used") }
      const key = `${review.caseId}|${review.turnIndex ?? 0}|${review.reviewerId}`
      if (!seenIds.has(review.reviewId) && seenKeys.has(key)) { add("duplicate_review", "same reviewer already reviewed this case/turn") }
      seenIds.add(review.reviewId)
      seenKeys.add(key)
      if (found.length === 0) { accepted.push(review) }
    }
    errors.push(...found)
  }
  return { ok: errors.length === 0, errors, accepted }
}
