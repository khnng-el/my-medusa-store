import { MedusaContainer } from "@medusajs/framework/types"
import { AI_CONVERSATION_MODULE } from "../modules/ai-conversation"
import AiConversationModuleService from "../modules/ai-conversation/service"

export default async function aiPreferenceCleanup(container: MedusaContainer): Promise<void> {
  await container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE).cleanupExpiredPreferences(100)
}
export const config = { name: "ai-preference-cleanup", schedule: "*/5 * * * *" }
