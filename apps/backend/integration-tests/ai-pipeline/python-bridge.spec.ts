import { randomBytes } from "node:crypto"
import { spawn, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { resolve } from "node:path"
import { appendFileSync, writeFileSync } from "node:fs"
import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import type { ISalesChannelModuleService, IWorkflowEngineService } from "@medusajs/framework/types"
import { adapterFixtures } from "./adapter-fixtures"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { pythonAiTurnWorkflow } from "../../src/workflows/ai-python-turn"
import { callPython } from "../../src/lib/ai/python-bridge/client"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
jest.setTimeout(120000)

medusaIntegrationTestRunner({ dbName, inApp: true, testSuite: ({ api, getContainer }) => {
  let fixture: Awaited<ReturnType<typeof adapterFixtures>>
  let child: ChildProcess
  let url: string
  const evidence: unknown[] = []
  const output = resolve(process.env.AI_PYTHON_TEST_EVIDENCE_DIR ?? "../../docs/evidence/logs/2026-10-07-py02")
  const toolLeases = () => service().pythonToolLeases
  const service = () => getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const sales = () => ({ regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" })
  const open = () => createAiSessionWorkflow(getContainer()).run({ input: { sales: sales(), allowedSalesChannelIds: [fixture.channels.main] } })
  const turn = async (message = "product", opened?: Awaited<ReturnType<typeof open>>, requestId = "request1") => {
    const session = opened ?? await open()
    const input = { sessionId: session.result.session.id, capability: session.result.capability,
      allowedSalesChannelIds: [fixture.channels.main], requestId, expectedRevision: 0, message }
    const answer = await pythonAiTurnWorkflow(getContainer()).run({ input })
    return { answer: answer.result, input, opened: session }
  }
  beforeAll(async () => {
    fixture = await adapterFixtures(getContainer())
    const port = await new Promise<number>((done) => {
      const socket = createServer()
      socket.listen(0, "127.0.0.1", () => { const address = socket.address() as { port: number }; socket.close(() => done(address.port)) })
    })
    url = `http://127.0.0.1:${port}`
    const token = randomBytes(32).toString("base64url")
    const toolToken = randomBytes(32).toString("base64url")
    process.env.AI_PYTHON_URL = url
    process.env.AI_SERVICE_TOKEN = token
    process.env.AI_MEDUSA_TOOL_TOKEN = toolToken
    const pythonRoot = resolve("../ai-service")
    child = spawn(resolve(pythonRoot, ".venv/bin/python"), ["-m", "uvicorn", "bridge_test_server:app", "--host", "127.0.0.1", "--port", String(port), "--no-access-log"], {
      cwd: pythonRoot, env: { PATH: process.env.PATH, PYTHONPATH: resolve(pythonRoot, "tests"),
        AI_SERVICE_TOKEN: token, AI_MEDUSA_TOOL_TOKEN: toolToken, AI_MEDUSA_TOOL_URL: api.defaults.baseURL,
        AI_TEST_TRACE_PATH: resolve(output, "python-handoff-traces.jsonl"),
        LANGSMITH_TRACING: "false", LANGCHAIN_TRACING_V2: "false", PYTHONUNBUFFERED: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    })
    for (const stream of [child.stdout, child.stderr]) { stream?.on("data", (data) => appendFileSync(resolve(output, "python-process.log"), data)) }
    for (let i = 0; i < 100; i++) {
      try { if ((await fetch(`${url}/healthz`)).ok) { break } } catch {}
      if (child.exitCode !== null) { throw new Error("PYTHON_TEST_PROCESS_EXITED") }
      await new Promise((done) => setTimeout(done, 50))
    }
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
    writeFileSync(resolve(output, "two-process-results.json"), JSON.stringify({ level: "Medusa-PGtest-Uvicorn-real-HTTP-scripted-LLM", dbName,
      processStopped: child?.exitCode !== null || child?.signalCode !== null, cases: evidence }, null, 2) + "\n")
    delete process.env.AI_PYTHON_URL
    delete process.env.AI_SERVICE_TOKEN
    delete process.env.AI_MEDUSA_TOOL_TOKEN
  })

  it("reads real scoped products/quantity quotes, commits and replays without Python", async () => {
    const run = await turn()
    expect(run.answer.result.productIds).toEqual([fixture.products.shirt.id])
    expect(run.answer.result.reply).toContain("500000 VND")
    expect(run.answer.result.usage).toMatchObject({ modelCalls: 4, toolCalls: 2, retries: 0 })
    expect(run.answer.revision).toBe(1)
    const loaded = await service().loadSession(run.input.sessionId, { capability: run.input.capability })
    expect(loaded.state.history).toHaveLength(2)
    expect(loaded.state.conditions?.quantity).toBe(2)
    const oldUrl = process.env.AI_PYTHON_URL
    process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
    try {
      const replay = await pythonAiTurnWorkflow(getContainer()).run({ input: run.input })
      expect(replay.result).toEqual({ ...run.answer, replayed: true })
      await expect(pythonAiTurnWorkflow(getContainer()).run({ input: { ...run.input, message: "changed" } })).rejects.toMatchObject({ code: "SESSION_REQUEST_CONFLICT" })
    } finally { process.env.AI_PYTHON_URL = oldUrl }
    const rows = await service().listAiMessages({ conversation_id: run.input.sessionId })
    expect(rows).toHaveLength(2)
    expect(JSON.stringify(rows)).not.toContain(run.input.capability)
    evidence.push({ case: "product-commit-replay", result: run.answer.result, revision: loaded.revision, messages: rows.length })
  })

  it("handles no-match and clarification through real Python graph", async () => {
    for (const message of ["no-match", "clarify"]) {
      const run = await turn(message)
      expect(run.answer.result.productIds).toEqual([])
      expect(run.answer.revision).toBe(1)
      evidence.push({ case: message, result: run.answer.result })
    }
  })

  it("rejects wrong capability/channel/revision before model work and preserves session", async () => {
    const opened = await open()
    const input = { sessionId: opened.result.session.id, capability: opened.result.capability,
      allowedSalesChannelIds: [fixture.channels.main], requestId: "req1", expectedRevision: 0, message: "product" }
    for (const patch of [{ capability: "wrong" }, { allowedSalesChannelIds: [fixture.channels.other] }, { expectedRevision: 1 }]) {
      await expect(pythonAiTurnWorkflow(getContainer()).run({ input: { ...input, ...patch } })).rejects.toMatchObject({ message: expect.any(String) })
    }
    expect((await service().loadSession(input.sessionId, { capability: input.capability })).revision).toBe(0)
    expect(await service().listAiMessages()).toHaveLength(0)
    evidence.push({ case: "ownership-revision", committed: false })
  })

  it("fails closed on Python error and unreachable service without committing", async () => {
    const opened = await open()
    await expect(turn("failure", opened)).rejects.toMatchObject({ message: expect.any(String) })
    await expect(turn("forged", opened)).rejects.toMatchObject({ message: expect.any(String) })
    const prior = process.env.AI_PYTHON_URL
    process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
    try { await expect(turn("product", opened)).rejects.toMatchObject({ message: expect.any(String) }) } finally { process.env.AI_PYTHON_URL = prior }
    expect((await service().loadSession(opened.result.session.id, { capability: opened.result.capability })).revision).toBe(0)
    expect(await service().listAiMessages()).toHaveLength(0)
    evidence.push({ case: "service-errors", committed: false })
  })

  it("quotes an ID-only request at the trusted quantity and respects channel scope", async () => {
    const run = await turn(`get:${fixture.products.kit.id}`)
    expect(run.answer.result.productIds).toEqual([fixture.products.kit.id])
    expect(run.answer.result.reply).toContain("200000 VND")
    expect(run.answer.result.nextState.conditions?.quantity).toBe(2)
    const foreign = await turn(`get:${fixture.products.foreign.id}`)
    expect(foreign.answer.result.productIds).toEqual([])
    evidence.push({ case: "id-only-quantity-scope", result: run.answer.result, foreignIds: foreign.answer.result.productIds })
  })

  it("authenticates before JSON parsing and hides malformed/oversized bodies", async () => {
    const wrong = await api.post("/internal/ai/v1/tools", "not-json", {
      headers: { "Content-Type": "application/json", authorization: "Bearer wrong" }, validateStatus: () => true })
    expect(wrong.status).toBe(401)
    const malformed = await api.post("/internal/ai/v1/tools", "not-json", {
      headers: { "Content-Type": "application/json", authorization: `Bearer ${process.env.AI_MEDUSA_TOOL_TOKEN}` }, validateStatus: () => true })
    expect(malformed.status).toBe(422)
    expect(malformed.data).toEqual({ errorCode: "invalid_input" })
    const oversized = await api.post("/internal/ai/v1/tools", "x".repeat(131073), {
      headers: { "Content-Type": "application/json", authorization: `Bearer ${process.env.AI_MEDUSA_TOOL_TOKEN}` }, validateStatus: () => true })
    expect(oversized.status).toBe(413)
    expect(oversized.data).toEqual({ errorCode: "truncated" })
    evidence.push({ case: "auth-before-body", wrongStatus: wrong.status, malformedStatus: malformed.status })
  })

  it("authenticates callback, rejects injected sales, quote variants and replay sequence", async () => {
    const opened = await open()
    const authority = toolLeases().issue(opened.result.session, { capability: opened.result.capability, allowedSalesChannelIds: [fixture.channels.main] }, "trace_callback")
    const base = { version: "ai-tool-v1", leaseId: authority.leaseId, traceId: "trace_callback", sequence: 1,
      tool: "catalog_search", arguments: { terms: ["ao"], attributes: { size: ["M"] }, maxBudget: null, quantity: 2, productIds: [], limit: 5 } }
    const request = (data: unknown, token = process.env.AI_MEDUSA_TOOL_TOKEN) => api.post("/internal/ai/v1/tools", data, {
      headers: { authorization: `Bearer ${token}` }, validateStatus: () => true })
    try {
      expect((await request(base, "wrong")).status).toBe(401)
      expect((await request({ ...base, sales: sales() })).status).toBe(422)
      const first = await request(base)
      expect(first.status).toBe(200)
      expect(first.data.items[0].productId).toBe(fixture.products.shirt.id)
      expect((await request(base)).status).toBe(401)
      const invalid = await request({ ...base, sequence: 2, tool: "commerce_quote", arguments: { variantIds: [fixture.variants.foreign], quantity: 2 } })
      expect(invalid.status).toBe(422)
      expect(() => toolLeases().get(authority.leaseId)).toThrow("auth")
      evidence.push({ case: "callback-auth-scope-sequence", statuses: [401, 422, 200, 401, invalid.status] })
    } finally { toolLeases().revoke(authority.leaseId) }
  })

  it("rechecks disabled channel during callback and rejects an expired context", async () => {
    const opened = await open()
    const authority = toolLeases().issue(opened.result.session, { capability: opened.result.capability, allowedSalesChannelIds: [fixture.channels.main] }, "trace_disable")
    const channels = getContainer().resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
    await channels.updateSalesChannels(fixture.channels.main, { is_disabled: true })
    const response = await api.post("/internal/ai/v1/tools", { version: "ai-tool-v1", leaseId: authority.leaseId,
      traceId: "trace_disable", sequence: 1, tool: "catalog_get", arguments: { productIds: [fixture.products.shirt.id],
        trustedQuery: { terms: [], attributes: {}, maxBudget: null, productIds: [fixture.products.shirt.id], limit: 5 } } },
    { headers: { authorization: `Bearer ${process.env.AI_MEDUSA_TOOL_TOKEN}` }, validateStatus: () => true })
    expect(response.status).toBe(401)
    expect(() => toolLeases().get(authority.leaseId)).toThrow("auth")
    await channels.updateSalesChannels(fixture.channels.main, { is_disabled: false })
    const expired = { version: "python-medusa-v1" as const, authority: { leaseId: "expired", issuedAt: Date.now() - 1000, expiresAt: Date.now() - 1 },
      chat: { version: "python-chat-v1" as const, message: "clarify", traceId: "trace_expired", sales: sales(), state: { conditions: null, history: [] } } }
    await expect(callPython(expired, url, process.env.AI_SERVICE_TOKEN!)).rejects.toThrow("auth")
    evidence.push({ case: "stale-authority", disabledStatus: response.status })
  })

  it("cancels a slow Python HTTP request at the transport deadline", async () => {
    const now = Date.now()
    await expect(callPython({ version: "python-medusa-v1", authority: { leaseId: "slow", issuedAt: now, expiresAt: now + 100 },
      chat: { version: "python-chat-v1", message: "slow", traceId: "trace_slow", sales: sales(), state: { conditions: null, history: [] } } },
    url, process.env.AI_SERVICE_TOKEN!)).rejects.toThrow("timeout")
    evidence.push({ case: "HTTP-deadline", errorCode: "timeout" })
  })

  it("does not persist workflow inputs containing session or tool credentials", async () => {
    await turn("clarify")
    const workflows = getContainer().resolve<IWorkflowEngineService>(Modules.WORKFLOW_ENGINE)
    expect(await workflows.listWorkflowExecutions({ workflow_id: ["ai-python-turn-workflow", "ai-python-tools-workflow", "ai-read-session-workflow"] })).toHaveLength(0)
    evidence.push({ case: "workflow-no-secret-persistence", executions: 0 })
  })
} })
