import { z } from "@medusajs/framework/zod"
import { callAgent, parseAgentJson } from "../agent-model"
import { IdSchema } from "../contracts"
import type { AssistantAnswer, PolicyPassage, RunContext } from "../contracts"
import { AiError } from "../errors"
import { SUPPORT_PROMPT, SUPPORT_PROMPT_VERSION } from "../prompts/support"
import { withinDeadline } from "../provider"
import { KnowledgeRetrieveSchema, knowledgeDefinition, retrieveKnowledge } from "../tools/knowledge"
import { validateChatResult } from "../validation"
import { assertPolicyScope, renderSupportEvidence, SupportEvidenceSchema } from "../policy-grounding"

const policyQuerySchema = KnowledgeRetrieveSchema.shape.query
const NO_POLICY_SOURCE = "Chưa có nguồn chính sách demo phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau."

async function executeRetrieval(input: unknown, context: RunContext): Promise<PolicyPassage[]> {
  assertPolicyScope(context)
  const args = KnowledgeRetrieveSchema.safeParse(input)
  if (!args.success) { throw new AiError("invalid_input") }
  const startedAt = Date.now()
  try {
    context.budget.takeTool()
    const passages = await withinDeadline(() => retrieveKnowledge(args.data, context.knowledge), context.budget)
    if (context.knowledge.scope === undefined && passages.some((passage) => !passage.demo)) { throw new AiError("configuration") }
    context.telemetry.record({ stage: "tool", status: "ok", durationMs: Date.now() - startedAt,
      tool: "knowledge_retrieve", agent: "support", promptVersion: SUPPORT_PROMPT_VERSION,
      configurationId: context.configurationId })
    return passages
  } catch (error) {
    const safe = error instanceof AiError ? error : new AiError("invalid_output")
    context.telemetry.record({ stage: "tool", status: "error", durationMs: Date.now() - startedAt,
      tool: "knowledge_retrieve", agent: "support", promptVersion: SUPPORT_PROMPT_VERSION,
      configurationId: context.configurationId, code: safe.code })
    throw safe
  }
}

export async function retrievePolicy(query: string, context: RunContext): Promise<PolicyPassage[]> {
  return executeRetrieval({ query, limit: 3 }, context)
}

export async function answerPolicy(
  query: string, context: RunContext
): Promise<{ answer: AssistantAnswer; passages: PolicyPassage[] }> {
  assertPolicyScope(context)
  const input = policyQuerySchema.safeParse(query)
  if (!input.success) { throw new AiError("invalid_input") }
  const messages = [
    { role: "system" as const, content: SUPPORT_PROMPT },
    { role: "system" as const, content: JSON.stringify({ outputSchema: z.toJSONSchema(SupportEvidenceSchema) }) },
    { role: "user" as const, content: input.data },
  ]
  const decision = await callAgent("support", SUPPORT_PROMPT_VERSION, messages, [knowledgeDefinition], context)
  if (decision.toolCalls.some((call) => call.name !== "knowledge_retrieve")) { throw new AiError("invalid_tool") }
  if (decision.finishReason !== "tool_calls" || decision.toolCalls.length !== 1 ||
    !IdSchema.safeParse(decision.toolCalls[0].id).success) { throw new AiError("invalid_response") }
  const call = decision.toolCalls[0]
  parseAgentJson(JSON.stringify(call.arguments) ?? null)
  const passages = await executeRetrieval(call.arguments, context)
  if (!passages.length) {
    context.telemetry.record({ stage: "validation", status: "ok", durationMs: 0, agent: "support",
      promptVersion: SUPPORT_PROMPT_VERSION, configurationId: context.configurationId, supportStatus: "no-source", claimCount: 0 })
    return { passages, answer: { reply: NO_POLICY_SOURCE, productIds: [], citations: [] } }
  }
  const final = await callAgent("support", SUPPORT_PROMPT_VERSION, [
    ...messages,
    { role: "assistant", content: decision.content, toolCalls: decision.toolCalls },
    { role: "tool", toolCallId: call.id, content: JSON.stringify(passages) },
  ], [], context)
  if (final.toolCalls.length) { throw new AiError("invalid_tool") }
  if (final.finishReason !== "stop") { throw new AiError("invalid_output") }
  const startedAt = Date.now()
  try {
    const grounded = renderSupportEvidence(parseAgentJson(final.content), passages)
    const answer = validateChatResult(grounded.answer, [], passages, [])
    context.telemetry.record({ stage: "validation", status: "ok", durationMs: Date.now() - startedAt, agent: "support",
      promptVersion: SUPPORT_PROMPT_VERSION, configurationId: context.configurationId,
      supportStatus: grounded.status, claimCount: grounded.claimCount })
    return { answer, passages }
  } catch (error) {
    const safe = error instanceof AiError ? error : new AiError("invalid_output")
    context.telemetry.record({ stage: "validation", status: "error", durationMs: Date.now() - startedAt, agent: "support",
      promptVersion: SUPPORT_PROMPT_VERSION, configurationId: context.configurationId, code: safe.code })
    throw safe
  }
}
