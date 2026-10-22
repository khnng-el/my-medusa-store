import { userInfo } from "node:os"
import { initModules, TestDatabaseUtils } from "@medusajs/test-utils"
import { AI_CONVERSATION_MODULE } from "../src/modules/ai-conversation"
import AiConversationModuleService from "../src/modules/ai-conversation/service"

async function reload(): Promise<void> {
  const dbName = process.env.DB_TEMP_NAME
  if (!dbName || !/^medusa_ai_test_p03_\d{14}_[a-f0-9]{8}$/.test(dbName) ||
    process.env.DB_HOST !== "localhost" || process.env.DB_PORT !== "5432" ||
    process.env.DB_USERNAME !== userInfo().username) {
    throw new Error("Reload probe only supports a guarded test database")
  }
  let input = ""
  for await (const chunk of process.stdin) { input += chunk.toString() }
  const { id, capability } = JSON.parse(input)
  process.stdout.write("AI_RELOAD_STAGE input-read\n")
  const databaseConfig = { clientUrl: TestDatabaseUtils.getDatabaseURL(dbName), schema: "public" }
  const app = await initModules({ databaseConfig, modulesConfig: {
    [AI_CONVERSATION_MODULE]: { resolve: "./src/modules/ai-conversation", options: { database: databaseConfig } },
  } })
  process.stdout.write("AI_RELOAD_STAGE module-initialized\n")
  try {
    const service: AiConversationModuleService = app.medusaApp.modules[AI_CONVERSATION_MODULE]
    const view = await service.loadSession(id, { capability })
    process.stdout.write(`AI_RELOAD_RESULT ${JSON.stringify(view)}\n`)
  } finally {
    await app.shutdown()
    process.stdout.write("AI_RELOAD_STAGE shutdown-complete\n")
  }
}

// test-utils leaves process-level handles alive; this probe owns its process and exits after app shutdown.
reload().then(() => process.exit(0)).catch(() => {
  process.stderr.write("Session reload probe failed\n")
  process.exit(1)
})
