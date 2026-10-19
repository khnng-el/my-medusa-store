import { REVIEW_REASONS, REVIEW_VERDICTS } from "./schema"
import type { ReviewRecord } from "./schema"
import { parseRunRecords, sha256 } from "./validate"

export type JoinSummary = {
  runId: string | null
  rawRecordsSha256: string
  totalCases: number
  reviewedCases: number
  verdicts: Record<string, number>
  reasons: Record<string, number>
  unreviewedCaseIds: string[]
  unresolvedFailures: Array<{ reviewId: string; caseId: string; turnIndex: number | null; verdict: string; reasons: string[] }>
}

// Read-only join: raw records and reviews are inputs only; the summary holds ids and counts, never raw output.
export function joinReviews(input: { recordsText: string; accepted: readonly ReviewRecord[]; runId?: string }): JoinSummary {
  const cases = [...parseRunRecords(input.recordsText).keys()]
  const reviewed = new Set(input.accepted.map((review) => review.caseId))
  const verdicts = Object.fromEntries(REVIEW_VERDICTS.map((verdict) => [verdict, 0]))
  const reasons: Record<string, number> = {}
  for (const review of input.accepted) {
    verdicts[review.verdict] += 1
    for (const reason of review.reasons) { reasons[reason] = (reasons[reason] ?? 0) + 1 }
  }
  const ordered = Object.fromEntries(REVIEW_REASONS.filter((reason) => reasons[reason]).map((reason) => [reason, reasons[reason]]))
  return {
    runId: input.runId ?? input.accepted[0]?.runId ?? null,
    rawRecordsSha256: sha256(input.recordsText),
    totalCases: cases.length,
    reviewedCases: cases.filter((id) => reviewed.has(id)).length,
    verdicts,
    reasons: ordered,
    unreviewedCaseIds: cases.filter((id) => !reviewed.has(id)),
    unresolvedFailures: input.accepted.filter((review) => review.verdict !== "accept").map((review) => ({
      reviewId: review.reviewId, caseId: review.caseId, turnIndex: review.turnIndex ?? null,
      verdict: review.verdict, reasons: [...review.reasons],
    })),
  }
}
