const { createRequire } = require("node:module")

if (process.env.NODE_ENV !== "test" || process.env.AI_TEST_NO_DOTENV !== "1" ||
  !/^medusa_ai_test_p04_\d{14}_[a-f0-9]{8}$/.test(process.env.DB_TEMP_NAME ?? "")) {
  throw new Error("AI_TEST_DOTENV_CONTEXT_INVALID")
}
const fromFramework = createRequire(require.resolve("@medusajs/framework/utils"))
const fromUtils = createRequire(fromFramework.resolve("@medusajs/utils"))
const dotenv = fromUtils("dotenv")
dotenv.config = () => ({ parsed: {} })
dotenv.configDotenv = () => ({ parsed: {} })
