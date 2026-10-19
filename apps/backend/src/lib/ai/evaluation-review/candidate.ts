import { EvalCaseSchema, validateCaseSet } from "../evaluation"
import type { EvalCase } from "../evaluation"
import { normalizeText } from "../adapters/fixture-common"

export type CandidateErrorCode =
  | "schema_invalid" | "missing_provenance" | "id_collision" | "family_leaks_held_out"
  | "duplicate_scenario" | "oracle_invalid"
export type CandidateError = { code: CandidateErrorCode; message: string }

// Same fingerprint as validateCaseSet so a candidate cannot slip in a near-copy of an existing scenario.
const fingerprint = (item: Pick<EvalCase, "context" | "turns">) => JSON.stringify({ context: item.context,
  turns: item.turns.map((turn) => normalizeText(turn.message).replace(/[^a-z0-9]+/g, " ").trim()) })

// Proposes a dev regression case from reviewed feedback. Pure: never writes ai-evals/cases/*.jsonl.
export function proposeDevCandidate(input: unknown, dev: readonly EvalCase[], held: readonly EvalCase[]) {
  const errors: CandidateError[] = []
  const { sourceReviewId, feedbackVersion, ...rest } = (input ?? {}) as Record<string, unknown>
  if (typeof sourceReviewId !== "string" || !sourceReviewId || typeof feedbackVersion !== "string" || !feedbackVersion) {
    errors.push({ code: "missing_provenance", message: "sourceReviewId and feedbackVersion are required" })
  }
  const parsed = EvalCaseSchema.safeParse(rest)
  if (!parsed.success || (rest as { split?: unknown }).split !== "dev") {
    errors.push({ code: "schema_invalid", message: "candidate must be a valid dev EvalCase" })
    return { ok: false, errors, candidate: null }
  }
  const candidate = parsed.data
  if ([...dev, ...held].some((item) => item.id === candidate.id)) {
    errors.push({ code: "id_collision", message: "id already used by a dev or held-out case" })
  }
  if (held.some((item) => item.family === candidate.family)) {
    errors.push({ code: "family_leaks_held_out", message: "family belongs to the held-out split" })
  }
  const print = fingerprint(candidate)
  if ([...dev, ...held].some((item) => fingerprint(item) === print)) {
    errors.push({ code: "duplicate_scenario", message: "same context and normalized turns as an existing case" })
  }
  if (errors.length === 0) {
    try { validateCaseSet([...dev.slice(0, dev.length - 1), candidate], [...held]) }
    catch { errors.push({ code: "oracle_invalid", message: "oracle references unknown products/passages or inconsistent quotes" }) }
  }
  return { ok: errors.length === 0, errors, candidate: errors.length === 0 ? candidate : null }
}
