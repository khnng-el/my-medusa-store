import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { AssistantAnswer } from "../lib/ai/contracts"
import { MedusaCatalog } from "../lib/ai/adapters/medusa-catalog"
import { MedusaCommerce } from "../lib/ai/adapters/medusa-commerce"
import { projectPresentation } from "../lib/ai/presentation"
import { loadPolicySnapshot } from "../lib/ai/python-bridge/policy-snapshot"
import { readAiSessionWorkflow } from "./ai-session"
import { SessionError } from "../modules/ai-conversation/contracts"

type Input = Pick<AssistantAnswer, "productIds" | "citations"> & {
  sessionId: string
  capability: string
  customerId?: string
  allowedSalesChannelIds: string[]
}
const aiReadPresentation = createStep("ai-read-presentation", async (input: Input, { container }) => {
  const {
    result: { session },
  } = await readAiSessionWorkflow(container).run({ input })
  const conditions = session.state.conditions
  const selected = input.productIds.filter((id) => !conditions?.productIds.length || conditions.productIds.includes(id))
  const facts = selected.length
    ? await new MedusaCatalog(container).search(
        {
          ...(conditions ?? { terms: [], attributes: {}, maxBudget: null, productIds: [], limit: 10 }),
          productIds: selected,
          limit: 10,
        },
        session.sales,
      )
    : []
  const quotes = await new MedusaCommerce(container).quote(
    facts.flatMap((f) => f.variantIds).slice(0, 20),
    session.sales,
    conditions?.quantity ?? 1,
  )
  const passages = input.citations.length
    ? (await loadPolicySnapshot(process.env.AI_POLICY_DOCUMENTS ?? "", session.sales.salesChannelId)).passages
    : []
  // Reauthorize after reads; revoked channel/session cannot produce a successful projection.
  const {
    result: { session: current },
  } = await readAiSessionWorkflow(container).run({ input })
  if (current.revision !== session.revision) throw new SessionError("SESSION_REVISION_CONFLICT")
  return new StepResponse(projectPresentation(input, facts, quotes, passages))
})
export const aiPresentationWorkflow = createWorkflow(
  { name: "ai-presentation-workflow", store: false },
  (input: Input) => new WorkflowResponse(aiReadPresentation(input)),
)
