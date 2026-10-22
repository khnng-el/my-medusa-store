import { z } from "@medusajs/framework/zod"
import { isDeepStrictEqual } from "node:util"
import type { CoordinatorPlan, ProductTaskResult } from "../agent-contracts"
import { callAgent, parseAgentJson } from "../agent-model"
import { ProductQuerySchema, QuantitySchema, SalesContextSchema } from "../contracts"
import type { ModelMessage, ProductFact, RunContext, ToolCall, VariantQuote } from "../contracts"
import { AiError } from "../errors"
import { PRODUCT_PROMPT, PRODUCT_PROMPT_VERSION } from "../prompts/product"
import { withinDeadline } from "../provider"
import { CatalogGetSchema, catalogDefinitions, getCatalogProducts, searchCatalog } from "../tools/catalog"
import { CommerceQuoteSchema, commerceDefinition, quoteCommerce } from "../tools/commerce"

export const PRODUCT_TOOL_DEFINITIONS = [...catalogDefinitions, commerceDefinition]
const callSchema = z.strictObject({ id: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  name: z.enum(["catalog_search", "catalog_get", "commerce_quote"]), arguments: z.unknown() })

export async function runProductTask(plan: CoordinatorPlan, context: RunContext): Promise<ProductTaskResult> {
  const parsed = ProductQuerySchema.safeParse(plan.conditions)
  if (!parsed.success || !QuantitySchema.safeParse(plan.quantity).success ||
    !SalesContextSchema.safeParse(context.sales).success || !["product", "combined"].includes(plan.branch)) {
    throw new AiError("invalid_input")
  }
  const query = parsed.data
  if (query.quantity !== undefined && query.quantity !== plan.quantity) { throw new AiError("invalid_input") }
  if (query.maxBudget && query.maxBudget.currency !== context.sales.currency) { throw new AiError("currency_mismatch") }
  const messages: ModelMessage[] = [
    { role: "system", content: PRODUCT_PROMPT },
    { role: "system", content: JSON.stringify({ trustedQuery: query, trustedQuantity: plan.quantity,
      trustedSalesContext: context.sales, toolRounds: 2 }) },
  ]
  const facts = new Map<string, ProductFact>()
  const quotes = new Map<string, VariantQuote>()
  const seenCalls = new Set<string>()
  for (let round = 0; round < 2; round++) {
    const response = await callAgent("product", PRODUCT_PROMPT_VERSION, messages, PRODUCT_TOOL_DEFINITIONS, context)
    if (!response.toolCalls.length) {
      // The final message only signals "enough evidence"; its content is never used, so its format does not matter.
      if (response.finishReason !== "stop") { throw new AiError("invalid_output") }
      break
    }
    if (response.finishReason !== "tool_calls" || response.toolCalls.length > 6) { throw new AiError("invalid_response") }
    for (const call of response.toolCalls) {
      if (!PRODUCT_TOOL_DEFINITIONS.some((tool) => tool.name === call.name)) { throw new AiError("invalid_tool") }
      if (!callSchema.safeParse(call).success || seenCalls.has(call.id)) { throw new AiError("invalid_response") }
      seenCalls.add(call.id)
      parseAgentJson(JSON.stringify(call.arguments) ?? null)
    }
    // The server, not the model, fills catalog_search arguments with the trusted query: the model only decides to
    // search. Trust is unchanged (the arguments had to equal this query anyway) but formulation drift can no longer
    // fail the turn. Other tools keep their strict argument checks.
    const calls = response.toolCalls.map((call) => (call.name === "catalog_search" ? { ...call, arguments: query } : call))
    for (const call of calls) { checkArguments(call) }
    messages.push({ role: "assistant", content: response.content, toolCalls: calls })
    for (const call of calls) {
      const startedAt = Date.now()
      try {
        context.budget.takeTool()
        const output = await withinDeadline(async () => {
          if (call.name === "catalog_search") {
            const result = await searchCatalog(call.arguments, context.catalog, context.sales)
            result.facts.forEach((fact) => facts.set(fact.productId, fact))
            return result.facts
          }
          if (call.name === "catalog_get") {
            const result = await getCatalogProducts(call.arguments, context.catalog, context.sales)
            result.forEach((fact) => facts.set(fact.productId, fact))
            return result
          }
          const result = await quoteCommerce(call.arguments, context.commerce, context.sales, [...facts.values()])
          result.forEach((quote) => quotes.set(quote.variantId, quote))
          return result
        }, context.budget)
        context.telemetry.record({ stage: "tool", status: "ok", tool: call.name, agent: "product",
          promptVersion: PRODUCT_PROMPT_VERSION, configurationId: context.configurationId,
          durationMs: Date.now() - startedAt })
        messages.push({ role: "tool", toolCallId: call.id, content: JSON.stringify(output) })
      } catch (error) {
        const safe = error instanceof AiError ? error : new AiError("invalid_output")
        context.telemetry.record({ stage: "tool", status: "error", tool: call.name, agent: "product",
          promptVersion: PRODUCT_PROMPT_VERSION, configurationId: context.configurationId,
          durationMs: Date.now() - startedAt, code: safe.code })
        throw safe
      }
    }
  }
  return { facts: [...facts.values()], quotes: [...quotes.values()] }

  function checkArguments(call: ToolCall): void {
    parseAgentJson(JSON.stringify(call.arguments) ?? null)
    if (call.name === "catalog_search") {
      const args = ProductQuerySchema.safeParse(call.arguments)
      if (!args.success || !isDeepStrictEqual(args.data, query)) { throw new AiError("invalid_input") }
    } else if (call.name === "catalog_get") {
      const args = CatalogGetSchema.safeParse(call.arguments)
      if (!args.success || query.terms.length || Object.keys(query.attributes).length || query.alternatives?.length || query.maxBudget ||
        args.data.productIds.some((id) => !query.productIds.includes(id))) { throw new AiError("invalid_input") }
    } else {
      const args = CommerceQuoteSchema.safeParse(call.arguments)
      if (!args.success || args.data.quantity !== plan.quantity) { throw new AiError("invalid_input") }
    }
  }
}
