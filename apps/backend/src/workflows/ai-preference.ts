import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { ICustomerModuleService, ISalesChannelModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { MemoryError } from "../lib/ai/memory/contracts"
import { PreferenceIdentity } from "../modules/ai-conversation/preference-service"
import { AI_CONVERSATION_MODULE } from "../modules/ai-conversation"
import AiConversationModuleService from "../modules/ai-conversation/service"

type Input = PreferenceIdentity & { operation: "read" | "change" | "delete"; change?: unknown }
const preferenceStep = createStep("preference", async (input: Input, { container }) => {
  if (!input.customerId || !input.allowedSalesChannelIds.includes(input.salesChannelId)) { throw new MemoryError("MEMORY_UNAUTHORIZED") }
  const customers = container.resolve<ICustomerModuleService>(Modules.CUSTOMER)
  const channels = container.resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
  if (!(await customers.listCustomers({ id: input.customerId })).length ||
    !(await channels.listSalesChannels({ id: input.salesChannelId, is_disabled: false })).length) { throw new MemoryError("MEMORY_UNAUTHORIZED") }
  const identity = { customerId: input.customerId, salesChannelId: input.salesChannelId, allowedSalesChannelIds: input.allowedSalesChannelIds }
  const service = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const snapshot = input.operation === "read" ? await service.readPreference(identity) :
    await service.updatePreference(identity, input.change, input.operation === "delete")
  return new StepResponse({ memory: { version: "shopping-memory-v1" as const, snapshot } })
})
export const shoppingPreferenceWorkflow = createWorkflow({ name: "ai-shopping-preference-workflow", store: false },
  (input: Input) => new WorkflowResponse(preferenceStep(input)))
