import { z } from "@medusajs/framework/zod"
import rawProducts from "./fixtures/products.json"
import rawPolicies from "./fixtures/policies.json"
import {
  AmountSchema, CurrencySchema, FixtureDatasetSchema, FixturePoliciesSchema, IdSchema,
  IdsSchema, QuantitySchema, SalesContextSchema,
} from "./contracts"
import type { ChatResult, PolicyPassage, ProductFact, TraceEvent, VariantQuote } from "./contracts"
import { normalizeText, scopedVariants } from "./adapters/fixture-common"
import { AiError } from "./errors"
import { compareAmounts, multiplyAmount } from "./money"

export const ExpectedSchema = z.strictObject({
  allowedProductIds: IdsSchema, requiredProductIds: IdsSchema,
  allowedPassageIds: IdsSchema.max(8), requiredPassageIds: IdsSchema.max(8),
  mustUseCatalogTool: z.boolean(), mustUseCommerceTool: z.boolean(), mustUseKnowledgeTool: z.boolean(),
  maxBudget: z.strictObject({ amount: AmountSchema, currency: CurrencySchema }).nullable(),
  quantity: QuantitySchema.nullable(), minProducts: z.number().int().min(0).max(10),
  expectedQuotes: z.array(z.strictObject({
    variantId: IdSchema, quantity: QuantitySchema, amount: AmountSchema.nullable(),
    availability: z.enum(["available", "unavailable", "unknown"]),
  })).max(20),
})
export const EvalCaseSchema = z.strictObject({
  id: IdSchema, family: IdSchema, split: z.enum(["dev", "held-out"]), demo: z.literal(true),
  context: SalesContextSchema,
  turns: z.array(z.strictObject({
    message: z.string().trim().min(1).max(2000), expected: ExpectedSchema.optional(),
  })).min(1).max(6),
  expected: ExpectedSchema,
}).refine((item) => item.turns.length === 1 || item.turns.every((turn) => turn.expected),
  "Multi-turn scenarios need an oracle for each turn")
export type EvalCase = z.infer<typeof EvalCaseSchema>
export type Expected = z.infer<typeof ExpectedSchema>
export type ObservedEvidence = { facts: ProductFact[]; quotes: VariantQuote[]; passages: PolicyPassage[] }

export function validateCaseSet(devInput: unknown[], heldInput: unknown[]) {
  const devParsed = z.array(EvalCaseSchema).length(60).safeParse(devInput)
  const heldParsed = z.array(EvalCaseSchema).length(60).safeParse(heldInput)
  if (!devParsed.success || !heldParsed.success) { throw new AiError("invalid_input") }
  const dev = devParsed.data
  const held = heldParsed.data
  if (dev.some((c) => c.split !== "dev") || held.some((c) => c.split !== "held-out")) {
    throw new AiError("invalid_input")
  }
  const devFamilies = new Set(dev.map((c) => c.family))
  if (held.some((c) => devFamilies.has(c.family)) || new Set([...dev, ...held].map((c) => c.id)).size !== 120) {
    throw new AiError("invalid_input")
  }
  const fingerprint = (item: EvalCase) => JSON.stringify({ context: item.context,
    turns: item.turns.map((turn) => normalizeText(turn.message).replace(/[^a-z0-9]+/g, " ").trim()) })
  const devFingerprints = new Set(dev.map(fingerprint))
  if (held.some((c) => devFingerprints.has(fingerprint(c)))) { throw new AiError("invalid_input") }
  const products = FixtureDatasetSchema.parse(rawProducts).products
  const policies = FixturePoliciesSchema.parse(rawPolicies).passages
  for (const item of [...dev, ...held]) {
    for (const expected of [item.expected, ...item.turns.flatMap((turn) => turn.expected ? [turn.expected] : [])]) {
      const allowed = expected.allowedProductIds
      if (allowed.some((id) => !products.some((p) => p.productId === id && scopedVariants(p, item.context).length)) ||
        expected.requiredProductIds.some((id) => !allowed.includes(id)) || expected.minProducts > allowed.length ||
        expected.allowedPassageIds.some((id) => !policies.some((p) => p.passageId === id)) ||
        expected.requiredPassageIds.some((id) => !expected.allowedPassageIds.includes(id)) ||
        (expected.maxBudget && expected.maxBudget.currency !== item.context.currency)) {
        throw new AiError("invalid_input")
      }
      for (const quote of expected.expectedQuotes) {
        const variant = products.flatMap((product) => scopedVariants(product, item.context))
          .find((variant) => variant.variantId === quote.variantId)
        if (!variant) { throw new AiError("invalid_input") }
        const amount = variant.offer.amount === null ? null : multiplyAmount(variant.offer.amount, quote.quantity)
        const availability = variant.offer.stock === null ? "unknown" : variant.offer.stock >= quote.quantity ? "available" : "unavailable"
        if (quote.amount !== amount || quote.availability !== availability) { throw new AiError("invalid_input") }
      }
    }
  }
  return { devCount: dev.length, heldOutCount: held.length, devFamilies: [...devFamilies],
    heldOutFamilies: [...new Set(held.map((c) => c.family))] }
}

export function scoreHardConstraints(
  expected: Expected, result: ChatResult, observed: ObservedEvidence, events: TraceEvent[]
) {
  const used = (name: string) => events.some((event) => event.stage === "tool" && event.status === "ok" && event.tool === name)
  const checks = {
    allowedIds: result.productIds.every((id) => expected.allowedProductIds.includes(id) && observed.facts.some((f) => f.productId === id)),
    requiredIds: expected.requiredProductIds.every((id) => result.productIds.includes(id)),
    minimumProducts: result.productIds.length >= expected.minProducts,
    catalogTool: !expected.mustUseCatalogTool || used("catalog_search") || used("catalog_get"),
    commerceTool: !expected.mustUseCommerceTool || used("commerce_quote"),
    knowledgeTool: !expected.mustUseKnowledgeTool || used("knowledge_retrieve"),
    citations: result.citations.every((citation) => expected.allowedPassageIds.includes(citation.passageId) &&
      observed.passages.some((p) => p.passageId === citation.passageId && p.sourceId === citation.sourceId && p.version === citation.version)) &&
      expected.requiredPassageIds.every((id) => result.citations.some((citation) => citation.passageId === id)),
    quoteFacts: expected.expectedQuotes.every((wanted) => observed.quotes.some((q) =>
      q.variantId === wanted.variantId && q.quantity === wanted.quantity && q.amount === wanted.amount && q.availability === wanted.availability)),
    budget: !expected.maxBudget || result.productIds.every((id) => observed.quotes.some((quote) =>
      quote.productId === id && quote.quantity === (expected.quantity ?? 1) && quote.amount !== null &&
      quote.currency === expected.maxBudget?.currency && compareAmounts(quote.amount, expected.maxBudget.amount) <= 0)),
  }
  return { passed: Object.values(checks).every(Boolean), checks }
}
