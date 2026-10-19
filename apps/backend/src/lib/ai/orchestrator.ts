import { z } from "@medusajs/framework/zod"
import { advise } from "./agents/advisor"
import { coordinate } from "./agents/coordinator"
import { runProductTask } from "./agents/product"
import { answerPolicy, retrievePolicy } from "./agents/support"
import { ChatResultSchema, ConversationStateSchema, IdSchema, SalesContextSchema } from "./contracts"
import type { AssistantAnswer, ChatResult, PolicyPassage, RunContext } from "./contracts"
import { AiError } from "./errors"
import { createHandoff, emptyEvidence, traceHandoff } from "./handoff"
import type { AgentRole, HandoffEvidence } from "./handoff"
import type { CoordinatorPlan } from "./agent-contracts"
import { validateChatResult } from "./validation"

export async function runMultiAgent(message: string, context: RunContext): Promise<ChatResult> {
  if (context.configurationId !== "B1") { throw new AiError("configuration") }
  const input = z.string().trim().min(1).max(2000).safeParse(message)
  const state = ConversationStateSchema.safeParse(context.state)
  if (!input.success || !state.success || !SalesContextSchema.safeParse(context.sales).success ||
    !IdSchema.safeParse(context.traceId).success) { throw new AiError("invalid_input") }

  let stage: "coordinator" | "product" | "advisor" | "support" = "coordinator"
  function transfer(sender: AgentRole, recipient: AgentRole, plan: CoordinatorPlan, evidence = emptyEvidence(), parentTaskId: string | null = null) {
    const handoff = createHandoff(sender, recipient, plan, evidence, context, null, parentTaskId)
    traceHandoff(handoff, context)
    return handoff
  }
  async function branchEvidence(
    sender: "product" | "support", recipient: AgentRole, plan: CoordinatorPlan,
    parentTaskId: string, work: () => Promise<HandoffEvidence>
  ) {
    try { return transfer(sender, recipient, plan, await work(), parentTaskId) }
    catch (error) {
      const safe = error instanceof AiError ? error : new AiError("invalid_output")
      const failed = createHandoff(sender, recipient, plan, emptyEvidence(), context, safe.code, parentTaskId)
      traceHandoff(failed, context)
      throw safe
    }
  }
  try {
    const plan = await coordinate(input.data, context)
    let answer: AssistantAnswer
    let passages: PolicyPassage[] = []
    let evidence = { facts: [], quotes: [] } as Awaited<ReturnType<typeof runProductTask>>
    if (plan.branch === "clarify") {
      answer = { reply: plan.clarification!, productIds: [], citations: [] }
    } else if (plan.branch === "policy") {
      stage = "support"
      const dispatch = transfer("coordinator", "support", plan)
      let policyAnswer: AssistantAnswer | undefined
      const result = await branchEvidence("support", "coordinator", plan, dispatch.taskId, async () => {
        const policy = await answerPolicy(dispatch.plan.policyQuery!, context)
        policyAnswer = policy.answer
        return { ...emptyEvidence(), passages: policy.passages }
      })
      answer = policyAnswer!
      passages = result.evidence.passages
    } else {
      stage = "product"
      const dispatch = transfer("coordinator", "product", plan)
      const product = await branchEvidence("product", "advisor", plan, dispatch.taskId, async () => ({
        ...await runProductTask(dispatch.plan, context), passages: [],
      }))
      evidence = { facts: product.evidence.facts, quotes: product.evidence.quotes }
      if (plan.branch === "combined") {
        stage = "support"
        const supportDispatch = transfer("coordinator", "support", plan)
        const support = await branchEvidence("support", "advisor", plan, supportDispatch.taskId, async () => ({
          ...emptyEvidence(), passages: await retrievePolicy(supportDispatch.plan.policyQuery!, context),
        }))
        passages = support.evidence.passages
      }
      stage = "advisor"
      answer = await advise(input.data, evidence, product.plan.conditions!, context, passages, plan.branch === "combined")
    }
    if (!context.budget.remainingMs()) { throw new AiError("timeout") }
    const validationStart = Date.now()
    // Specialists already validated structured policy coverage, including honest abstention.
    const validated = validateChatResult(answer, evidence.facts, passages, evidence.quotes, plan.conditions)
    const result = ChatResultSchema.parse({
      ...validated, traceId: context.traceId, usage: context.budget.summary(),
      nextState: { conditions: plan.conditions, history: [...state.data.history,
        { role: "user", content: input.data }, { role: "assistant", content: validated.reply },
      ].slice(-12) },
    })
    context.telemetry.record({ stage: "validation", status: "ok", durationMs: Date.now() - validationStart,
      configurationId: "B1", branch: plan.branch })
    return result
  } catch (error) {
    const safe = error instanceof AiError ? error : new AiError("invalid_output")
    context.telemetry.record({ stage: "validation", status: "error", durationMs: 0,
      configurationId: "B1", agent: stage, code: safe.code })
    throw safe
  }
}
