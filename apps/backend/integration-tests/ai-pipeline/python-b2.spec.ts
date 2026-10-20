import { randomBytes } from "node:crypto"
import { spawn, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { resolve, join } from "node:path"
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir, userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { adapterFixtures } from "./adapter-fixtures"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { pythonAiTurnWorkflow } from "../../src/workflows/ai-python-turn"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
jest.setTimeout(180000)

// B2 (no separate Advisor call) end to end: real Medusa + PostgreSQL + real Python (uvicorn) started with
// AI_PYTHON_CONFIGURATION=B2, loopback provider double. The configuration is a deployment setting on both sides.
medusaIntegrationTestRunner({ dbName, inApp: true, testSuite: ({ api, getContainer }) => {
  let fixture: Awaited<ReturnType<typeof adapterFixtures>>
  let child: ChildProcess, dir: string, tracePath: string, sequence = 0
  const original = new Map<string, string | undefined>()
  const configure = (key: string, value: string) => { if (!original.has(key)) { original.set(key, process.env[key]) } process.env[key] = value }
  const sales = () => ({ regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" })
  const open = () => createAiSessionWorkflow(getContainer()).run({ input: { sales: sales(), allowedSalesChannelIds: [fixture.channels.main] } })
  // Workflow failures are not always plain Error instances, so capture the reason and inspect its text.
  const rejection = async (work: Promise<unknown>) => {
    try { await work } catch (error) { return `${(error as { message?: string })?.message ?? ""} ${JSON.stringify(error)}` }
    throw new Error("AI_TEST_EXPECTED_REJECTION")
  }
  const traceLines = () => (existsSync(tracePath) ? readFileSync(tracePath, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [])
  const turn = async (message: string) => {
    const session = await open()
    const before = traceLines().length
    const { result } = await pythonAiTurnWorkflow(getContainer()).run({ input: { sessionId: session.result.session.id,
      capability: session.result.capability, allowedSalesChannelIds: [fixture.channels.main], expectedRevision: 0,
      requestId: `b2_request_${++sequence}`, message } })
    return { session, result: result.result, agents: traceLines().slice(before).map((t) => t.agent as string) }
  }

  beforeAll(async () => {
    fixture = await adapterFixtures(getContainer())
    dir = mkdtempSync(join(tmpdir(), "medusa-b2-"))
    tracePath = join(dir, "provider-traces.jsonl")
    const policyFile = join(dir, "policies.json")
    writeFileSync(policyFile, JSON.stringify({ version: "policy-snapshot-v1", scopes: [{ salesChannelId: fixture.channels.main, locale: "vi",
      documents: [{ sourceId: "policy_test", documentId: "returns", version: "v1", text: "Chính sách demo đổi trả: trong 14 ngày, giữ nhãn và hóa đơn.", demo: true }] }] }))
    const port = await new Promise<number>((done) => {
      const socket = createServer()
      socket.listen(0, "127.0.0.1", () => { const address = socket.address() as { port: number }; socket.close(() => done(address.port)) })
    })
    const url = `http://127.0.0.1:${port}`
    const serviceToken = randomBytes(32).toString("base64url"), toolToken = randomBytes(32).toString("base64url")
    configure("AI_SERVICE_TOKEN", serviceToken); configure("AI_MEDUSA_TOOL_TOKEN", toolToken)
    configure("AI_PYTHON_URL", url); configure("AI_POLICY_DOCUMENTS", policyFile)
    configure("AI_RUNTIME_CONFIGURATION", "B2")
    const pythonRoot = resolve("../ai-service")
    child = spawn(resolve(pythonRoot, ".venv/bin/python"), ["-m", "uvicorn", "policy_test_server:app", "--host", "127.0.0.1", "--port", String(port), "--no-access-log"], {
      cwd: pythonRoot,
      env: { PATH: process.env.PATH, PYTHONPATH: resolve(pythonRoot, "tests"),
        AI_SERVICE_TOKEN: serviceToken, AI_MEDUSA_TOOL_TOKEN: toolToken, AI_MEDUSA_TOOL_URL: api.defaults.baseURL,
        AI_PROVIDER: "deepseek", AI_MODEL: "deepseek-flash", DEEPSEEK_API_KEY: "ephemeral-HTTP-double-only",
        AI_POLICY_DOCUMENTS: policyFile, AI_PYTHON_CONFIGURATION: "B2",
        AI_TEST_POLICY_MARKER: join(dir, "marker.txt"), AI_TEST_SELF_URL: url, AI_TEST_TRACE_PATH: tracePath,
        LANGSMITH_TRACING: "false", LANGCHAIN_TRACING_V2: "false" },
      stdio: ["ignore", "pipe", "pipe"],
    })
    for (const stream of [child.stdout, child.stderr]) { stream?.on("data", (data) => appendFileSync(join(dir, "python.log"), data)) }
    let ready = false
    for (let i = 0; i < 100 && !ready; i++) {
      try { ready = (await fetch(`${url}/healthz`)).ok } catch {}
      if (!ready) {
        if (child.exitCode !== null) { throw new Error("PYTHON_B2_PROCESS_EXITED") }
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
    for (const [key, value] of original) { if (value === undefined) { delete process.env[key] } else { process.env[key] = value } }
    if (dir) { rmSync(dir, { recursive: true, force: true }) }
  })

  it("opens sessions under the deployment configuration, never from the caller", async () => {
    const opened = await open()
    expect(opened.result.session.configurationId).toBe("B2")
  })

  it("answers a product turn with real commerce evidence, no Advisor call and one fewer model call", async () => {
    const run = await turn("product")
    expect(run.result.productIds).toEqual([fixture.products.shirt.id])
    expect(run.result.reply).toContain("500000 VND")
    expect(run.result.usage).toMatchObject({ modelCalls: 3, toolCalls: 2, retries: 0 })
    expect(run.agents).not.toContain("advisor")
    expect(run.agents[0]).toBe("coordinator")
  })

  it("combined turns attach retrieved sources as partial coverage without an extra model call", async () => {
    const run = await turn("combined")
    expect(run.result.productIds).toEqual([fixture.products.shirt.id])
    expect(run.result.reply).toContain("500000 VND")
    expect(run.result.reply).toContain("trong 14 ngày")
    expect(run.result.reply).toContain("một phần")
    expect(run.result.citations).toHaveLength(1)
    expect(run.result.usage).toMatchObject({ modelCalls: 3, toolCalls: 3 })
    expect(run.agents).not.toContain("advisor")
  })

  it("keeps policy-only and clarify turns identical to B1", async () => {
    const policy = await turn("policy")
    expect(policy.result.citations).toHaveLength(1)
    expect(policy.result.reply).toContain("trong 14 ngày, giữ nhãn và hóa đơn")
    expect(policy.result.usage).toMatchObject({ modelCalls: 3, toolCalls: 1 })
    expect(policy.agents.filter((a) => a === "support")).toHaveLength(2)
    const clarify = await turn("clarify")
    expect(clarify.result.productIds).toEqual([])
    expect(clarify.result.usage).toMatchObject({ modelCalls: 1, toolCalls: 0 })
  })

  it("fails closed when the session and the deployment disagree about the configuration", async () => {
    const session = await open()
    process.env.AI_RUNTIME_CONFIGURATION = "B1"
    try {
      expect(await rejection(pythonAiTurnWorkflow(getContainer()).run({ input: { sessionId: session.result.session.id,
        capability: session.result.capability, allowedSalesChannelIds: [fixture.channels.main], expectedRevision: 0,
        requestId: `b2_request_${++sequence}`, message: "product" } }))).toContain("configuration")
    } finally { process.env.AI_RUNTIME_CONFIGURATION = "B2" }
  })

  it("makes Python reject a Medusa that expects a different configuration", async () => {
    process.env.AI_RUNTIME_CONFIGURATION = "B1"
    try {
      const session = await open()
      expect(session.result.session.configurationId).toBe("B1")
      const before = traceLines().length
      const reason = await rejection(pythonAiTurnWorkflow(getContainer()).run({ input: { sessionId: session.result.session.id,
        capability: session.result.capability, allowedSalesChannelIds: [fixture.channels.main], expectedRevision: 0,
        requestId: `b2_request_${++sequence}`, message: "product" } }))
      expect(reason).toContain("configuration")
      expect(traceLines().length).toBe(before)
    } finally { process.env.AI_RUNTIME_CONFIGURATION = "B2" }
  })

  it("refuses B2 together with native checkpoints", async () => {
    process.env.AI_PYTHON_CHECKPOINT_MODE = "postgres"
    try { expect(await rejection(open())).toContain("configuration") } finally { delete process.env.AI_PYTHON_CHECKPOINT_MODE }
  })
} })
