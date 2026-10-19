import { z } from "@medusajs/framework/zod"
import type { ProductTaskResult } from "../agent-contracts"
import { callAgent, parseAgentJson } from "../agent-model"
import type { AssistantAnswer, PolicyPassage, ProductQuery, RunContext } from "../contracts"
import { AiError } from "../errors"
import { ADVISOR_PROMPT, ADVISOR_PROMPT_VERSION } from "../prompts/advisor"
import { validateChatResult } from "../validation"
import { AdvisorEvidenceSchema, prepareAdvisorEvidence, renderAdvisorEvidence } from "../advisor-grounding"

export async function advise(
  message: string, evidence: ProductTaskResult, conditions: ProductQuery, context: RunContext,
  passages: PolicyPassage[] = [], policyRequested = false
): Promise<AssistantAnswer> {
  if (!z.string().trim().min(1).max(2000).safeParse(message).success || typeof policyRequested !== "boolean") {
    throw new AiError("invalid_input")
  }
  const prepared = prepareAdvisorEvidence(evidence, conditions, context.sales, passages)
  const response = await callAgent("advisor", ADVISOR_PROMPT_VERSION, [
    { role: "system", content: ADVISOR_PROMPT },
    { role: "system", content: JSON.stringify({ trustedConditions: prepared.conditions,
      trustedSalesContext: prepared.sales, outputSchema: z.toJSONSchema(AdvisorEvidenceSchema) }) },
    { role: "user", content: JSON.stringify({ message, evidence: prepared.evidence, policyPassages: prepared.passages, policyRequested }) },
  ], [], context)
  if (response.toolCalls.length) { throw new AiError("invalid_tool") }
  if (response.finishReason !== "stop") { throw new AiError("invalid_output") }
  const startedAt = Date.now()
  try {
    const rendered = renderAdvisorEvidence(parseAgentJson(response.content), prepared, policyRequested)
    const answer = validateChatResult(rendered.answer, prepared.evidence.facts, prepared.passages, prepared.evidence.quotes, prepared.conditions)
    context.telemetry.record({ stage: "validation", status: "ok", durationMs: Date.now() - startedAt, agent: "advisor",
      promptVersion: ADVISOR_PROMPT_VERSION, configurationId: context.configurationId, adviceStatus: rendered.status,
      selectionCount: rendered.selectionCount, ...(policyRequested ? { supportStatus: rendered.supportStatus, claimCount: rendered.claimCount } : {}) })
    return answer
  } catch (error) {
    const safe = error instanceof AiError ? error : new AiError("invalid_output")
    context.telemetry.record({ stage: "validation", status: "error", durationMs: Date.now() - startedAt, agent: "advisor",
      promptVersion: ADVISOR_PROMPT_VERSION, configurationId: context.configurationId, code: safe.code })
    throw safe
  }
}
