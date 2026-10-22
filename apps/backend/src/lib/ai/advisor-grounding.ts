import { isDeepStrictEqual } from "node:util"
import { z } from "@medusajs/framework/zod"
import { AssistantAnswerSchema, EvidenceRefSchema, IdSchema, ProductFactSchema, ProductQuerySchema,
  SalesContextSchema, VariantQuoteSchema, queryBranches } from "./contracts"
import type { ProductQuery, SalesContext, PolicyPassage, ProductFact, VariantQuote } from "./contracts"
import type { ProductTaskResult } from "./agent-contracts"
import { withinBudget } from "./commerce-semantics"
import { normalizeText } from "./adapters/fixture-common"
import { AiError } from "./errors"
import { assertPolicyPassages, renderSupportEvidence, SupportEvidenceSchema } from "./policy-grounding"

export const ADVISOR_EVIDENCE_VERSION = "advisor-evidence-v1"
export const AdvisorEvidenceSchema = z.strictObject({
  version: z.literal(ADVISOR_EVIDENCE_VERSION), mode: z.enum(["recommend", "compare"]),
  status: z.enum(["selected", "no-match", "insufficient"]),
  products: z.array(z.strictObject({ productId: IdSchema, variantId: IdSchema,
    factRef: EvidenceRefSchema, quoteRef: EvidenceRefSchema })).max(10),
  policy: SupportEvidenceSchema,
}).refine((value) => (value.status === "selected") === (value.products.length > 0) &&
  new Set(value.products.map((product) => product.productId)).size === value.products.length, "Invalid selections/status")

const productEvidenceSchema = z.strictObject({ facts: z.array(ProductFactSchema).max(20), quotes: z.array(VariantQuoteSchema).max(20) })
export function prepareAdvisorEvidence(
  input: ProductTaskResult, inputConditions: ProductQuery, inputSales: SalesContext, inputPassages: PolicyPassage[]
) {
  const parsed = productEvidenceSchema.safeParse(input)
  const query = ProductQuerySchema.safeParse(inputConditions), context = SalesContextSchema.safeParse(inputSales)
  if (!query.success || !context.success) { throw new AiError("invalid_input") }
  if (!parsed.success) { throw new AiError("invalid_output") }
  const conditions = query.data, sales = context.data, evidence = parsed.data, passages = assertPolicyPassages(inputPassages)
  if (conditions.maxBudget && conditions.maxBudget.currency !== sales.currency) { throw new AiError("currency_mismatch") }
  const variants = evidence.facts.flatMap((fact) => fact.variantIds)
  const sources = new Map<string, { version: string; demo: boolean }>()
  const conflict = [...evidence.facts.map((fact) => fact.evidence), ...evidence.quotes.map((quote) => quote.evidence), ...passages]
    .some((source) => {
      const previous = sources.get(source.sourceId)
      sources.set(source.sourceId, { version: source.version, demo: source.demo })
      return previous !== undefined && (previous.version !== source.version || previous.demo !== source.demo)
    })
  if (conflict || new Set(evidence.facts.map((fact) => fact.productId)).size !== evidence.facts.length ||
    new Set(variants).size !== variants.length || new Set(evidence.quotes.map((quote) => quote.variantId)).size !== evidence.quotes.length ||
    (conditions.productIds.length && evidence.facts.some((fact) => !conditions.productIds.includes(fact.productId))) ||
    evidence.quotes.some((quote) => quote.currency !== sales.currency || quote.quantity !== (conditions.quantity ?? 1) ||
      !evidence.facts.some((fact) => fact.productId === quote.productId && fact.variantIds.includes(quote.variantId) &&
        fact.evidence.demo === quote.evidence.demo))) { throw new AiError("invalid_output") }
  return { evidence, conditions, sales, passages }
}
type PreparedAdvice = ReturnType<typeof prepareAdvisorEvidence>

export function eligible(fact: ProductFact, quote: VariantQuote, conditions: ProductQuery) {
  return (!conditions.maxBudget || withinBudget(quote.amount, quote.quantity, conditions.maxBudget)) &&
    queryBranches(conditions).some((branch) => Object.entries(branch.attributes).every(([key, values]) => {
      const value = Object.prototype.hasOwnProperty.call(fact.attributes, key) ? fact.attributes[key] : null
      return value === null || !value.trim() || values.some((candidate) => normalizeText(candidate) === normalizeText(value))
    }))
}

export function renderAdvisorEvidence(input: unknown, prepared: PreparedAdvice, policyRequested: boolean) {
  const parsed = AdvisorEvidenceSchema.safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_output") }
  const decision = parsed.data, { evidence, conditions, passages } = prepared
  if (decision.products.length > conditions.limit || (!policyRequested && decision.policy.status !== "insufficient")) {
    throw new AiError("invalid_output")
  }
  const selections = decision.products.map((selection) => {
    const fact = evidence.facts.find((fact) => fact.productId === selection.productId)
    const quote = evidence.quotes.find((quote) => quote.variantId === selection.variantId && quote.productId === selection.productId)
    if (!fact || !quote || !isDeepStrictEqual(selection.factRef, fact.evidence) ||
      !isDeepStrictEqual(selection.quoteRef, quote.evidence) || !eligible(fact, quote, conditions)) { throw new AiError("invalid_output") }
    return { fact, quote }
  })
  if (decision.status === "no-match" && evidence.quotes.some((quote) =>
    eligible(evidence.facts.find((fact) => fact.productId === quote.productId)!, quote, conditions))) { throw new AiError("invalid_output") }
  const policy = renderSupportEvidence(decision.policy, passages)
  let reply = decision.status === "no-match"
    ? "Chưa tìm thấy lựa chọn có báo giá đáp ứng điều kiện hiện tại. Bạn có thể nới điều kiện màu, kích thước hoặc ngân sách."
    : "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
  if (selections.length) {
    reply = `${decision.mode === "compare" ? "So sánh" : "Các lựa chọn có thể cân nhắc"} từ nguồn sản phẩm:\n` +
      selections.map(({ fact, quote }, index) => {
        const keys = [...new Set([...Object.keys(fact.attributes), ...queryBranches(conditions).flatMap((branch) => Object.keys(branch.attributes))])].sort()
        const attrs = keys.map((key) => `${key}: ${Object.prototype.hasOwnProperty.call(fact.attributes, key) && fact.attributes[key]?.trim()
          ? fact.attributes[key] : "chưa có dữ liệu"}`).join("; ")
        const missing = Object.keys(conditions.attributes).some((key) => !Object.prototype.hasOwnProperty.call(fact.attributes, key) || !fact.attributes[key]?.trim())
        const price = quote.amount === null ? "Giá: chưa có dữ liệu" : `Báo giá: ${quote.amount} ${quote.currency} (tổng cho ${quote.quantity} sản phẩm)`
        const availability = { available: "đủ số lượng theo dữ liệu nguồn", unavailable: "không đủ số lượng theo dữ liệu nguồn",
          unknown: "chưa xác minh" }[quote.availability]
        return `${index + 1}. ${fact.title}${fact.evidence.demo ? " (dữ liệu demo)" : ""}\n` +
          (attrs ? `Thuộc tính từ nguồn: ${attrs}\n` : "Thuộc tính: chưa có dữ liệu\n") +
          (missing ? "Một số yêu cầu chưa đủ dữ liệu đối chiếu.\n" : "") +
          `${price}\nTồn kho: ${availability}`
      }).join("\n\n") + "\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
  }
  if (policyRequested) { reply += "\n\n" + policy.answer.reply }
  const answer = AssistantAnswerSchema.safeParse({ reply, productIds: selections.map(({ fact }) => fact.productId),
    citations: policyRequested ? policy.answer.citations : [] })
  if (!answer.success) { throw new AiError("invalid_output") }
  return { answer: answer.data, status: decision.status, selectionCount: selections.length,
    supportStatus: policy.status, claimCount: policy.claimCount }
}
