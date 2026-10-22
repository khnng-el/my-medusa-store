import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { ICustomerModuleService, IRegionModuleService, ISalesChannelModuleService, MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { SalesContext } from "../lib/ai/contracts"
import { AI_CONVERSATION_MODULE } from "../modules/ai-conversation"
import AiConversationModuleService from "../modules/ai-conversation/service"
import { Credentials, SessionError } from "../modules/ai-conversation/contracts"
import { runtimeConfiguration } from "../lib/ai/runtime-configuration"

type TrustedScope = { allowedSalesChannelIds: string[]; customerId?: string }
type CreateSessionInput = TrustedScope & { sales: SalesContext }
type ReadSessionInput = TrustedScope & { sessionId: string; capability: string }

async function verifyCustomer(customerId: string | undefined, container: MedusaContainer): Promise<void> {
  if (!customerId) { return }
  const customers = container.resolve<ICustomerModuleService>(Modules.CUSTOMER)
  const rows = await customers.listCustomers({ id: customerId })
  if (!rows.length) { throw new SessionError("SESSION_UNAUTHORIZED") }
}

const aiCreateSessionStep = createStep("ai-create-session", async (input: CreateSessionInput, { container }) => {
  await verifyCustomer(input.customerId, container)
  if (!input.allowedSalesChannelIds.includes(input.sales.salesChannelId)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "SESSION_CONTEXT_INVALID")
  }
  const regions = container.resolve<IRegionModuleService>(Modules.REGION)
  const channels = container.resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
  const [region] = await regions.listRegions({ id: input.sales.regionId })
  const [channel] = await channels.listSalesChannels({ id: input.sales.salesChannelId, is_disabled: false })
  if (!region || !channel || region.currency_code.toUpperCase() !== input.sales.currency) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "SESSION_CONTEXT_INVALID")
  }
  const service = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const created = await service.openSession({ sales: input.sales, customerId: input.customerId,
    ...runtimeConfiguration() })
  return new StepResponse(created, created.session.id)
}, async (id, { container }) => {
  if (id) { await container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE).deleteAiConversations(id) }
})

const aiReadSessionStep = createStep("ai-read-session", async (input: ReadSessionInput, { container }) => {
  await verifyCustomer(input.customerId, container)
  const service = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const credentials: Credentials = { capability: input.capability, customerId: input.customerId,
    allowedSalesChannelIds: input.allowedSalesChannelIds }
  const session = await service.loadSession(input.sessionId, credentials)
  const channels = container.resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
  const [channel] = await channels.listSalesChannels({ id: session.sales.salesChannelId, is_disabled: false })
  if (!channel) { throw new SessionError("SESSION_UNAUTHORIZED") }
  return new StepResponse({ session })
})

// These synchronous workflows carry a capability only in memory, never in persisted execution state.
export const createAiSessionWorkflow = createWorkflow({ name: "ai-create-session-workflow", store: false },
  (input: CreateSessionInput) => new WorkflowResponse(aiCreateSessionStep(input)))

export const readAiSessionWorkflow = createWorkflow({ name: "ai-read-session-workflow", store: false },
  (input: ReadSessionInput) => new WorkflowResponse(aiReadSessionStep(input)))
