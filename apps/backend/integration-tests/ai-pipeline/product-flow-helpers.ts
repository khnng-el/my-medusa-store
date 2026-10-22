import type { MedusaContainer } from "@medusajs/framework/types"
import type { ConversationState, KnowledgeProvider, ModelResponse, PolicyPassage, ProductFact, ProductQuery, RunContext,
  SalesContext, ToolCall, VariantQuote } from "../../src/lib/ai/contracts"
import type { ConditionsUpdateSchema } from "../../src/lib/ai/agent-contracts"
import type { z } from "@medusajs/framework/zod"
import { Budget } from "../../src/lib/ai/budget"
import { Telemetry } from "../../src/lib/ai/telemetry"
import { AiError } from "../../src/lib/ai/errors"
import { runMultiAgent } from "../../src/lib/ai/orchestrator"
import { scriptedAdvice } from "./advisor-test-utils"
import { FixtureKnowledge } from "../../src/lib/ai/adapters/fixture-knowledge"

type Evidence = { facts: ProductFact[]; quotes: VariantQuote[] }
type Options = {
  compare?: boolean
  state?: ConversationState
  update?: z.infer<typeof ConditionsUpdateSchema>
  quantity?: number | null
  budget?: Budget
  firstCalls?: ToolCall[]
  secondCalls?: (facts: ProductFact[]) => ToolCall[]
  answer?: (evidence: Evidence, passages: PolicyPassage[]) => unknown
  policyQuery?: string
  knowledge?: KnowledgeProvider
  beforeSearch?: () => Promise<void>
}
const response = (content: unknown, toolCalls: ToolCall[] = []): ModelResponse => ({
  model: "scripted-offline", content: toolCalls.length ? null : JSON.stringify(content), toolCalls,
  finishReason: toolCalls.length ? "tool_calls" : "stop", usage: { inputTokens: null, outputTokens: null },
})

// Only the external model boundary is scripted. Agents, tools, validation and DB readers remain real.
export function productScenario(container: MedusaContainer, sales: SalesContext, query: ProductQuery, options: Options = {}) {
  let modelStep = 0
  let productRound = 0
  const observed: Evidence = { facts: [], quotes: [] }
  const context: RunContext = require("../../src/lib/ai/adapters/medusa-context").createMedusaContext(container, {
    traceId: "s3-product-test", configurationId: "B1", sales,
    state: options.state ?? { conditions: null, history: [] },
    budget: options.budget ?? new Budget(), telemetry: new Telemetry(),
    knowledge: options.knowledge ?? (options.policyQuery ? new FixtureKnowledge() : { retrieve: async () => { throw new AiError("invalid_tool") } }),
    provider: { complete: async (request) => {
      if (modelStep++ === 0) {
        return response({ branch: options.policyQuery ? "combined" : "product", conditionsUpdate: options.update ?? {
          terms: query.terms, attributes: query.attributes, maxBudget: query.maxBudget,
          productIds: query.productIds, limit: query.limit,
        }, quantity: options.quantity === undefined ? query.quantity ?? 1 : options.quantity,
        resetConditions: false, policyQuery: options.policyQuery ?? null, clarification: null })
      }
      if (request.tools.length) {
        const trusted = JSON.parse(request.messages[1].content ?? "{}")
        if (productRound++ === 0) {
          await options.beforeSearch?.()
          return response(null, options.firstCalls ?? [{ id: "search_1", name: options.compare ? "catalog_get" : "catalog_search",
            arguments: options.compare ? { productIds: trusted.trustedQuery.productIds } : trusted.trustedQuery }])
        }
        const facts: ProductFact[] = JSON.parse(request.messages.at(-1)?.content ?? "[]")
        observed.facts = facts
        if (options.secondCalls) { return response(null, options.secondCalls(facts)) }
        const variantIds = facts.flatMap((fact) => fact.variantIds)
        return variantIds.length ? response(null, [{ id: "quote_1", name: "commerce_quote",
          arguments: { variantIds, quantity: trusted.trustedQuantity } }]) : response({ done: true })
      }
      const input = JSON.parse(request.messages.at(-1)?.content ?? "{}")
      const evidence = input.evidence
      if (!evidence) { throw new AiError("invalid_response") }
      Object.assign(observed, evidence)
      return response(options.answer ? options.answer(evidence, input.policyPassages) :
        scriptedAdvice(evidence, input.policyPassages, options.compare ? "compare" : "recommend"))
    } },
  })
  return { context, observed }
}

export async function executeProductCase(
  caseId: string, scenario: ReturnType<typeof productScenario>, message = "Yêu cầu sản phẩm thử nghiệm"
) {
  scenario.context.traceId = `s3_${caseId}`
  try {
    const result = await runMultiAgent(message, scenario.context)
    console.log("AI_PRODUCT_ACCEPTANCE " + JSON.stringify({ caseId, level: "scripted-medusa-db", traceId: scenario.context.traceId,
      sales: scenario.context.sales, result, evidence: scenario.observed, events: scenario.context.telemetry.events }))
    return result
  } catch (error) {
    console.log("AI_PRODUCT_ACCEPTANCE " + JSON.stringify({ caseId, level: "scripted-medusa-db", traceId: scenario.context.traceId,
      errorCode: error instanceof AiError ? error.code : "unexpected", usage: scenario.context.budget.summary(),
      events: scenario.context.telemetry.events }))
    throw error
  }
}
