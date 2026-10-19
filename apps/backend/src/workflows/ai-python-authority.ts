import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { AiError } from "../lib/ai/errors"
import { bindingDigest, checkpointFromEnv, resolveBinding, verifyExecution } from "../lib/ai/python-bridge/checkpoint"
import type { ExecutionEnvelope } from "../lib/ai/python-bridge/checkpoint"
import { sameWireValue } from "../lib/ai/python-bridge/contracts"
import { assertPolicyFresh } from "../lib/ai/python-bridge/policy-snapshot"
import { AI_CONVERSATION_MODULE } from "../modules/ai-conversation"
import AiConversationModuleService from "../modules/ai-conversation/service"
import { readAiSessionWorkflow } from "./ai-session"

const verifyPythonExecutionStep = createStep("verify-python-execution", async (value: ExecutionEnvelope, { container }) => {
  const configured = checkpointFromEnv()
  if (!configured) { throw new AiError("configuration") }
  const input = verifyExecution(value, configured.key)
  const service = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const leases = service.pythonToolLeases
  const lease = leases.get(input.leaseId)
  try {
    if (!sameWireValue(lease.execution, input) || lease.traceId !== input.traceId) { throw new AiError("auth") }
    const { result: { session } } = await readAiSessionWorkflow(container).run({ input: {
      sessionId: lease.sessionId, capability: lease.credentials.capability, customerId: lease.credentials.customerId,
      allowedSalesChannelIds: lease.credentials.allowedSalesChannelIds ?? [],
    } })
    if (!sameWireValue(input.proof.binding, resolveBinding(session, configured.runtimeVersion, configured.key)) ||
      session.revision !== lease.revision || !sameWireValue(session.sales, lease.sales) ||
      input.policyGeneration !== lease.policy?.generation || input.proof.issuedAt !== lease.authority.issuedAt ||
      input.proof.expiresAt !== lease.authority.expiresAt) { throw new AiError("auth") }
    if (!lease.policy) { throw new AiError("auth") }
    await service.assertSessionMemory(lease.sessionId, lease.credentials, lease.memory)
    if (lease.reservation) { await service.assertPythonTurn({ sessionId: lease.sessionId,
      credentials: lease.credentials, reservation: lease.reservation }) }
    await assertPolicyFresh(lease.policy, process.env.AI_POLICY_DOCUMENTS ?? "")
    leases.get(input.leaseId)
    return new StepResponse({ version: "checkpoint-authority-confirmed-v1", leaseId: input.leaseId, traceId: input.traceId,
      bindingDigest: bindingDigest(input.proof.binding), sessionRevision: session.revision })
  } catch {
    leases.revoke(input.leaseId)
    throw new AiError("auth")
  }
})
export const pythonExecutionAuthorityWorkflow = createWorkflow({ name: "ai-python-execution-authority", store: false },
  (input: ExecutionEnvelope) => new WorkflowResponse(verifyPythonExecutionStep(input)))
