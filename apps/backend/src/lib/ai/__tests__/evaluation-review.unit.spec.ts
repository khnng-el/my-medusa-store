import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import {
  REVIEW_REASONS, REVIEW_SCHEMA_VERSION, auditCoverage, joinReviews, proposeDevCandidate,
  sampleForAudit, sampleTurnsForAudit, validateReviews,
} from "../evaluation-review"
import type { EvalCase } from "../evaluation"

const readCases = (name: string): EvalCase[] => fs
  .readFileSync(path.resolve(process.cwd(), "../../ai-evals/cases", name), "utf8")
  .trim().split("\n").map((line) => JSON.parse(line))
const dev = readCases("dev.jsonl")
const held = readCases("held-out.jsonl")
const sha = (text: string) => createHash("sha256").update(text).digest("hex")

// Synthetic run: labelled test data, not a model result.
function makeRun(opts: { caseIds?: string[]; frozen?: boolean } = {}) {
  const caseIds = opts.caseIds ?? dev.slice(0, 6).map((item) => item.id)
  const all = [...dev, ...held]
  const recordsText = caseIds.map((id) => {
    const item = all.find((c) => c.id === id)!
    return JSON.stringify({ caseId: id, family: item.family, configurationId: "B1",
      turns: item.turns.map((turn, index) => ({ index: index + 1, message: turn.message,
        result: { reply: "SYNTHETIC-TEST-REPLY-DO-NOT-LEAK" } })) })
  }).join("\n") + "\n"
  const manifest = {
    runId: "test-run-1", configurationId: "B1", promptVersion: "b1-v1", model: "scripted-offline",
    retrieval: { version: "bm25-vi-v1" },
    hashes: { dev: "a".repeat(64), heldOut: "b".repeat(64) },
    heldOutExecuted: !!opts.frozen, ...(opts.frozen ? { frozen: true } : {}),
  }
  return { manifest, recordsText }
}

function review(run: ReturnType<typeof makeRun>, over: Record<string, unknown> = {}) {
  return {
    schemaVersion: REVIEW_SCHEMA_VERSION, reviewId: "rv-001", runId: run.manifest.runId, caseId: dev[0].id,
    configurationId: "B1",
    versions: { promptVersion: "b1-v1", retrievalVersion: "bm25-vi-v1", model: "scripted-offline" },
    rawRecordsSha256: sha(run.recordsText), caseSetSha256: run.manifest.hashes.dev,
    verdict: "accept", reasons: [], expectedBehavior: "Recommend a white shirt under budget.",
    observedBehavior: "Recommended one product within budget.", reviewerRole: "human", reviewerId: "reviewer-1",
    reviewedAt: "2026-10-20T08:00:00.000Z", ...over,
  }
}

const run = makeRun()
const check = (reviews: unknown[], r = run) => validateReviews({ ...r, cases: [...dev, ...held], reviews })
const codes = (result: { errors: Array<{ code: string }> }) => result.errors.map((e) => e.code)

describe("review record schema and validator (PL12-S1)", () => {
  it("accepts a valid dev review and exposes the fixed reason categories", () => {
    const result = check([review(run)])
    expect(result.errors).toEqual([])
    expect(result.accepted).toHaveLength(1)
    expect(REVIEW_REASONS).toEqual(expect.arrayContaining(["routing", "conditions", "tool-scope",
      "commerce-semantics", "retrieval", "citation-support", "advice-helpfulness", "memory", "runtime", "privacy"]))
  })

  it("rejects invalid verdicts, unknown reasons, missing reasons on failures and output/oracle overwrite fields", () => {
    expect(codes(check([review(run, { verdict: "maybe" })]))).toContain("schema_invalid")
    expect(codes(check([review(run, { verdict: "reject", reasons: ["vibes"] })]))).toContain("schema_invalid")
    expect(codes(check([review(run, { verdict: "reject", reasons: [] })]))).toContain("schema_invalid")
    expect(codes(check([review(run, { verdict: "needs-edit", reasons: [] })]))).toContain("schema_invalid")
    for (const key of ["output", "oracle", "reply", "expected", "permissions"]) {
      expect(codes(check([review(run, { [key]: "x" })]))).toContain("schema_invalid")
    }
    expect(check([review(run, { verdict: "reject", reasons: ["retrieval", "citation-support"] })]).errors).toEqual([])
  })

  it("blocks reviews that do not join to this run, case, configuration, versions or raw/case-set hashes", () => {
    expect(codes(check([review(run, { runId: "other-run" })]))).toContain("run_mismatch")
    expect(codes(check([review(run, { caseId: dev[20].id })]))).toContain("case_not_in_run")
    expect(codes(check([review(run, { caseId: "no-such-case" })]))).toContain("case_not_in_run")
    expect(codes(check([review(run, { configurationId: "B0" })]))).toContain("config_mismatch")
    expect(codes(check([review(run, { versions: { promptVersion: "b1-v2", retrievalVersion: "bm25-vi-v1", model: "scripted-offline" } })]))).toContain("version_mismatch")
    expect(codes(check([review(run, { rawRecordsSha256: sha("tampered") })]))).toContain("raw_hash_mismatch")
    expect(codes(check([review(run, { caseSetSha256: "c".repeat(64) })]))).toContain("case_set_hash_mismatch")
    expect(codes(check([review(run, { turnIndex: 5 })]))).toContain("turn_out_of_range")
  })

  it("detects raw records changed after the review was written", () => {
    const tampered = { ...run, recordsText: run.recordsText.replace("SYNTHETIC-TEST-REPLY-DO-NOT-LEAK", "edited") }
    expect(codes(check([review(run)], tampered))).toContain("raw_hash_mismatch")
  })

  it("rejects duplicate reviews of the same case/turn by the same reviewer", () => {
    const result = check([review(run), review(run, { reviewId: "rv-002" })])
    expect(codes(result)).toContain("duplicate_review")
    const other = check([review(run), review(run, { reviewId: "rv-002", reviewerId: "reviewer-2" })])
    expect(other.errors).toEqual([])
    expect(codes(check([review(run), review(run)]))).toContain("duplicate_review_id")
  })

  it("keeps held-out cases closed until the run manifest is frozen", () => {
    const heldRun = makeRun({ caseIds: [held[0].id] })
    const heldReview = (r: ReturnType<typeof makeRun>) => review(r, { caseId: held[0].id, caseSetSha256: r.manifest.hashes.heldOut })
    expect(codes(check([heldReview(heldRun)], heldRun))).toContain("held_out_not_frozen")
    const frozen = makeRun({ caseIds: [held[0].id], frozen: true })
    expect(check([heldReview(frozen)], frozen).errors).toEqual([])
    expect(codes(check([review(frozen, { caseId: held[0].id })], frozen))).toContain("case_set_hash_mismatch")
  })

  it("rejects secrets and personal data in any text field", () => {
    const fakeKey = `sk-ant-${"A".repeat(40)}`
    for (const field of ["observedBehavior", "expectedBehavior", "notes", "reviewerId"]) {
      expect(codes(check([review(run, { [field]: "contact a.person@example.com" })])))
        .toEqual(expect.arrayContaining(["redaction"]))
    }
    expect(codes(check([review(run, { observedBehavior: `key ${fakeKey}` })]))).toContain("redaction")
    expect(codes(check([review(run, { notes: "call +84 912 345 678 please" })]))).toContain("redaction")
    expect(codes(check([review(run, { notes: "call 0912345678 please" })]))).toContain("redaction")
    expect(check([review(run, { notes: "Quote 29.99 USD for 1 item, variant fixture-variant-001-a." })]).errors).toEqual([])
  })
})

describe("join and scoring never mutate raw results", () => {
  const frozenDeep = <T>(value: T): T => {
    if (value && typeof value === "object") { Object.values(value).forEach(frozenDeep); Object.freeze(value) }
    return value
  }

  it("summarises verdicts, reasons and unreviewed cases without copying raw output", () => {
    const reviews = [
      review(run, { reviewId: "rv-a", caseId: dev[0].id }),
      review(run, { reviewId: "rv-b", caseId: dev[1].id, verdict: "reject", reasons: ["retrieval"] }),
      review(run, { reviewId: "rv-c", caseId: dev[2].id, verdict: "needs-edit", reasons: ["conditions", "routing"] }),
    ]
    const validated = check(reviews)
    expect(validated.errors).toEqual([])
    const input = frozenDeep({ recordsText: run.recordsText, accepted: validated.accepted })
    const summary = joinReviews(input)
    expect(summary).toMatchObject({
      runId: "test-run-1", totalCases: 6, reviewedCases: 3,
      verdicts: { accept: 1, reject: 1, "needs-edit": 1 },
      reasons: { retrieval: 1, conditions: 1, routing: 1 },
    })
    expect(summary.unreviewedCaseIds).toEqual(dev.slice(3, 6).map((item) => item.id))
    expect(summary.unresolvedFailures.map((f) => f.reviewId).sort()).toEqual(["rv-b", "rv-c"])
    expect(JSON.stringify(summary)).not.toContain("SYNTHETIC-TEST-REPLY-DO-NOT-LEAK")
    expect(summary.rawRecordsSha256).toBe(sha(run.recordsText))
  })
})

describe("human audit sampling", () => {
  const items = dev.map((item) => ({ caseId: item.id, family: item.family }))

  it("is deterministic per seed, covers at least 20 percent and every family", () => {
    const a = sampleForAudit(items, "seed-1", 0.2)
    const b = sampleForAudit(items, "seed-1", 0.2)
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThanOrEqual(Math.ceil(items.length * 0.2))
    const families = new Set(items.map((item) => item.family))
    expect(new Set(a.map((id) => items.find((i) => i.caseId === id)!.family))).toEqual(families)
    expect(sampleForAudit(items, "seed-2", 0.2)).not.toEqual(a)
    expect(() => sampleForAudit(items, "seed-1", 0.1)).toThrow()
    expect(() => sampleForAudit(items, "", 0.2)).toThrow()
  })

  it("reports audit coverage and disagreement between llm-judge and human reviewers", () => {
    const rev = (id: string, caseId: string, role: string, verdict: string) =>
      ({ reviewId: id, caseId, reviewerRole: role, verdict, turnIndex: undefined }) as never
    const judged = [rev("j1", "c1", "llm-judge", "accept"), rev("j2", "c2", "llm-judge", "accept"),
      rev("j3", "c3", "llm-judge", "reject"), rev("j4", "c4", "llm-judge", "accept"), rev("j5", "c5", "llm-judge", "accept")]
    const humans = [rev("h1", "c1", "human", "accept"), rev("h3", "c3", "human", "accept")]
    const coverage = auditCoverage([...judged, ...humans], 0.2)
    expect(coverage).toMatchObject({ judged: 5, audited: 2, rate: 0.4, meetsMinimum: true })
    expect(coverage.disagreements).toEqual([{ caseId: "c3", turnIndex: null, llmVerdict: "reject", humanVerdict: "accept" }])
    expect(auditCoverage([...judged, humans[0]], 0.5).meetsMinimum).toBe(false)
  })
})

describe("feedback to dev regression candidates", () => {
  const candidate = (over: Record<string, unknown> = {}) => ({
    ...structuredClone(dev[0]), id: "dev-candidate-001", family: "dev-candidate-family",
    turns: [{ message: "Cho minh xem ao thun trang gia duoi 30 USD nhe." }],
    sourceReviewId: "rv-b", feedbackVersion: "feedback-v1", ...over,
  })

  it("accepts a new dev-only candidate without writing it into the case files", () => {
    const before = fs.readFileSync(path.resolve(process.cwd(), "../../ai-evals/cases/dev.jsonl"), "utf8")
    expect(proposeDevCandidate(candidate(), dev, held)).toMatchObject({ ok: true, errors: [] })
    expect(fs.readFileSync(path.resolve(process.cwd(), "../../ai-evals/cases/dev.jsonl"), "utf8")).toBe(before)
  })

  it("blocks held-out leakage, duplicates, id collisions, wrong split and missing provenance", () => {
    const errs = (over: Record<string, unknown>) => proposeDevCandidate(candidate(over), dev, held).errors.map((e) => e.code)
    expect(errs({ family: held[0].family })).toContain("family_leaks_held_out")
    expect(errs({ turns: structuredClone(held[3].turns), context: held[3].context })).toContain("duplicate_scenario")
    expect(errs({ turns: structuredClone(dev[4].turns), context: dev[4].context })).toContain("duplicate_scenario")
    expect(errs({ id: dev[0].id })).toContain("id_collision")
    expect(errs({ id: held[0].id })).toContain("id_collision")
    expect(errs({ split: "held-out" })).toContain("schema_invalid")
    expect(errs({ sourceReviewId: undefined })).toContain("missing_provenance")
    expect(errs({ expected: { ...dev[0].expected, allowedProductIds: ["invented-product"] } })).toContain("oracle_invalid")
  })
})

describe("turn-level audit sample for single-case families", () => {
  const judged = [...Array(5).fill("accept"), ...Array(3).fill("needs-edit"), ...Array(3).fill("reject")]
    .map((verdict, i) => ({ caseId: `dev-${i + 1}`, turnIndex: 1, verdict }))
  it("is deterministic, covers every verdict and reaches the minimum rate", () => {
    const a = sampleTurnsForAudit(judged, "s", 0.2)
    expect(sampleTurnsForAudit(judged, "s", 0.2)).toEqual(a)
    expect(a.length).toBeGreaterThanOrEqual(Math.ceil(judged.length * 0.2))
    expect(a.length).toBeLessThan(judged.length)
    const verdicts = new Set(a.map((turn) => judged.find((r) => r.caseId === turn.caseId)!.verdict))
    expect(verdicts).toEqual(new Set(["accept", "needs-edit", "reject"]))
    expect(() => sampleTurnsForAudit(judged, "", 0.2)).toThrow()
    expect(() => sampleTurnsForAudit(judged, "s", 0.1)).toThrow()
  })
})
