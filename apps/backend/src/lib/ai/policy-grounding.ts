import { z } from "@medusajs/framework/zod"
import { AssistantAnswerSchema, CitationSchema, PolicyPassageSchema, SalesContextSchema } from "./contracts"
import type { PolicyPassage, RunContext } from "./contracts"
import { AiError } from "./errors"
import { KnowledgeScopeSchema } from "./knowledge/manifest"

export const SUPPORT_EVIDENCE_VERSION = "support-evidence-v1"
export const SupportEvidenceSchema = z.strictObject({
  version: z.literal(SUPPORT_EVIDENCE_VERSION), status: z.enum(["supported", "partial", "insufficient"]),
  claims: z.array(z.strictObject({ text: z.string().min(1).max(1500), citation: CitationSchema })).max(8),
}).refine((value) => (value.status === "insufficient") === (value.claims.length === 0) &&
  new Set(value.claims.map((claim) => claim.citation.passageId)).size === value.claims.length, "Invalid coverage/claims")

export function assertPolicyPassages(input: unknown): PolicyPassage[] {
  const parsed = z.array(PolicyPassageSchema).max(8).safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_output") }
  const passages = parsed.data, versions = new Map<string, { version: string; demo: boolean }>()
  if (new Set(passages.map((passage) => passage.passageId)).size !== passages.length) { throw new AiError("invalid_output") }
  for (const passage of passages) {
    const previous = versions.get(passage.sourceId)
    if (!passage.text.trim() || (previous && (previous.version !== passage.version || previous.demo !== passage.demo))) {
      throw new AiError("invalid_output")
    }
    versions.set(passage.sourceId, { version: passage.version, demo: passage.demo })
  }
  return passages
}
export function assertPolicyScope(context: RunContext) {
  if (!SalesContextSchema.safeParse(context.sales).success) { throw new AiError("invalid_input") }
  const scope = context.knowledge.scope
  if (scope !== undefined && (!KnowledgeScopeSchema.safeParse(scope).success || scope.salesChannelId !== context.sales.salesChannelId)) {
    throw new AiError("configuration")
  }
}
export function renderSupportEvidence(input: unknown, inputPassages: PolicyPassage[]) {
  const parsed = SupportEvidenceSchema.safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_output") }
  const evidence = parsed.data, passages = assertPolicyPassages(inputPassages)
  const verified = evidence.claims.map((claim) => {
    const passage = passages.find((passage) => passage.passageId === claim.citation.passageId &&
      passage.sourceId === claim.citation.sourceId && passage.version === claim.citation.version)
    // Whole passages retain source qualifiers. Equality is not semantic relevance or truth verification.
    if (!passage || claim.text !== passage.text) { throw new AiError("invalid_output") }
    return { claim, passage }
  })
  let reply = "Chưa có đủ nguồn chính sách phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau."
  if (verified.length) {
    reply = verified.map(({ passage }, i) => {
      const label = passage.demo ? "chính sách demo" : "chính sách"
      return verified.length === 1 ? `Thông tin từ nguồn ${label}:\n${passage.text}` : `Nguồn ${i + 1} (${label}):\n${passage.text}`
    }).join("\n\n")
    if (evidence.status === "partial") {
      reply += "\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
    }
  }
  const answer = AssistantAnswerSchema.safeParse({ reply, productIds: [], citations: verified.map(({ claim }) => claim.citation) })
  if (!answer.success) { throw new AiError("invalid_output") }
  return { answer: answer.data, status: evidence.status, claimCount: verified.length }
}
