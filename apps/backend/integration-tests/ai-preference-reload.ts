import { userInfo } from "node:os"
import { initModules, TestDatabaseUtils } from "@medusajs/test-utils"
import { AI_CONVERSATION_MODULE } from "../src/modules/ai-conversation"
import AiConversationModuleService from "../src/modules/ai-conversation/service"
import { PreferenceIdentity } from "../src/modules/ai-conversation/preference-service"
import { sha256 } from "../src/lib/ai/python-bridge/checkpoint"

async function reload(): Promise<void> {
  const dbName = process.env.DB_TEMP_NAME
  if (!/^medusa_ai_test_p04_\d{14}_[a-f0-9]{8}$/.test(dbName ?? "") || process.env.AI_TEST_NO_DOTENV !== "1" ||
    process.env.DB_HOST !== "localhost" || process.env.DB_PORT !== "5432" || process.env.DB_USERNAME !== userInfo().username) {
    throw new Error("AI_TEST_RELOAD_CONTEXT_INVALID")
  }
  let raw = ""
  for await (const chunk of process.stdin) { raw += chunk.toString() }
  const identity: PreferenceIdentity = JSON.parse(raw)
  const databaseConfig = { clientUrl: TestDatabaseUtils.getDatabaseURL(dbName!), schema: "public" }
  const app = await initModules({ databaseConfig, modulesConfig: {
    [AI_CONVERSATION_MODULE]: { resolve: "./src/modules/ai-conversation", options: { database: databaseConfig } },
  } })
  try {
    const service: AiConversationModuleService = app.medusaApp.modules[AI_CONVERSATION_MODULE]
    const snapshot = await service.readPreference(identity)
    process.stdout.write(`AI_PREFERENCE_RELOAD ${JSON.stringify({ digest: sha256(snapshot), revision: snapshot.revision, enabled: snapshot.enabled })}\n`)
  } finally { await app.shutdown() }
}
reload().then(() => process.exit(0)).catch(() => { process.stderr.write("AI_PREFERENCE_RELOAD_FAILED\n"); process.exit(1) })
