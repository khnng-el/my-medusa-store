import { z } from "@medusajs/framework/zod"
import { unwrapJsonFence } from "./agent-model"
import {
  ChatResultSchema, ConversationStateSchema, IdSchema, SalesContextSchema,
} from "./contracts"
import type { ChatResult, ModelMessage, PolicyPassage, ProductFact, RunContext, VariantQuote } from "./contracts"
import { AiError } from "./errors"
import { COMMERCE_SEMANTICS_VERSION } from "./commerce-semantics"
import { callModel, withinDeadline } from "./provider"
import { BASELINE_PROMPT, BASELINE_PROMPT_VERSION } from "./prompts/baseline"
import { catalogDefinitions, getCatalogProducts, searchCatalog } from "./tools/catalog"
import { CommerceQuoteSchema, commerceDefinition, quoteCommerce } from "./tools/commerce"
import { knowledgeDefinition, retrieveKnowledge } from "./tools/knowledge"
import { validateChatResult } from "./validation"

export const B0_TOOL_DEFINITIONS = [...catalogDefinitions, commerceDefinition, knowledgeDefinition]

export async function runBaseline(message: string, context: RunContext): Promise<ChatResult> {
  const input = z.string().trim().min(1).max(2000).safeParse(message)
  const state = ConversationStateSchema.safeParse(context.state)
  if (!input.success || !state.success || !SalesContextSchema.safeParse(context.sales).success ||
    !IdSchema.safeParse(context.traceId).success || context.configurationId !== "B0") {
    throw new AiError("invalid_input")
  }
  const messages: ModelMessage[] = [
    { role: "system", content: BASELINE_PROMPT },
    { role: "system", content: JSON.stringify({
      configurationId: "B0", promptVersion: BASELINE_PROMPT_VERSION,
      trustedSalesContext: context.sales, trustedConditions: state.data.conditions,
      trustedQuantity: state.data.conditions?.quantity ?? 1, semanticVersion: COMMERCE_SEMANTICS_VERSION,
    }) },
    ...state.data.history, { role: "user", content: input.data },
  ]
  const traceMetadata = { configurationId: "B0" as const, promptVersion: BASELINE_PROMPT_VERSION }
  const facts = new Map<string, ProductFact>()
  const quotes = new Map<string, VariantQuote>()
  const passages = new Map<string, PolicyPassage>()
  let conditions = state.data.conditions

  while (true) {
    const modelStart = Date.now()
    let response
    try {
      response = await callModel(context.provider, { messages, tools: B0_TOOL_DEFINITIONS }, context.budget)
      context.telemetry.record({ ...traceMetadata, stage: "model", status: "ok", durationMs: Date.now() - modelStart, model: response.model })
    } catch (error) {
      const safe = error instanceof AiError ? error : new AiError("invalid_response")
      context.telemetry.record({ ...traceMetadata, stage: "model", status: "error", durationMs: Date.now() - modelStart, code: safe.code })
      throw safe
    }
    if (!response.toolCalls.length) {
      const validationStart = Date.now()
      try {
        const raw: unknown = JSON.parse(unwrapJsonFence(response.content ?? ""))
        const answer = validateChatResult(raw, [...facts.values()], [...passages.values()], [...quotes.values()], conditions)
        const result = ChatResultSchema.parse({
          ...answer, traceId: context.traceId, usage: context.budget.summary(),
          nextState: { conditions, history: [...state.data.history,
            { role: "user", content: input.data }, { role: "assistant", content: answer.reply },
          ].slice(-12) },
        })
        context.telemetry.record({ ...traceMetadata, stage: "validation", status: "ok", durationMs: Date.now() - validationStart })
        return result
      } catch {
        context.telemetry.record({ ...traceMetadata, stage: "validation", status: "error", durationMs: Date.now() - validationStart, code: "invalid_output" })
        throw new AiError("invalid_output")
      }
    }
    messages.push({ role: "assistant", content: response.content, toolCalls: response.toolCalls })
    for (const call of response.toolCalls) {
      if (!B0_TOOL_DEFINITIONS.some((tool) => tool.name === call.name)) {
        throw new AiError("invalid_tool")
      }
      context.budget.takeTool()
      const toolStart = Date.now()
      try {
        const output = await withinDeadline(async () => {
          if (call.name === "catalog_search") {
            const args = call.arguments
            const previousQuantity = conditions?.quantity
            const input = args && typeof args === "object" && !Array.isArray(args) && previousQuantity !== undefined
              ? { quantity: previousQuantity, ...args } : args
            const result = await searchCatalog(input, context.catalog, context.sales)
            conditions = result.query
            facts.clear()
            quotes.clear()
            for (const fact of result.facts) { facts.set(fact.productId, fact) }
            return result.facts
          }
          if (call.name === "catalog_get") {
            const result = await getCatalogProducts(call.arguments, context.catalog, context.sales)
            for (const fact of result) { facts.set(fact.productId, fact) }
            return result
          }
          if (call.name === "commerce_quote") {
            const args = CommerceQuoteSchema.safeParse(call.arguments)
            if (!args.success || (conditions?.quantity !== undefined && args.data.quantity !== conditions.quantity)) {
              throw new AiError("invalid_input")
            }
            const result = await quoteCommerce(call.arguments, context.commerce, context.sales, [...facts.values()])
            if (conditions && conditions.quantity === undefined && args.data.quantity !== 1) {
              conditions = { ...conditions, quantity: args.data.quantity }
            }
            for (const quote of result) { quotes.set(`${quote.variantId}-${quote.quantity}`, quote) }
            return result
          }
          const result = await retrieveKnowledge(call.arguments, context.knowledge)
          for (const passage of result) { passages.set(passage.passageId, passage) }
          return result
        }, context.budget)
        messages.push({ role: "tool", toolCallId: call.id, content: JSON.stringify(output) })
        context.telemetry.record({ ...traceMetadata, stage: "tool", status: "ok", durationMs: Date.now() - toolStart, tool: call.name })
      } catch (error) {
        const safe = error instanceof AiError ? error : new AiError("invalid_input")
        context.telemetry.record({ ...traceMetadata, stage: "tool", status: "error", durationMs: Date.now() - toolStart, tool: call.name, code: safe.code })
        throw safe
      }
    }
  }
}
