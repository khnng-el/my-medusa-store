import { randomBytes } from "node:crypto"
import { spawn, spawnSync, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { resolve, join } from "node:path"
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir, userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { adapterFixtures } from "./adapter-fixtures"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { pythonAiTurnWorkflow } from "../../src/workflows/ai-python-turn"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const username = userInfo().username
const dbName = assertPipelineEnvironment(process.env, username)
const checkpointDb = `medusa_ai_checkpoint_test_${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}_${randomBytes(4).toString("hex")}`
if (!/^medusa_ai_checkpoint_test_\d{14}_[a-f0-9]{8}$/.test(checkpointDb)) { throw new Error("AI_TEST_TARGET_INVALID") }
jest.setTimeout(180000)

// B2 (no separate Advisor) together with native PostgreSQL checkpoints, end to end: real Medusa + PostgreSQL, its own
// checkpoint database, real Python (uvicorn) with AI_PYTHON_CONFIGURATION=B2 and the runtime fingerprint that includes it.
medusaIntegrationTestRunner({ dbName, inApp: true, testSuite: ({ api, getContainer }) => {
  let fixture: Awaited<ReturnType<typeof adapterFixtures>>
  let child: ChildProcess, dir: string, tracePath: string, runtimeVersion = "", created = false, sequence = 0
  const original = new Map<string, string | undefined>()
  const configure = (key: string, value: string) => { if (!original.has(key)) { original.set(key, process.env[key]) } process.env[key] = value }
  const pythonRoot = resolve("../ai-service"), python = resolve(pythonRoot, ".venv/bin/python")
  const sql = (statement: string, database = checkpointDb) => {
    if (!["postgres", checkpointDb].includes(database)) { throw new Error("AI_TEST_TARGET_INVALID") }
    const r = spawnSync("psql", ["-X", "-h", "localhost", "-p", "5432", "-U", username, "-d", database, "-At", "-v", "ON_ERROR_STOP=1", "-c", statement],
      { env: { PATH: process.env.PATH, PGPASSWORD: "", PGCONNECT_TIMEOUT: "3" }, encoding: "utf8", timeout: 10000 })
    if (r.status !== 0) { throw new Error("AI_CHECKPOINT_TEST_SQL_FAILED") }
    return r.stdout.trim()
  }
  const environment = () => Object.fromEntries(["AI_PYTHON_CHECKPOINT_MODE", "AI_CHECKPOINT_AUTHORITY_KEY", "AI_CHECKPOINT_RUNTIME_VERSION",
    "AI_CHECKPOINT_DATABASE", "AI_CHECKPOINT_DB_USER", "AI_CHECKPOINT_DB_HOST", "AI_CHECKPOINT_DB_PORT", "AI_SERVICE_TOKEN", "AI_MEDUSA_TOOL_TOKEN",
    "AI_PYTHON_MEMORY_MODE", "AI_POLICY_DOCUMENTS", "AI_PROVIDER", "AI_MODEL", "AI_PYTHON_RETRIEVAL_MODE", "AI_PYTHON_VECTOR_THRESHOLD",
    "AI_PYTHON_CONFIGURATION"].map((key) => [key, process.env[key]]))
  const rejection = async (work: Promise<unknown>) => {
    try { await work } catch (error) { return `${(error as { message?: string })?.message ?? ""} ${JSON.stringify(error)}` }
    throw new Error("AI_TEST_EXPECTED_REJECTION")
  }
  const sales = () => ({ regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" })
  const open = () => createAiSessionWorkflow(getContainer()).run({ input: { sales: sales(), allowedSalesChannelIds: [fixture.channels.main] } })
  const traceLines = () => (existsSync(tracePath) ? readFileSync(tracePath, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [])
  const turn = async (message: string) => {
    const session = await open()
    const before = traceLines().length
    const { result } = await pythonAiTurnWorkflow(getContainer()).run({ input: { sessionId: session.result.session.id,
      capability: session.result.capability, allowedSalesChannelIds: [fixture.channels.main], expectedRevision: 0,
      requestId: `b2n_request_${++sequence}`, message } })
    return { session, result: result.result, agents: traceLines().slice(before).map((t) => t.agent as string) }
  }

  beforeAll(async () => {
    fixture = await adapterFixtures(getContainer())
    dir = mkdtempSync(join(tmpdir(), "medusa-b2-native-"))
    tracePath = join(dir, "provider-traces.jsonl")
    const policyFile = join(dir, "policies.json")
    writeFileSync(policyFile, JSON.stringify({ version: "policy-snapshot-v1", scopes: [{ salesChannelId: fixture.channels.main, locale: "vi",
      documents: [{ sourceId: "policy_test", documentId: "returns", version: "v1", text: "Chính sách demo đổi trả: trong 14 ngày, giữ nhãn và hóa đơn.", demo: true }] }] }))
    const port = await new Promise<number>((done) => {
      const socket = createServer()
      socket.listen(0, "127.0.0.1", () => { const address = socket.address() as { port: number }; socket.close(() => done(address.port)) })
    })
    const url = `http://127.0.0.1:${port}`
    configure("AI_RUNTIME_CONFIGURATION", "B2"); configure("AI_PYTHON_CONFIGURATION", "B2")
    configure("AI_PROVIDER", "deepseek"); configure("AI_MODEL", "deepseek-flash")
    configure("AI_PYTHON_RETRIEVAL_MODE", "bm25"); configure("AI_PYTHON_VECTOR_THRESHOLD", "0.86")
    runtimeVersion = spawnSync(python, ["-m", "medusa_ai.checkpoints.cli", "fingerprint"], { cwd: pythonRoot,
      env: { PATH: process.env.PATH, ...environment() }, encoding: "utf8", timeout: 10000 }).stdout.trim()
    expect(runtimeVersion).toMatch(/^py_rt_[a-f0-9]{64}$/)
    configure("AI_SERVICE_TOKEN", randomBytes(32).toString("base64url")); configure("AI_MEDUSA_TOOL_TOKEN", randomBytes(32).toString("base64url"))
    configure("AI_CHECKPOINT_AUTHORITY_KEY", randomBytes(32).toString("base64url")); configure("AI_CHECKPOINT_RUNTIME_VERSION", runtimeVersion)
    configure("AI_PYTHON_CHECKPOINT_MODE", "postgres"); configure("AI_CHECKPOINT_DATABASE", checkpointDb)
    configure("AI_CHECKPOINT_DB_USER", username); configure("AI_CHECKPOINT_DB_HOST", "127.0.0.1"); configure("AI_CHECKPOINT_DB_PORT", "5432")
    configure("AI_PYTHON_URL", url); configure("AI_POLICY_DOCUMENTS", policyFile)
    expect(sql(`SELECT count(*) FROM pg_database WHERE datname='${checkpointDb}'`, "postgres")).toBe("0")
    sql(`CREATE DATABASE "${checkpointDb}"`, "postgres")
    created = true
    const migrated = spawnSync(python, ["-m", "medusa_ai.checkpoints.cli", "migrate"], { cwd: pythonRoot,
      env: { PATH: process.env.PATH, ...environment() }, encoding: "utf8", timeout: 10000 })
    expect(migrated.status).toBe(0)
    child = spawn(python, ["-m", "uvicorn", "policy_test_server:app", "--host", "127.0.0.1", "--port", String(port), "--no-access-log"], {
      cwd: pythonRoot,
      env: { PATH: process.env.PATH, PYTHONPATH: resolve(pythonRoot, "tests"), ...environment(), AI_MEDUSA_TOOL_URL: api.defaults.baseURL,
        AI_PROVIDER: "deepseek", AI_MODEL: "deepseek-flash", DEEPSEEK_API_KEY: "ephemeral-HTTP-double-only",
        AI_TEST_POLICY_MARKER: join(dir, "marker.txt"), AI_TEST_SELF_URL: url, AI_TEST_TRACE_PATH: tracePath,
        LANGSMITH_TRACING: "false", LANGCHAIN_TRACING_V2: "false" },
      stdio: ["ignore", "pipe", "pipe"],
    })
    for (const stream of [child.stdout, child.stderr]) { stream?.on("data", (data) => appendFileSync(join(dir, "python.log"), data)) }
    let ready = false
    for (let i = 0; i < 100 && !ready; i++) {
      try { ready = (await fetch(`${url}/healthz`)).ok } catch {}
      if (!ready) {
        if (child.exitCode !== null) { throw new Error("PYTHON_B2_NATIVE_PROCESS_EXITED") }
        await new Promise((done) => setTimeout(done, 50))
      }
    }
    expect(ready).toBe(true)
    expect((await fetch(`${url}/readyz`)).status).toBe(200)
  })
  afterAll(async () => {
    if (child && child.exitCode === null) {
      child.kill("SIGTERM")
      await new Promise<void>((done) => {
        const timer = setTimeout(() => { child.kill("SIGKILL"); done() }, 5000)
        child.once("exit", () => { clearTimeout(timer); done() })
      })
    }
    if (created) { sql(`DROP DATABASE "${checkpointDb}" WITH (FORCE)`, "postgres") }
    for (const [key, value] of original) { if (value === undefined) { delete process.env[key] } else { process.env[key] = value } }
    if (dir) { rmSync(dir, { recursive: true, force: true }) }
  })

  it("uses a B2-specific runtime fingerprint", () => {
    const other = spawnSync(python, ["-m", "medusa_ai.checkpoints.cli", "fingerprint"], { cwd: pythonRoot,
      env: { PATH: process.env.PATH, ...environment(), AI_PYTHON_CONFIGURATION: "B1" }, encoding: "utf8", timeout: 10000 }).stdout.trim()
    expect(other).toMatch(/^py_rt_[a-f0-9]{64}$/)
    expect(other).not.toBe(runtimeVersion)
  })

  it("commits product, combined, policy and clarify turns natively with B2 budgets and no Advisor", async () => {
    const product = await turn("product")
    expect(product.result.productIds).toEqual([fixture.products.shirt.id])
    expect(product.result.usage).toMatchObject({ modelCalls: 3, toolCalls: 2 })
    expect(product.agents).not.toContain("advisor")
    const combined = await turn("combined")
    expect(combined.result.reply).toContain("một phần")
    expect(combined.result.citations).toHaveLength(1)
    expect(combined.result.usage).toMatchObject({ modelCalls: 3, toolCalls: 3 })
    expect(combined.agents).not.toContain("advisor")
    const policy = await turn("policy")
    expect(policy.result.citations).toHaveLength(1)
    expect(policy.result.usage).toMatchObject({ modelCalls: 3, toolCalls: 1 })
    const clarify = await turn("clarify")
    expect(clarify.result.usage).toMatchObject({ modelCalls: 1, toolCalls: 0 })
    expect(sql("SELECT count(*) FROM ai_checkpoint.runs WHERE status='completed'")).toBe("4")
    expect(sql("SELECT count(*) FROM ai_checkpoint.checkpoints")).not.toBe("0")
  })

  it("persists only progress, never conversation content", async () => {
    await turn("product")
    const stored = sql("SELECT COALESCE(string_agg(row_to_json(c)::text, ''),'') FROM ai_checkpoint.checkpoints c")
    for (const forbidden of ["500000", "capability", "Đổi trả", "history", "__pregel_runtime", "advisor-evidence"]) {
      expect(stored).not.toContain(forbidden)
    }
  })

  it("fails closed when the session and the deployment disagree about the configuration", async () => {
    const session = await open()
    process.env.AI_RUNTIME_CONFIGURATION = "B1"
    try {
      expect(await rejection(pythonAiTurnWorkflow(getContainer()).run({ input: { sessionId: session.result.session.id,
        capability: session.result.capability, allowedSalesChannelIds: [fixture.channels.main], expectedRevision: 0,
        requestId: `b2n_request_${++sequence}`, message: "product" } }))).toContain("configuration")
    } finally { process.env.AI_RUNTIME_CONFIGURATION = "B2" }
  })
} })
