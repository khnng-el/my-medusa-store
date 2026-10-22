const DATABASE_PATTERN = /^medusa_ai_test_p04_\d{14}_[a-f0-9]{8}$/
const { resolve } = require("node:path")
const { randomBytes } = require("node:crypto")
const SUITES = Object.freeze({
  telemetry: "integration-tests/ai-pipeline/telemetry.spec.ts",
  "memory-cases": "integration-tests/ai-pipeline/memory-cases.spec.ts",
  "memory-python": "integration-tests/ai-pipeline/memory-python.spec.ts",
  "python-b2": "integration-tests/ai-pipeline/python-b2.spec.ts",
  "python-b2-native": "integration-tests/ai-pipeline/python-b2-native.spec.ts",
  foundation: "integration-tests/ai-pipeline/foundation.spec.ts",
  "storefront-ui": "integration-tests/ai-pipeline/storefront-ui.spec.ts",
  "python-bridge": "integration-tests/ai-pipeline/python-bridge.spec.ts",
  "python-policy": "integration-tests/ai-pipeline/python-policy.spec.ts",
  "python-checkpoint": "integration-tests/ai-pipeline/python-checkpoint.spec.ts",
  "python-memory": "integration-tests/ai-pipeline/python-memory.spec.ts",
  "python-memory-runtime": "integration-tests/ai-pipeline/python-memory-runtime.spec.ts",
  "turn-reservation": "integration-tests/ai-pipeline/turn-reservation.spec.ts",
  "turn-reservation-runtime": "integration-tests/ai-pipeline/turn-reservation-runtime.spec.ts",
  "public-turn": "integration-tests/ai-pipeline/public-turn.spec.ts",
  adapters: "integration-tests/ai-pipeline/adapters.spec.ts",
  product: "integration-tests/ai-pipeline/product.spec.ts",
  advisor: "integration-tests/ai-pipeline/advisor.spec.ts",
  knowledge: "integration-tests/ai-pipeline/knowledge.spec.ts",
  support: "integration-tests/ai-pipeline/support.spec.ts",
  retrieval: "integration-tests/ai-pipeline/retrieval.spec.ts",
  "knowledge-semantic": "integration-tests/ai-pipeline/knowledge-semantic-probe.ts",
})

function selectPipelineSuite(rawArgs) {
  const args = rawArgs[0] === "--" ? rawArgs.slice(1) : rawArgs
  const mode = args[0] ?? "foundation"
  if (args.length > 1 || !Object.hasOwn(SUITES, mode)) {
    throw new Error("AI_TEST_MODE_INVALID")
  }
  return SUITES[mode]
}

function assertPipelineEnvironment(env, username) {
  const database = env.DB_TEMP_NAME
  if (
    !/^[a-zA-Z_][a-zA-Z0-9_-]{0,62}$/.test(username) ||
    typeof database !== "string" ||
    !DATABASE_PATTERN.test(database) ||
    `${database}-template`.length > 63 ||
    env.DB_HOST !== "localhost" ||
    env.DB_PORT !== "5432" ||
    env.DB_USERNAME !== username ||
    env.DB_PASSWORD !== "" ||
    env.DB_DATABASE !== database ||
    env.DB_NAME !== database ||
    env.DATABASE_URL !== `postgres://${encodeURIComponent(username)}@localhost:5432/${database}` ||
    env.NODE_ENV !== "test" ||
    env.TEST_TYPE !== "integration:pipeline" ||
    env.MEDUSA_DB_SCHEMA !== "public"
  ) {
    throw new Error("AI_TEST_TARGET_INVALID")
  }
  return database
}

function createPipelineEnvironment(database, username, inherited) {
  const env = {
    ...inherited,
    NODE_ENV: "test",
    TEST_TYPE: "integration:pipeline",
    DB_HOST: "localhost",
    DB_PORT: "5432",
    DB_USERNAME: username,
    DB_PASSWORD: "",
    DB_TEMP_NAME: database,
    DB_DATABASE: database,
    DB_NAME: database,
    DATABASE_URL: `postgres://${encodeURIComponent(username)}@localhost:5432/${database}`,
    MEDUSA_DB_SCHEMA: "public",
    AI_TEST_NO_DOTENV: "1",
    NODE_OPTIONS: `--experimental-vm-modules --require=${resolve(__dirname, "ai-test-no-dotenv.cjs")}`,
    JWT_SECRET: randomBytes(32).toString("hex"),
    COOKIE_SECRET: randomBytes(32).toString("hex"),
    AI_PYTHON_MEMORY_MODE: "off",
    PGHOST: "localhost",
    PGPORT: "5432",
    PGUSER: username,
    PGPASSWORD: "",
    PGDATABASE: database,
    PGOPTIONS: "",
    PGCONNECT_TIMEOUT: "5",
    DEEPSEEK_API_KEY: "",
  }
  delete env.PGSERVICE
  delete env.PGSERVICEFILE
  assertPipelineEnvironment(env, username)
  return env
}

function assertFreshDatabase(result) {
  if (
    result.error ||
    result.signal ||
    result.status !== 0 ||
    typeof result.stdout !== "string" ||
    result.stdout.trim() !== "0"
  ) {
    throw new Error("AI_TEST_PREFLIGHT_FAILED")
  }
}

module.exports = { selectPipelineSuite, createPipelineEnvironment, assertPipelineEnvironment, assertFreshDatabase }
