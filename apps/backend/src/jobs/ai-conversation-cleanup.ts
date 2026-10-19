import { MedusaContainer } from "@medusajs/framework/types"
import { AI_CONVERSATION_MODULE } from "../modules/ai-conversation"
import AiConversationModuleService from "../modules/ai-conversation/service"

export default async function aiConversationCleanup(container: MedusaContainer): Promise<void> {
  const service = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  await service.cleanupExpiredSessions(100)
}

export const config = { name: "ai-conversation-cleanup", schedule: "0 * * * *" }
