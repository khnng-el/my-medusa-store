import { AssistantAnswerSchema, ProductFactSchema, ProductQuerySchema, VariantQuoteSchema } from "./contracts"
import type { AssistantAnswer, PolicyPassage, ProductFact, ProductQuery, VariantQuote } from "./contracts"
import { AiError } from "./errors"
import { assertPolicyPassages } from "./policy-grounding"
import { withinBudget } from "./commerce-semantics"

export function validateChatResult(
  input: unknown, facts: ProductFact[], passages: PolicyPassage[], quotes: VariantQuote[],
  conditions: ProductQuery | null = null, requireCitations = false
): AssistantAnswer {
  const parsed = AssistantAnswerSchema.safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_output") }
  const result = parsed.data
  passages = assertPolicyPassages(passages)
  if (facts.some((fact) => !ProductFactSchema.safeParse(fact).success) ||
    quotes.some((quote) => !VariantQuoteSchema.safeParse(quote).success) ||
    (conditions !== null && !ProductQuerySchema.safeParse(conditions).success)) { throw new AiError("invalid_output") }
  if (requireCitations && passages.length && !result.citations.length) { throw new AiError("invalid_output") }
  const budget = conditions?.maxBudget
  if (result.productIds.some((id) => !facts.some((fact) => fact.productId === id) ||
    !quotes.some((quote) => quote.productId === id &&
      facts.some((fact) => fact.productId === id && fact.variantIds.includes(quote.variantId)) &&
      (conditions?.quantity === undefined || quote.quantity === conditions.quantity) &&
      (!budget || (quote.currency === budget.currency && withinBudget(quote.amount, quote.quantity, budget))))) ||
    result.citations.some((citation) => !passages.some((passage) =>
      passage.passageId === citation.passageId && passage.sourceId === citation.sourceId &&
      passage.version === citation.version
    ))) {
    throw new AiError("invalid_output")
  }
  return result
}
