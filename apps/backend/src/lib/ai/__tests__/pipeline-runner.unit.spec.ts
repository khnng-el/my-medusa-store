import { spawnSync } from "node:child_process"
import { resolve } from "node:path"

const safety = () => require("../../../../integration-tests/ai-pipeline-safety.cjs")
const db = "medusa_ai_test_p04_20261007000000_1234abcd"
const username = "ai_test_user"
const expectedUrl = `postgres://ai_test_user@localhost:5432/${db}`
const runnerPath = resolve(__dirname, "../../../../integration-tests/ai-pipeline-runner.cjs")

describe("pipeline integration runner safety", () => {
  it("disables SDK dotenv reads before isolated integration startup", () => {
    const { createPipelineEnvironment } = safety()
    const env = createPipelineEnvironment(db, username, {})
    expect(env.AI_TEST_NO_DOTENV).toBe("1")
    expect(env.NODE_OPTIONS).toContain("ai-test-no-dotenv.cjs")
    const script = `const fs=require("node:fs"), utils=require("@medusajs/framework/utils"); let reads=0; const original=fs.readFileSync; fs.readFileSync=(p,...rest)=>{ if(/(^|\\/)\\.env(\\.|$)/.test(String(p))) { reads++; throw Error("ENV_READ"); } return original(p,...rest) }; utils.loadEnv("test","/private/tmp/ai-test-empty-env-directory"); if(reads!==0) process.exit(2); console.log("NO_DOTENV_READS")`
    const result = spawnSync(process.execPath, ["-e", script], { env: { PATH: process.env.PATH, ...env }, encoding: "utf8", timeout: 10000 })
    expect(result.status).toBe(0)
    expect(result.stdout.trim()).toBe("NO_DOTENV_READS")
  })
  it("selects only a registered foundation suite with a bounded default", () => {
    const { selectPipelineSuite } = safety()
    expect(selectPipelineSuite([])).toBe("integration-tests/ai-pipeline/foundation.spec.ts")
    expect(selectPipelineSuite(["foundation"])).toBe("integration-tests/ai-pipeline/foundation.spec.ts")
    expect(selectPipelineSuite(["--", "foundation"])).toBe("integration-tests/ai-pipeline/foundation.spec.ts")
    expect(selectPipelineSuite(["adapters"])).toBe("integration-tests/ai-pipeline/adapters.spec.ts")
    expect(selectPipelineSuite(["python-policy"])).toBe("integration-tests/ai-pipeline/python-policy.spec.ts")
    expect(selectPipelineSuite(["memory-cases"])).toBe("integration-tests/ai-pipeline/memory-cases.spec.ts")
    expect(selectPipelineSuite(["memory-python"])).toBe("integration-tests/ai-pipeline/memory-python.spec.ts")
    expect(selectPipelineSuite(["python-b2"])).toBe("integration-tests/ai-pipeline/python-b2.spec.ts")
    expect(selectPipelineSuite(["python-b2-native"])).toBe("integration-tests/ai-pipeline/python-b2-native.spec.ts")
    expect(selectPipelineSuite(["python-checkpoint"])).toBe("integration-tests/ai-pipeline/python-checkpoint.spec.ts")
    expect(selectPipelineSuite(["turn-reservation"])).toBe("integration-tests/ai-pipeline/turn-reservation.spec.ts")
    expect(selectPipelineSuite(["turn-reservation-runtime"])).toBe("integration-tests/ai-pipeline/turn-reservation-runtime.spec.ts")
    expect(selectPipelineSuite(["public-turn"])).toBe("integration-tests/ai-pipeline/public-turn.spec.ts")
    expect(selectPipelineSuite(["product"])).toBe("integration-tests/ai-pipeline/product.spec.ts")
    expect(selectPipelineSuite(["advisor"])).toBe("integration-tests/ai-pipeline/advisor.spec.ts")
    expect(selectPipelineSuite(["knowledge"])).toBe("integration-tests/ai-pipeline/knowledge.spec.ts")
    expect(selectPipelineSuite(["support"])).toBe("integration-tests/ai-pipeline/support.spec.ts")
    expect(selectPipelineSuite(["retrieval"])).toBe("integration-tests/ai-pipeline/retrieval.spec.ts")
    expect(selectPipelineSuite(["knowledge-semantic"])).toBe("integration-tests/ai-pipeline/knowledge-semantic-probe.ts")
  })

  it.each([
    ["memory"], ["__proto__"], ["../http/ai-sessions.spec.ts"],
    ["foundation", "--runTestsByPath"], ["--database", "medusa_ai_dev_20261005_clean"],
    ["adapters", "--runTestsByPath"],
    ["product", "--runTestsByPath"],
    ["foundation", "--"],
  ])("denies unregistered modes, paths and arbitrary flags: %j", (...args) => {
    expect(() => safety().selectPipelineSuite(args)).toThrow("AI_TEST_MODE_INVALID")
  })

  it("overrides inherited development credentials and schema with the isolated test target", () => {
    const { createPipelineEnvironment, assertPipelineEnvironment } = safety()
    const env = createPipelineEnvironment(db, username, {
      DATABASE_URL: "postgres://foreign:private@foreign.example/dev",
      DB_HOST: "foreign.example", DB_PORT: "9999", DB_USERNAME: "other", DB_PASSWORD: "private",
      DB_TEMP_NAME: "medusa_ai_dev_20261005_clean", DB_DATABASE: "dev", DB_NAME: "dev",
      MEDUSA_DB_SCHEMA: "foreign_schema", NODE_ENV: "development", TEST_TYPE: "integration:http",
      PGHOST: "foreign.example", PGUSER: "other", PGPASSWORD: "private", PGDATABASE: "dev",
      PGOPTIONS: "-c search_path=foreign_schema", PGSERVICE: "foreign",
      PGSERVICEFILE: "/foreign/service.conf", DEEPSEEK_API_KEY: "private",
    })
    expect(env).toMatchObject({ DATABASE_URL: expectedUrl, DB_HOST: "localhost", DB_PORT: "5432",
      DB_USERNAME: username, DB_PASSWORD: "", DB_TEMP_NAME: db, DB_DATABASE: db, DB_NAME: db,
      MEDUSA_DB_SCHEMA: "public", NODE_ENV: "test", TEST_TYPE: "integration:pipeline",
      PGHOST: "localhost", PGUSER: username, PGPASSWORD: "", PGDATABASE: db, PGOPTIONS: "",
      DEEPSEEK_API_KEY: "" })
    expect(env.PGSERVICE).toBeUndefined()
    expect(env.PGSERVICEFILE).toBeUndefined()
    expect(assertPipelineEnvironment(env, username)).toBe(db)
  })

  it.each([
    { DB_TEMP_NAME: "medusa_ai_dev_20261005_clean" }, { DB_HOST: "foreign.example" },
    { DB_PORT: "5433" }, { DB_USERNAME: "other_role" }, { DB_PASSWORD: "not-empty" },
    { DATABASE_URL: "postgres://ai_test_user@localhost:5432/foreign" },
    { DB_DATABASE: "foreign" }, { DB_NAME: "foreign" }, { MEDUSA_DB_SCHEMA: "other" },
    { NODE_ENV: "development" }, { TEST_TYPE: "integration:http" },
    { DB_TEMP_NAME: `${db}-template` },
  ])("rejects changed target/context before framework startup: %j", (patch) => {
    const { createPipelineEnvironment, assertPipelineEnvironment } = safety()
    const env = createPipelineEnvironment(db, username, {})
    expect(() => assertPipelineEnvironment({ ...env, ...patch }, username)).toThrow("AI_TEST_TARGET_INVALID")
  })

  it.each([
    "medusa_ai_dev_20261005_clean", "medusa_ai_test_p04_20261007000000_abcd",
    "test';drop database", "medusa_ai_test_p03_20261007000000_1234abcd",
  ])("cannot build an environment for a caller supplied unsafe name %s", (database) => {
    expect(() => safety().createPipelineEnvironment(database, username, {})).toThrow("AI_TEST_TARGET_INVALID")
  })

  it("allows preflight only when both fresh database names are absent", () => {
    expect(() => safety().assertFreshDatabase({ status: 0, stdout: "0\n" })).not.toThrow()
    for (const result of [
      { status: 0, stdout: "1\n" }, { status: 0, stdout: "2\n" }, { status: 0, stdout: "" },
      { status: 0, stdout: "0\n1\n" }, { status: 1, stdout: "0\n" },
      { status: null, stdout: "0\n", error: new Error("private connection") },
    ]) {
      expect(() => safety().assertFreshDatabase(result)).toThrow("AI_TEST_PREFLIGHT_FAILED")
    }
  })

  it("CLI rejects invalid mode before PostgreSQL/Jest and keeps errors sanitized", () => {
    const result = spawnSync(process.execPath, [runnerPath, "unregistered-private-mode"], {
      env: { ...process.env, PATH: "", DATABASE_URL: "postgres://user:private@foreign.example/dev" },
      encoding: "utf8", timeout: 10000,
    })
    expect(result.status).toBe(1)
    expect(result.stderr.trim()).toBe("AI pipeline tests failed: AI_TEST_MODE_INVALID")
    expect(result.stdout).toBe("")
  })

  it("CLI fails closed when PostgreSQL preflight cannot run; does not start Jest", () => {
    const result = spawnSync(process.execPath, [runnerPath, "foundation"], {
      env: { ...process.env, PATH: "", DATABASE_URL: "postgres://user:private@foreign.example/dev" },
      encoding: "utf8", timeout: 10000,
    })
    expect(result.status).toBe(1)
    expect(result.stderr.trim()).toBe("AI pipeline tests failed: AI_TEST_PREFLIGHT_FAILED")
    expect(result.stdout).toBe("")
  })
})
