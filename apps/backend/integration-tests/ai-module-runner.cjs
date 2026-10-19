// Each invocation allocates a new local test database. Medusa resets its schema.
const { randomBytes } = require("node:crypto")
const { userInfo } = require("node:os")
const { spawnSync } = require("node:child_process")

const username = userInfo().username
const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14)
const database = `medusa_ai_test_p03_${timestamp}_${randomBytes(4).toString("hex")}`
const http = process.argv[2] === "http"
if (process.argv[2] && !http) { throw new Error("Unsupported test runner mode") }
const env = {
  ...process.env,
  DB_HOST: "localhost",
  DB_PORT: "5432",
  DB_USERNAME: username,
  DB_PASSWORD: "",
  DB_TEMP_NAME: database,
  TEST_TYPE: http ? "integration:http" : "integration:modules",
  NODE_OPTIONS: "--experimental-vm-modules",
}
const preflight = spawnSync("psql", [
  "-X", "-h", env.DB_HOST, "-p", env.DB_PORT, "-U", username,
  "-d", "postgres", "-At", "-v", "ON_ERROR_STOP=1", "-c",
  `SELECT count(*) FROM pg_database WHERE datname IN ('${database}', '${database}-template')`,
], { env, encoding: "utf8" })
if (preflight.status !== 0 || preflight.stdout.trim() !== "0") {
  console.error("Test database preflight failed; no schema reset was started")
  process.exit(1)
}
console.log(`Dedicated test database: ${database}; local role: ${username}`)
const result = spawnSync(process.execPath, [
  require.resolve("jest/bin/jest"), "--runInBand", "--forceExit", "--silent=false",
  http ? "integration-tests/http/ai-sessions.spec.ts" : "src/modules/ai-conversation/__tests__/service.spec.ts",
], { env, stdio: "inherit" })
process.exit(result.status ?? 1)
