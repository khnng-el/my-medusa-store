import { z } from "@medusajs/framework/zod"
import { coordinate } from "./agents/coordinator"
import { runProductTask } from "./agents/product"
import { answerPolicy, retrievePolicy } from "./agents/support"
import { ChatResultSchema, ConversationStateSchema, IdSchema, SalesContextSchema } from "./contracts"
import type { AssistantAnswer, ChatResult, PolicyPassage, RunContext } from "./contracts"
import { AiError } from "./errors"
import { createHandoff, emptyEvidence, traceHandoff } from "./handoff"
import type { CoordinatorPlan } from "./agent-contracts"
import { composeWithoutAdvisor } from "./no-advisor"
import { validateChatResult } from "./validation"

// B2 = B1 without the separate Advisor model call. Coordinator, Product and Support are unchanged, the
// policy-only branch is identical to B1, and the same validator checks every reply.
export async function runMultiAgentNoAdvisor(message: string, context: RunContext): Promise<ChatResult> {
  if (context.configurationId !== "B2") { throw new AiError("configuration") }
  const input = z.string().trim().min(1).max(2000).safeParse(message)
  const state = ConversationStateSchema.safeParse(context.state)
  if (!input.success || !state.success || !SalesContextSchema.safeParse(context.sales).success ||
    !IdSchema.safeParse(context.traceId).success) { throw new AiError("invalid_input") }

  let stage: "coordinator" | "product" | "support" | "compose" = "coordinator"
  function transfer(sender: "coordinator", recipient: "product" | "support", plan: CoordinatorPlan) {
    const handoff = createHandoff(sender, recipient, plan, emptyEvidence(), context, null, null)
    traceHandoff(handoff, context)
    return handoff
  }
  try {
    const plan = await coordinate(input.data, context)
    let answer: AssistantAnswer
    let passages: PolicyPassage[] = []
    let evidence = { facts: [], quotes: [] } as Awaited<ReturnType<typeof runProductTask>>
    let composed: { status: "selected" | "no-match" | "insufficient"; selectionCount: number } | null = null
    if (plan.branch === "clarify") {
      answer = { reply: plan.clarification!, productIds: [], citations: [] }
    } else if (plan.branch === "policy") {
      stage = "support"
      const dispatch = transfer("coordinator", "support", plan)
      const policy = await answerPolicy(dispatch.plan.policyQuery!, context)
      const back = createHandoff("support", "coordinator", plan, { ...emptyEvidence(), passages: policy.passages }, context, null, dispatch.taskId)
      traceHandoff(back, context)
      answer = policy.answer
      passages = back.evidence.passages
    } else {
      stage = "product"
      const dispatch = transfer("coordinator", "product", plan)
      evidence = await runProductTask(dispatch.plan, context)
      if (plan.branch === "combined") {
        stage = "support"
        const supportDispatch = transfer("coordinator", "support", plan)
        passages = await retrievePolicy(supportDispatch.plan.policyQuery!, context)
      }
      stage = "compose"
      const rendered = composeWithoutAdvisor(evidence, dispatch.plan.conditions!, context.sales, passages, plan.branch === "combined")
      answer = rendered.answer
      composed = { status: rendered.status, selectionCount: rendered.selectionCount }
    }
    if (!context.budget.remainingMs()) { throw new AiError("timeout") }
    const validationStart = Date.now()
    const validated = validateChatResult(answer, evidence.facts, passages, evidence.quotes, plan.conditions)
    const result = ChatResultSchema.parse({
      ...validated, traceId: context.traceId, usage: context.budget.summary(),
      nextState: { conditions: plan.conditions, history: [...state.data.history,
        { role: "user", content: input.data }, { role: "assistant", content: validated.reply },
      ].slice(-12) },
    })
    context.telemetry.record({ stage: "validation", status: "ok", durationMs: Date.now() - validationStart,
      configurationId: "B2", branch: plan.branch,
      ...(composed ? { adviceStatus: composed.status, selectionCount: composed.selectionCount } : {}) })
    return result
  } catch (error) {
    const safe = error instanceof AiError ? error : new AiError("invalid_output")
    context.telemetry.record({ stage: "validation", status: "error", durationMs: 0,
      configurationId: "B2", ...(stage === "compose" ? {} : { agent: stage }), code: safe.code })
    throw safe
  }
}
