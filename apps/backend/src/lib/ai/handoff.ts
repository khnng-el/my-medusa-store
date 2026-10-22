import { randomUUID } from "node:crypto"
import { isDeepStrictEqual } from "node:util"
import { z } from "@medusajs/framework/zod"
import type { CoordinatorPlan } from "./agent-contracts"
import {
  IdSchema, PolicyPassageSchema, ProductFactSchema, ProductQuerySchema, QuantitySchema,
  SalesContextSchema, VariantQuoteSchema,
} from "./contracts"
import type { PolicyPassage, ProductFact, RunContext, VariantQuote } from "./contracts"
import { COMMERCE_SEMANTICS_VERSION } from "./commerce-semantics"
import { AiError, AiErrorCodeSchema } from "./errors"
import type { AiErrorCode } from "./errors"
import { COORDINATOR_PROMPT_VERSION } from "./prompts/coordinator"
import { PRODUCT_PROMPT_VERSION } from "./prompts/product"
import { SUPPORT_PROMPT_VERSION } from "./prompts/support"
import { ADVISOR_PROMPT_VERSION } from "./prompts/advisor"

export const HANDOFF_VERSION = "ai-handoff-v1"
export const AgentRoleSchema = z.enum(["coordinator", "product", "support", "advisor"])
export type AgentRole = z.infer<typeof AgentRoleSchema>
export type HandoffEvidence = { facts: ProductFact[]; quotes: VariantQuote[]; passages: PolicyPassage[] }
export const emptyEvidence = (): HandoffEvidence => ({ facts: [], quotes: [], passages: [] })

export const CoordinatorPlanSchema = z.strictObject({
  branch: z.enum(["clarify", "product", "policy", "combined"]), conditions: ProductQuerySchema.nullable(),
  quantity: QuantitySchema, policyQuery: z.string().trim().min(1).max(500).nullable(),
  clarification: z.string().trim().min(1).max(1000).nullable(),
}).refine((plan) =>
  (plan.branch === "clarify") === (plan.clarification !== null) &&
  (["policy", "combined"].includes(plan.branch)) === (plan.policyQuery !== null) &&
  (plan.conditions?.quantity === undefined || plan.conditions.quantity === plan.quantity) &&
  (!["product", "combined"].includes(plan.branch) || (plan.conditions !== null &&
    (plan.conditions.terms.length > 0 || Object.keys(plan.conditions.attributes).length > 0 || plan.conditions.productIds.length > 0 || !!plan.conditions.alternatives?.length))),
"Inconsistent trusted plan")

export const HandoffSchema = z.strictObject({
  version: z.literal(HANDOFF_VERSION), semanticVersion: z.literal(COMMERCE_SEMANTICS_VERSION),
  taskId: IdSchema, traceId: IdSchema, sender: AgentRoleSchema, recipient: AgentRoleSchema,
  parentTaskId: IdSchema.nullable(),
  status: z.enum(["ok", "empty", "error"]), errorCode: AiErrorCodeSchema.nullable(),
  deadlineAt: z.number().int().positive(), budgetRef: IdSchema,
  sales: SalesContextSchema, plan: CoordinatorPlanSchema,
  evidence: z.strictObject({
    facts: z.array(ProductFactSchema).max(20), quotes: z.array(VariantQuoteSchema).max(20),
    passages: z.array(PolicyPassageSchema).max(8),
  }),
}).superRefine((handoff, ctx) => {
  const { sender, recipient, plan, evidence, sales, status, errorCode } = handoff
  const productBranch = ["product", "combined"].includes(plan.branch)
  const policyBranch = ["policy", "combined"].includes(plan.branch)
  const edge = (sender === "coordinator" && ((recipient === "product" && productBranch) || (recipient === "support" && policyBranch))) ||
    (sender === "product" && recipient === "advisor" && productBranch) ||
    (sender === "support" && ((recipient === "advisor" && plan.branch === "combined") || (recipient === "coordinator" && plan.branch === "policy")))
  const count = evidence.facts.length + evidence.quotes.length + evidence.passages.length
  const expectedStatus = errorCode ? "error" : sender === "coordinator" || count > 0 ? "ok" : "empty"
  const variants = evidence.facts.flatMap((fact) => fact.variantIds)
  const productIds = evidence.facts.map((fact) => fact.productId)
  const passageIds = evidence.passages.map((passage) => passage.passageId)
  const quoteIds = evidence.quotes.map((quote) => quote.variantId)
  const sourceVersions = new Map<string, { version: string; demo: boolean }>()
  const conflictingSource = [...evidence.facts.map((fact) => fact.evidence),
    ...evidence.quotes.map((quote) => quote.evidence), ...evidence.passages,
  ].some((source) => {
    const previous = sourceVersions.get(source.sourceId)
    sourceVersions.set(source.sourceId, { version: source.version, demo: source.demo })
    return previous !== undefined && (previous.version !== source.version || previous.demo !== source.demo)
  })
  const invalid = !edge || status !== expectedStatus || (errorCode !== null && count !== 0) ||
    conflictingSource || handoff.taskId === handoff.parentTaskId ||
    (sender === "coordinator" && count !== 0) ||
    (sender === "product" && evidence.passages.length > 0) ||
    (sender === "support" && evidence.facts.length + evidence.quotes.length > 0) ||
    (productBranch && plan.conditions?.maxBudget && plan.conditions.maxBudget.currency !== sales.currency) ||
    new Set(variants).size !== variants.length || new Set(productIds).size !== productIds.length ||
    new Set(passageIds).size !== passageIds.length || new Set(quoteIds).size !== quoteIds.length ||
    (plan.conditions && plan.conditions.productIds.length > 0 && productIds.some((id) => !plan.conditions!.productIds.includes(id))) ||
    evidence.quotes.some((quote) => quote.currency !== sales.currency || quote.quantity !== plan.quantity ||
      !evidence.facts.some((fact) => fact.productId === quote.productId && fact.variantIds.includes(quote.variantId)))
  if (invalid) { ctx.addIssue({ code: "custom", message: "Invalid handoff boundary" }) }
})
export type AgentHandoff = z.infer<typeof HandoffSchema>

export function receiveHandoff(
  input: unknown, sender: AgentRole, recipient: AgentRole, plan: CoordinatorPlan, context: RunContext,
  parentTaskId: string | null = null
): AgentHandoff {
  const parsed = HandoffSchema.safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_output") }
  const result = parsed.data
  if (result.traceId !== context.traceId || result.budgetRef !== context.traceId ||
    result.sender !== sender || result.recipient !== recipient || result.parentTaskId !== parentTaskId ||
    result.deadlineAt !== context.budget.deadlineAt || !isDeepStrictEqual(result.sales, context.sales) ||
    !isDeepStrictEqual(result.plan, plan)) { throw new AiError("invalid_output") }
  if (!context.budget.remainingMs()) { throw new AiError("timeout") }
  return result
}

export function createHandoff(
  sender: AgentRole, recipient: AgentRole, plan: CoordinatorPlan, evidence: HandoffEvidence,
  context: RunContext, errorCode: AiErrorCode | null = null, parentTaskId: string | null = null
): AgentHandoff {
  const count = evidence.facts.length + evidence.quotes.length + evidence.passages.length
  return receiveHandoff({ version: HANDOFF_VERSION, semanticVersion: COMMERCE_SEMANTICS_VERSION,
    taskId: randomUUID(), traceId: context.traceId, sender, recipient, parentTaskId,
    status: errorCode ? "error" : sender === "coordinator" || count > 0 ? "ok" : "empty", errorCode,
    deadlineAt: context.budget.deadlineAt, budgetRef: context.traceId,
    sales: context.sales, plan, evidence,
  }, sender, recipient, plan, context, parentTaskId)
}

export function traceHandoff(handoff: AgentHandoff, context: RunContext): void {
  const versions = { coordinator: COORDINATOR_PROMPT_VERSION, product: PRODUCT_PROMPT_VERSION,
    support: SUPPORT_PROMPT_VERSION, advisor: ADVISOR_PROMPT_VERSION }
  context.telemetry.record({ stage: "handoff", status: handoff.status === "error" ? "error" : "ok",
    durationMs: 0, agent: handoff.recipient, sender: handoff.sender,
    promptVersion: versions[handoff.recipient], configurationId: context.configurationId,
    branch: handoff.plan.branch, traceId: handoff.traceId, taskId: handoff.taskId, parentTaskId: handoff.parentTaskId,
    handoffVersion: handoff.version, semanticVersion: handoff.semanticVersion, handoffStatus: handoff.status,
    factCount: handoff.evidence.facts.length, quoteCount: handoff.evidence.quotes.length,
    passageCount: handoff.evidence.passages.length,
    ...(handoff.errorCode ? { code: handoff.errorCode } : {}),
  })
}
