import { z } from "@medusajs/framework/zod"
import { CoordinatorOutputSchema, mergeConditions, normalizeCoordinatorOutput } from "../agent-contracts"
import type { CoordinatorPlan } from "../agent-contracts"
import { callAgent, parseAgentJson } from "../agent-model"
import { ConversationStateSchema, SalesContextSchema } from "../contracts"
import type { RunContext } from "../contracts"
import { AiError } from "../errors"
import { COMMERCE_SEMANTICS_VERSION } from "../commerce-semantics"
import { COORDINATOR_PROMPT, COORDINATOR_PROMPT_VERSION } from "../prompts/coordinator"
import { forNewKind, keepShopperWords } from "../../catalog/rag/intent"

export async function coordinate(message: string, context: RunContext): Promise<CoordinatorPlan> {
  const input = z.string().trim().min(1).max(2000).safeParse(message)
  const state = ConversationStateSchema.safeParse(context.state)
  if (!input.success || !state.success || !SalesContextSchema.safeParse(context.sales).success) {
    throw new AiError("invalid_input")
  }
  const response = await callAgent("coordinator", COORDINATOR_PROMPT_VERSION, [
    { role: "system", content: COORDINATOR_PROMPT },
    { role: "system", content: JSON.stringify({ trustedSalesContext: context.sales,
      trustedConditions: state.data.conditions, trustedQuantity: state.data.conditions?.quantity ?? 1,
      semanticVersion: COMMERCE_SEMANTICS_VERSION, outputSchema: z.toJSONSchema(CoordinatorOutputSchema) }) },
    { role: "user", content: JSON.stringify({ message: input.data,
      userHistory: state.data.history.filter((turn) => turn.role === "user") }) },
  ], [], context)
  if (response.toolCalls.length) { throw new AiError("invalid_tool") }
  if (response.finishReason !== "stop") { throw new AiError("invalid_output") }
  const parsed = CoordinatorOutputSchema.safeParse(normalizeCoordinatorOutput(parseAgentJson(response.content)))
  if (!parsed.success) { throw new AiError("invalid_output") }
  const output = parsed.data
  const previousQuantity = state.data.conditions?.quantity ?? 1
  if (output.branch === "policy" && output.quantity !== null && output.quantity !== previousQuantity) {
    throw new AiError("invalid_output")
  }
  const quantity = output.quantity ?? (output.resetConditions ? 1 : previousQuantity)
  let conditions
  // A new kind of product drops the old kind's filters; policy and clarify turns never change conditions.
  const previous = ["product", "combined"].includes(output.branch) ? forNewKind(state.data.conditions, input.data) : state.data.conditions
  try { conditions = mergeConditions(previous, output.conditionsUpdate, output.resetConditions, quantity) }
  catch { throw new AiError("invalid_output") }
  // Only adds back words the model dropped: an empty product query stays invalid below, and explicit products
  // (comparisons, "cái này") are read by id, not narrowed by words.
  if (conditions && ["product", "combined"].includes(output.branch) && !conditions.productIds.length && (conditions.terms.length ||
    Object.keys(conditions.attributes).length || conditions.alternatives?.length)) {
    conditions = keepShopperWords(conditions, input.data)
  }
  let plan: CoordinatorPlan = { branch: output.branch, conditions, quantity,
    policyQuery: output.policyQuery, clarification: output.clarification }
  if (["product", "combined"].includes(plan.branch)) {
    if (!conditions || (!conditions.terms.length && !Object.keys(conditions.attributes).length && !conditions.productIds.length && !conditions.alternatives?.length)) {
      throw new AiError("invalid_output")
    }
    if (conditions.maxBudget && conditions.maxBudget.currency !== context.sales.currency) {
      plan = { ...plan, branch: "clarify", policyQuery: null,
        clarification: `Cửa hàng đang dùng ${context.sales.currency}. Bạn muốn đặt ngân sách bao nhiêu theo ${context.sales.currency}? Tôi chưa có dữ liệu tỷ giá.` }
    }
  }
  context.telemetry.record({ stage: "routing", status: "ok", durationMs: 0,
    agent: "coordinator", promptVersion: COORDINATOR_PROMPT_VERSION,
    configurationId: context.configurationId, branch: plan.branch })
  return plan
}
