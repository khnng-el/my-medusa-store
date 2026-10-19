import { Module } from "@medusajs/framework/utils"
import AiConversationModuleService from "./service"

export const AI_CONVERSATION_MODULE = "ai_conversation"

export default Module(AI_CONVERSATION_MODULE, { service: AiConversationModuleService })
