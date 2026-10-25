import { z } from "@medusajs/framework/zod"

export const IdSchema = z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/)
export const CurrencySchema = z.string().regex(/^[A-Z]{3}$/)
export const AmountSchema = z.string().regex(/^(0|[1-9]\d{0,11})(\.\d{1,4})?$/)
export const QuantitySchema = z.number().int().min(1).max(100)
export const BudgetSchema = z.strictObject({
  amount: AmountSchema, currency: CurrencySchema,
  operator: z.enum(["lt", "lte"]).optional(), scope: z.enum(["unit", "total"]).optional(),
})
export const IdsSchema = z.array(IdSchema).max(20).refine(
  (ids) => new Set(ids).size === ids.length, "IDs must be unique"
)
const attributesSchema = z.record(
  z.string().min(1).max(32), z.string().max(128).nullable()
).refine((attributes) => Object.keys(attributes).length <= 16, "Too many attributes")

export const SalesContextSchema = z.strictObject({
  regionId: IdSchema, salesChannelId: IdSchema, currency: CurrencySchema,
})
const QueryTermsSchema = z.array(z.string().trim().min(1).max(128)).max(8)
const QueryAttributesSchema = z.record(z.string().min(1).max(32),
  z.array(z.string().trim().min(1).max(128)).min(1).max(8)
).refine((attributes) => Object.keys(attributes).length <= 16, "Too many filters")
export const QueryAlternativeSchema = z.strictObject({ terms: QueryTermsSchema, attributes: QueryAttributesSchema })
  .refine((alternative) => Object.keys(alternative.attributes).every(
    (key) => !["__proto__", "constructor", "prototype"].includes(key)), "Reserved attribute")
  .refine((alternative) => alternative.terms.length > 0 || Object.keys(alternative.attributes).length > 0,
    "Empty alternative")
export const ProductQuerySchema = z.strictObject({
  terms: QueryTermsSchema, attributes: QueryAttributesSchema,
  alternatives: z.array(QueryAlternativeSchema).min(1).max(3).optional(),
  maxBudget: BudgetSchema.nullable(), quantity: QuantitySchema.optional(),
  productIds: IdsSchema,
  limit: z.number().int().min(1).max(20),
}).refine((query) => query.maxBudget?.scope !== "total" || query.quantity !== undefined,
  "Total budget requires explicit quantity")
export const EvidenceRefSchema = z.strictObject({
  sourceId: IdSchema, version: IdSchema, observedAt: z.iso.datetime(), demo: z.boolean(),
})
export const ProductFactSchema = z.strictObject({
  productId: IdSchema, variantIds: IdsSchema.min(1), title: z.string().min(1).max(200),
  attributes: attributesSchema, evidence: EvidenceRefSchema,
})
export const VariantQuoteSchema = z.strictObject({
  productId: IdSchema, variantId: IdSchema, amount: AmountSchema.nullable(),
  currency: CurrencySchema, quantity: QuantitySchema,
  availability: z.enum(["available", "unavailable", "unknown"]), evidence: EvidenceRefSchema,
})
export const PolicyPassageSchema = z.strictObject({
  sourceId: IdSchema, version: IdSchema, passageId: IdSchema,
  text: z.string().min(1).max(1500), demo: z.boolean(),
})
export const CitationSchema = PolicyPassageSchema.pick({
  passageId: true, sourceId: true, version: true,
})
export const AssistantAnswerSchema = z.strictObject({
  reply: z.string().min(1).max(4000), productIds: IdsSchema.max(10),
  citations: z.array(CitationSchema).max(8).refine(
    (citations) => new Set(citations.map((citation) => citation.passageId)).size === citations.length,
    "Citation IDs must be unique"
  ),
})
/**
 * Products the last product answer showed, in reply order, with their lowest verified price. Written by Medusa from the
 * verified result and the tool lease's quotes (never taken from the model), so follow-ups like "cái thứ 2" or "rẻ hơn"
 * can be resolved on the next turn.
 */
const HandleSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,199}$/)
export const ShownSchema = z.array(z.strictObject({
  productId: IdSchema, amount: AmountSchema.nullable(), currency: CurrencySchema,
  // Store sub category, audience collection and Vietnamese colour, read from Medusa; absent when unknown.
  kind: HandleSchema.optional(), audience: HandleSchema.optional(), color: z.string().min(1).max(40).optional(),
})).max(10)
export const ConversationStateSchema = z.strictObject({
  conditions: ProductQuerySchema.nullable(),
  history: z.array(z.strictObject({
    role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000),
  })).max(12),
  shown: ShownSchema.optional(),
})
export const UsageSchema = z.strictObject({
  inputTokens: z.number().int().nonnegative().nullable(),
  outputTokens: z.number().int().nonnegative().nullable(),
  modelCalls: z.number().int().nonnegative(), toolCalls: z.number().int().nonnegative(),
  retries: z.number().int().nonnegative(), totalMs: z.number().nonnegative(),
  costUsd: z.null(),
})
/**
 * One display-only step of a turn ("Hành trình xử lý" panel): fixed vocabulary and whole milliseconds, so no model text
 * can appear and Python and Medusa canonicalise it identically for native receipts.
 */
export const StepSchema = z.strictObject({
  agent: z.enum(["coordinator", "product", "support", "advisor", "compose", "medusa"]),
  kind: z.enum(["model", "tool", "rule", "route", "compose", "verify"]),
  name: IdSchema.nullable(), ms: z.number().int().min(0).max(60000), status: z.enum(["ok", "error"]),
})
export type Step = z.infer<typeof StepSchema>
export const ChatResultSchema = AssistantAnswerSchema.extend({
  nextState: ConversationStateSchema, traceId: IdSchema, usage: UsageSchema, steps: z.array(StepSchema).max(24).optional(),
})

const demoEvidence = EvidenceRefSchema.extend({ demo: z.literal(true) })
const fixtureOffer = z.strictObject({
  context: SalesContextSchema, amount: AmountSchema.nullable(),
  stock: z.number().int().nonnegative().max(100000).nullable(), evidence: demoEvidence,
})
export const FixtureProductSchema = z.strictObject({
  productId: IdSchema, title: z.string().min(1).max(200), attributes: attributesSchema,
  keywords: z.array(z.string().min(1).max(128)).max(20), evidence: demoEvidence,
  variants: z.array(z.strictObject({
    variantId: IdSchema, offers: z.array(fixtureOffer).min(1).max(10),
  })).min(1).max(20),
})
export const FixtureDatasetSchema = z.strictObject({
  version: IdSchema, products: z.array(FixtureProductSchema).min(1).max(100),
}).superRefine((dataset, context) => {
  const products = new Set<string>()
  const variants = new Set<string>()
  for (const product of dataset.products) {
    if (products.has(product.productId)) {
      context.addIssue({ code: "custom", message: "Duplicate product ID" })
    }
    products.add(product.productId)
    if (product.evidence.version !== dataset.version) {
      context.addIssue({ code: "custom", message: "Fixture version does not match evidence" })
    }
    for (const variant of product.variants) {
      if (variants.has(variant.variantId)) {
        context.addIssue({ code: "custom", message: "Duplicate variant ID" })
      }
      variants.add(variant.variantId)
      const offers = new Set<string>()
      for (const offer of variant.offers) {
        const key = JSON.stringify(offer.context)
        if (offers.has(key) || offer.evidence.version !== dataset.version) {
          context.addIssue({ code: "custom", message: "Duplicate context or inconsistent offer evidence" })
        }
        offers.add(key)
      }
    }
  }
})
export const FixturePoliciesSchema = z.strictObject({
  version: IdSchema,
  passages: z.array(PolicyPassageSchema.extend({ demo: z.literal(true) })).min(1).max(100),
}).superRefine((dataset, context) => {
  const ids = dataset.passages.map((passage) => passage.passageId)
  if (new Set(ids).size !== ids.length || dataset.passages.some((p) => p.version !== dataset.version)) {
    context.addIssue({ code: "custom", message: "Duplicate passage ID or inconsistent policy version" })
  }
})

export type SalesContext = z.infer<typeof SalesContextSchema>
export type ProductQuery = z.infer<typeof ProductQuerySchema>
export type QueryAlternative = z.infer<typeof QueryAlternativeSchema>

/** Each entry is a complete conjunctive filter; a product matches the query when it matches any entry. */
export function queryBranches(query: ProductQuery): Array<{ terms: string[]; attributes: Record<string, string[]> }> {
  if (!query.alternatives?.length) { return [{ terms: query.terms, attributes: query.attributes }] }
  return query.alternatives.map((alternative) => ({
    terms: [...query.terms, ...alternative.terms], attributes: { ...query.attributes, ...alternative.attributes },
  }))
}
export type EvidenceRef = z.infer<typeof EvidenceRefSchema>
export type ProductFact = z.infer<typeof ProductFactSchema>
export type VariantQuote = z.infer<typeof VariantQuoteSchema>
export type PolicyPassage = z.infer<typeof PolicyPassageSchema>
export type AssistantAnswer = z.infer<typeof AssistantAnswerSchema>
export type ConversationState = z.infer<typeof ConversationStateSchema>
export type ChatResult = z.infer<typeof ChatResultSchema>
export type Usage = z.infer<typeof UsageSchema>
export type FixtureDataset = z.infer<typeof FixtureDatasetSchema>
export type FixtureProduct = z.infer<typeof FixtureProductSchema>

export interface CatalogProvider {
  search(query: ProductQuery, context: SalesContext): Promise<ProductFact[]>
  getProducts(ids: string[], context: SalesContext): Promise<ProductFact[]>
}
export interface CommerceProvider {
  quote(ids: string[], context: SalesContext, quantity: number): Promise<VariantQuote[]>
}
export interface KnowledgeProvider {
  readonly scope?: Readonly<{ salesChannelId: string; locale: "vi" }>
  retrieve(query: string, limit: number): Promise<PolicyPassage[]>
}

export type ToolCall = { id: string; name: string; arguments: unknown }
export type ModelMessage = {
  role: "system" | "user" | "assistant" | "tool"
  content: string | null
  toolCalls?: ToolCall[]
  toolCallId?: string
}
export type ToolDefinition = {
  name: string
  description: string
  parameters: Record<string, unknown>
}
export type ModelRequest = { messages: ModelMessage[]; tools: ToolDefinition[] }
export type ModelResponse = {
  model: string
  content: string | null
  toolCalls: ToolCall[]
  finishReason: "stop" | "tool_calls"
  usage: { inputTokens: number | null; outputTokens: number | null }
}
export interface AiProvider {
  complete(request: ModelRequest, signal: AbortSignal): Promise<ModelResponse>
}
export type TraceEvent = {
  stage: "model" | "tool" | "validation" | "routing" | "handoff"
  status: "ok" | "error"
  durationMs: number
  tool?: string
  model?: string
  code?: string
  agent?: "coordinator" | "product" | "advisor" | "support"
  promptVersion?: string
  configurationId?: "B0" | "B1" | "B2"
  branch?: "clarify" | "product" | "policy" | "combined"
  sender?: "coordinator" | "product" | "advisor" | "support"
  traceId?: string
  taskId?: string
  parentTaskId?: string | null
  handoffVersion?: "ai-handoff-v1"
  semanticVersion?: "commerce-semantics-v2"
  handoffStatus?: "ok" | "empty" | "error"
  factCount?: number
  quoteCount?: number
  passageCount?: number
  supportStatus?: "supported" | "partial" | "insufficient" | "no-source"
  claimCount?: number
  adviceStatus?: "selected" | "no-match" | "insufficient"
  selectionCount?: number
}
export interface BudgetController {
  readonly deadlineAt: number
  remainingMs(): number
  takeModel(): void
  takeTool(): void
  takeRetry(): void
  addUsage(usage: ModelResponse["usage"]): void
  summary(): Usage
}
export interface TraceCollector {
  record(event: TraceEvent): void
  readonly events: TraceEvent[]
}
export type RunContext = {
  traceId: string
  configurationId: "B0" | "B1" | "B2"
  state: ConversationState
  sales: SalesContext
  provider: AiProvider
  catalog: CatalogProvider
  commerce: CommerceProvider
  knowledge: KnowledgeProvider
  budget: BudgetController
  telemetry: TraceCollector
}
