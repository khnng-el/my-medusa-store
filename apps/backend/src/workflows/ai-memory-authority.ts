import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { AiError } from "../lib/ai/errors"
import { MemoryAuthorityRequest, MemoryAuthoritySchema, memoryFromEnv } from "../lib/ai/memory/contracts"
import { sha256 } from "../lib/ai/python-bridge/checkpoint"
import { sameWireValue } from "../lib/ai/python-bridge/contracts"
import { AI_CONVERSATION_MODULE } from "../modules/ai-conversation"
import AiConversationModuleService from "../modules/ai-conversation/service"
import { readAiSessionWorkflow } from "./ai-session"

const memoryAuthorityStep = createStep("memory-authority", async (value: MemoryAuthorityRequest, { container }) => {
  const parsed = MemoryAuthoritySchema.safeParse(value)
  if (!parsed.success) { throw new AiError("invalid_input") }
  if (!memoryFromEnv()) { throw new AiError("configuration") }
  const input = parsed.data
  const service = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const lease = service.pythonToolLeases.get(input.leaseId)
  try {
    if (!lease.memory || lease.traceId !== input.traceId || sha256(lease.memory) !== input.memoryDigest) { throw new AiError("auth") }
    const { result: { session } } = await readAiSessionWorkflow(container).run({ input: {
      sessionId: lease.sessionId, ...lease.credentials, allowedSalesChannelIds: lease.credentials.allowedSalesChannelIds ?? [],
    } })
    if (session.revision !== lease.revision || !sameWireValue(session.sales, lease.sales)) { throw new AiError("auth") }
    await service.assertSessionMemory(lease.sessionId, lease.credentials, lease.memory)
    if (lease.reservation) { await service.assertPythonTurn({ sessionId: lease.sessionId,
      credentials: lease.credentials, reservation: lease.reservation }) }
    service.pythonToolLeases.get(input.leaseId)
    return new StepResponse({ version: "shopping-memory-confirmed-v1", leaseId: input.leaseId, traceId: input.traceId,
      memoryDigest: input.memoryDigest, sessionRevision: session.revision })
  } catch {
    service.pythonToolLeases.revoke(input.leaseId)
    throw new AiError("auth")
  }
})
export const pythonMemoryAuthorityWorkflow = createWorkflow({ name: "ai-python-memory-authority", store: false },
  (input: MemoryAuthorityRequest) => new WorkflowResponse(memoryAuthorityStep(input)))
