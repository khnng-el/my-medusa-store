import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { MedusaCommerce } from "../lib/ai/adapters/medusa-commerce"
import { AiError } from "../lib/ai/errors"
import { catalogFor } from "../lib/catalog/runtime"
import { ToolRequestSchema, sameWireValue } from "../lib/ai/python-bridge/contracts"
import type { ToolRequest } from "../lib/ai/python-bridge/contracts"
import { assertToolAuthority } from "../lib/ai/python-bridge/lease"
import { attestPolicy, assertPolicyFresh } from "../lib/ai/python-bridge/policy-snapshot"
import { vectorFromEnv } from "../lib/ai/python-bridge/vector-authority"
import { AI_CONVERSATION_MODULE } from "../modules/ai-conversation"
import AiConversationModuleService from "../modules/ai-conversation/service"
import { readAiSessionWorkflow } from "./ai-session"

const readPythonToolStep = createStep("read-python-tool", async (value: ToolRequest, { container }) => {
  const parsed = ToolRequestSchema.safeParse(value)
  if (!parsed.success) { throw new AiError("invalid_input") }
  const input = parsed.data
  const service = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const toolLeases = service.pythonToolLeases
  const lease = toolLeases.consume(input.leaseId, input.traceId, input.sequence)
  try {
    const { result: { session } } = await readAiSessionWorkflow(container).run({ input: {
      sessionId: lease.sessionId, capability: lease.credentials.capability,
      customerId: lease.credentials.customerId, allowedSalesChannelIds: lease.credentials.allowedSalesChannelIds ?? [],
    } })
    if (session.revision !== lease.revision || !sameWireValue(session.sales, lease.sales)) { throw new AiError("auth") }
    await service.assertSessionMemory(lease.sessionId, lease.credentials, lease.memory)
    if (lease.reservation) { await service.assertPythonTurn({ sessionId: lease.sessionId,
      credentials: lease.credentials, reservation: lease.reservation }) }
    assertToolAuthority(lease, input)
    let items
    if (input.tool === "knowledge_attest") {
      if (!lease.policy) { throw new AiError("configuration") }
      await assertPolicyFresh(lease.policy, process.env.AI_POLICY_DOCUMENTS ?? "")
      if (lease.vectorAuthority) {
        const configured = vectorFromEnv()
        if (!configured || configured.mode !== lease.vectorAuthority.mode) { throw new AiError("configuration") }
        await configured.vector.assertFresh(lease.policy, lease.vectorAuthority)
      }
      items = attestPolicy(lease, input.arguments)
    } else if (input.tool === "commerce_quote") {
      items = await new MedusaCommerce(container).quote(input.arguments.variantIds, lease.sales, input.arguments.quantity)
      lease.quotes = [...new Map([...lease.quotes, ...items].map((q) => [q.variantId, q])).values()]
    } else {
      // Plain Medusa catalog unless the real-catalog RAG is switched on (AI_CATALOG_RAG=on); Medusa still decides every fact.
      const catalog = await catalogFor(container)
      items = input.tool === "catalog_search" ? await catalog.search(input.arguments, lease.sales) :
        await catalog.search({ ...input.arguments.trustedQuery, productIds: input.arguments.productIds, limit: 20 }, lease.sales)
      lease.facts = [...new Map([...lease.facts, ...items].map((f) => [f.productId, f])).values()]
    }
    toolLeases.get(input.leaseId)
    return new StepResponse({ version: "ai-tool-v1", traceId: input.traceId, sequence: input.sequence, items })
  } catch (error) {
    toolLeases.revoke(input.leaseId)
    if (error instanceof AiError) { throw error }
    throw new AiError("auth")
  }
})
export const pythonAiToolsWorkflow = createWorkflow({ name: "ai-python-tools-workflow", store: false },
  (input: ToolRequest) => new WorkflowResponse(readPythonToolStep(input)))
