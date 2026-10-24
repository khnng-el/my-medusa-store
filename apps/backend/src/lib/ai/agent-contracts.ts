import { z } from "@medusajs/framework/zod"
import { BudgetSchema, IdsSchema, ProductQuerySchema, QuantitySchema, QueryAlternativeSchema } from "./contracts"
import type { ProductFact, ProductQuery, VariantQuote } from "./contracts"

const attributeKey = z.string().min(1).max(32).refine(
  (key) => !["__proto__", "constructor", "prototype"].includes(key), "Reserved attribute"
)
export const ConditionsUpdateSchema = z.strictObject({
  terms: ProductQuerySchema.shape.terms.optional(),
  attributes: z.record(attributeKey,
    z.array(z.string().trim().min(1).max(128)).min(1).max(8).nullable()
  ).refine((values) => Object.keys(values).length <= 16).optional(),
  alternatives: z.array(QueryAlternativeSchema).max(3).optional(),
  maxBudget: BudgetSchema.nullable().optional(),
  productIds: IdsSchema.optional(), limit: ProductQuerySchema.shape.limit.optional(),
})
export const CoordinatorOutputSchema = z.strictObject({
  branch: z.enum(["clarify", "product", "policy", "combined"]),
  conditionsUpdate: ConditionsUpdateSchema, resetConditions: z.boolean(),
  quantity: QuantitySchema.nullable(), policyQuery: z.string().trim().min(1).max(500).nullable(),
  clarification: z.string().trim().min(1).max(1000).nullable(),
}).superRefine((plan, ctx) => {
  if ((plan.branch === "clarify") !== (plan.clarification !== null) ||
    (["policy", "combined"].includes(plan.branch)) !== (plan.policyQuery !== null) ||
    (plan.branch === "policy" && (Object.keys(plan.conditionsUpdate).length > 0 || plan.resetConditions))) {
    ctx.addIssue({ code: "custom", message: "Inconsistent routing fields" })
  }
})
/**
 * Models often fill every key of the output schema with null. For the optional update fields null means "no change",
 * exactly like omission, so it is dropped here; maxBudget keeps null (it means "remove the budget").
 */
const NULLABLE_PLACEHOLDERS = new Set(["terms", "attributes", "alternatives", "productIds", "limit"])
export function normalizeCoordinatorOutput(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) { return raw }
  const output: Record<string, unknown> = { ...raw }
  if (output.conditionsUpdate === null) { output.conditionsUpdate = {} }
  if (output.resetConditions === null) { output.resetConditions = false }
  const update = output.conditionsUpdate
  if (typeof update === "object" && update !== null && !Array.isArray(update)) {
    // A policy turn never changes conditions, so there even maxBudget: null is only a placeholder.
    output.conditionsUpdate = Object.fromEntries(Object.entries(update).filter(
      ([key, value]) => value !== null || (output.branch !== "policy" && !NULLABLE_PLACEHOLDERS.has(key))))
  }
  return output
}
export type CoordinatorPlan = {
  branch: "clarify" | "product" | "policy" | "combined"
  conditions: ProductQuery | null
  quantity: number
  policyQuery: string | null
  clarification: string | null
}
export type ProductTaskResult = { facts: ProductFact[]; quotes: VariantQuote[] }

export function mergeConditions(
  previous: ProductQuery | null, update: z.infer<typeof ConditionsUpdateSchema>, reset: boolean,
  quantity: number = reset ? 1 : previous?.quantity ?? 1
): ProductQuery | null {
  const base = reset ? null : previous
  if (!base && !Object.keys(update).length && quantity === 1) { return null }
  const attributes = { ...(base?.attributes ?? {}) }
  for (const [key, value] of Object.entries(update.attributes ?? {})) {
    if (value === null) { delete attributes[key] } else { attributes[key] = [...value] }
  }
  const { alternatives: updated, ...rest } = update
  const alternatives = updated !== undefined ? updated : base?.alternatives
  return ProductQuerySchema.parse({
    terms: base?.terms ?? [], maxBudget: base?.maxBudget ?? null,
    productIds: base?.productIds ?? [], limit: base?.limit ?? 5,
    ...rest, attributes, ...(alternatives?.length ? { alternatives } : {}),
    ...((quantity !== 1 || base?.quantity !== undefined || update.maxBudget?.scope === "total") ? { quantity } : {}),
  })
}
