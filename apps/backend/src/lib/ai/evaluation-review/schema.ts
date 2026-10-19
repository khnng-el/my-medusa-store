import { z } from "@medusajs/framework/zod"

export const REVIEW_SCHEMA_VERSION = "review-record-v1"
export const REVIEW_VERDICTS = ["accept", "reject", "needs-edit"] as const
export const REVIEW_REASONS = [
  "routing", "conditions", "tool-scope", "commerce-semantics", "retrieval",
  "citation-support", "advice-helpfulness", "memory", "runtime", "privacy",
] as const
export const REVIEWER_ROLES = ["human", "llm-judge"] as const

// Credential and personal-data shapes that must never appear in a review record.
export const REDACTION_PATTERNS: ReadonlyArray<readonly [string, RegExp]> = [
  ["anthropic-key", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["openai-style-key", /\bsk-[A-Za-z0-9]{32,}\b/],
  ["aws-access-key", /\bAKIA[0-9A-Z]{16}\b/],
  ["github-token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ["slack-token", /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ["stripe-live", /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}/],
  ["private-key", /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ["email", /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
  ["phone", /(?<![\w.])(?:\+\d{1,3}[\s.-]?)?0?\d{2,3}[\s.-]?\d{3}[\s.-]?\d{3,4}(?!\w)/],
]

const Sha256 = z.string().regex(/^[a-f0-9]{64}$/)
const ReviewId = z.string().regex(/^[a-z0-9][a-z0-9._-]{2,80}$/)
const OpaqueId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/)
const Version = z.string().min(1).max(80)

export const ReviewRecordSchema = z.strictObject({
  schemaVersion: z.literal(REVIEW_SCHEMA_VERSION),
  reviewId: ReviewId,
  runId: z.string().min(1).max(128),
  caseId: z.string().min(1).max(128),
  turnIndex: z.number().int().min(1).max(6).optional(),
  configurationId: z.string().min(1).max(32),
  versions: z.strictObject({ promptVersion: Version, retrievalVersion: Version, model: Version }),
  rawRecordsSha256: Sha256,
  caseSetSha256: Sha256,
  verdict: z.enum(REVIEW_VERDICTS),
  reasons: z.array(z.enum(REVIEW_REASONS)).max(REVIEW_REASONS.length),
  expectedBehavior: z.string().trim().min(1).max(1000),
  observedBehavior: z.string().trim().min(1).max(2000),
  reviewerRole: z.enum(REVIEWER_ROLES),
  reviewerId: OpaqueId,
  reviewedAt: z.string().datetime(),
  notes: z.string().max(1000).optional(),
}).superRefine((value, ctx) => {
  if (new Set(value.reasons).size !== value.reasons.length) {
    ctx.addIssue({ code: "custom", message: "duplicate reasons", path: ["reasons"] })
  }
  if (value.verdict !== "accept" && value.reasons.length === 0) {
    ctx.addIssue({ code: "custom", message: "reject/needs-edit needs at least one reason", path: ["reasons"] })
  }
})
export type ReviewRecord = z.infer<typeof ReviewRecordSchema>
export type ReviewVerdict = (typeof REVIEW_VERDICTS)[number]
export type ReviewReason = (typeof REVIEW_REASONS)[number]
