const { randomBytes } = require("node:crypto")
const { userInfo } = require("node:os")
const { readFileSync } = require("node:fs")
const { spawnSync } = require("node:child_process")
const { selectPipelineSuite, createPipelineEnvironment, assertFreshDatabase } = require("./ai-pipeline-safety.cjs")

function main(args) {
  const suite = selectPipelineSuite(args)
  if (JSON.parse(readFileSync("package.json", "utf8")).name !== "@dtc/backend") {
    throw new Error("AI_TEST_WORKSPACE_INVALID")
  }
  if (
    [
      "integration-tests/ai-pipeline/knowledge.spec.ts",
      "integration-tests/ai-pipeline/knowledge-semantic-probe.ts",
      "integration-tests/ai-pipeline/retrieval.spec.ts",
      "integration-tests/ai-pipeline/support.spec.ts",
    ].includes(suite)
  ) {
    return require("./ai-knowledge-runner.cjs").runKnowledgeTests(
      suite.endsWith("knowledge-semantic-probe.ts"),
      suite.endsWith("retrieval.spec.ts"),
      suite.endsWith("support.spec.ts"),
    )
  }
  const username = userInfo().username
  const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14)
  const database = `medusa_ai_test_p04_${timestamp}_${randomBytes(4).toString("hex")}`
  const env = createPipelineEnvironment(database, username, process.env)
  const preflight = spawnSync(
    "psql",
    [
      "-X",
      "-h",
      "localhost",
      "-p",
      "5432",
      "-U",
      username,
      "-d",
      "postgres",
      "-At",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      `SELECT count(*) FROM pg_database WHERE datname IN ('${database}', '${database}-template')`,
    ],
    { env, encoding: "utf8", timeout: 10000 },
  )
  assertFreshDatabase(preflight)
  console.log(`Dedicated pipeline test database: ${database}; suite: ${suite}`)
  const result = spawnSync(
    process.execPath,
    [require.resolve("jest/bin/jest"), "--runInBand", "--forceExit", "--silent=false", "--runTestsByPath", suite],
    { env, stdio: "inherit", timeout: suite.endsWith("storefront-ui.spec.ts") ? 420000 : 180000 },
  )
  if (result.error || result.signal || result.status === null) {
    throw new Error("AI_TEST_EXECUTION_FAILED")
  }
  process.exitCode = result.status
}

if (require.main === module) {
  Promise.resolve()
    .then(() => main(process.argv.slice(2)))
    .catch((error) => {
      const codes = [
        "AI_TEST_MODE_INVALID",
        "AI_TEST_TARGET_INVALID",
        "AI_TEST_PREFLIGHT_FAILED",
        "AI_TEST_WORKSPACE_INVALID",
        "AI_TEST_EXECUTION_FAILED",
        "AI_KNOWLEDGE_TARGET_INVALID",
        "AI_KNOWLEDGE_OWNER_INVALID",
        "AI_KNOWLEDGE_DOCKER_FAILED",
        "AI_KNOWLEDGE_NAME_EXISTS",
        "AI_KNOWLEDGE_NOT_READY",
        "AI_KNOWLEDGE_TEST_FAILED",
      ]
      const code = codes.includes(error.message) ? error.message : "AI_TEST_EXECUTION_FAILED"
      console.error(`AI pipeline tests failed: ${code}`)
      process.exitCode = 1
    })
}
