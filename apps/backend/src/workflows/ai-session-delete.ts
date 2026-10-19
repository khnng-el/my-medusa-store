import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { checkpointFromEnv, issueDeletion } from "../lib/ai/python-bridge/checkpoint"
import { deletePythonCheckpoints } from "../lib/ai/python-bridge/client"
import { AI_CONVERSATION_MODULE } from "../modules/ai-conversation"
import AiConversationModuleService from "../modules/ai-conversation/service"
import { readAiSessionWorkflow } from "./ai-session"

type DeleteInput = { sessionId: string; capability: string; customerId?: string; allowedSalesChannelIds: string[] }
const deleteAiSessionStep = createStep("delete-ai-session", async (input: DeleteInput, { container }) => {
  const { result: { session } } = await readAiSessionWorkflow(container).run({ input })
  const configured = checkpointFromEnv()
  const deletion = configured ? issueDeletion(session, configured.runtimeVersion, configured.key) : null
  const service = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  await service.deleteAuthorizedSession({ sessionId: session.id, credentials: { capability: input.capability,
    customerId: input.customerId, allowedSalesChannelIds: input.allowedSalesChannelIds } })
  service.pythonToolLeases.revokeSession(session.id)
  let checkpointCleanup: "disabled" | "deleted" | "pending" = "disabled"
  if (deletion) {
    try {
      await deletePythonCheckpoints(deletion, process.env.AI_PYTHON_URL ?? "", process.env.AI_SERVICE_TOKEN ?? "")
      checkpointCleanup = "deleted"
    } catch { checkpointCleanup = "pending" }
  }
  return new StepResponse({ deleted: true, checkpointCleanup })
})
export const deleteAiSessionWorkflow = createWorkflow({ name: "ai-delete-session-workflow", store: false },
  (input: DeleteInput) => new WorkflowResponse(deleteAiSessionStep(input)))
