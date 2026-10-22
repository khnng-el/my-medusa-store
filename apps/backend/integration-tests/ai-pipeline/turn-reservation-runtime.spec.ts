import { randomBytes } from "node:crypto"
import { spawn, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { resolve } from "node:path"
import { appendFileSync, writeFileSync } from "node:fs"
import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { adapterFixtures } from "./adapter-fixtures"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { pythonAiTurnWorkflow } from "../../src/workflows/ai-python-turn"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"
import { sha256 } from "../../src/lib/ai/python-bridge/checkpoint"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
const output = resolve(process.env.AI_PYTHON_TEST_EVIDENCE_DIR!)
jest.setTimeout(120000)
medusaIntegrationTestRunner({ dbName, inApp: true, testSuite: ({ api, getContainer }) => {
  let fixture: Awaited<ReturnType<typeof adapterFixtures>>, child: ChildProcess, url: string
  const cases: unknown[] = []
  const service = () => getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const open = () => createAiSessionWorkflow(getContainer()).run({ input: {
    sales: { regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" },
    allowedSalesChannelIds: [fixture.channels.main],
  } })
  const input = (opened: Awaited<ReturnType<typeof open>>) => ({ sessionId: opened.result.session.id,
    capability: opened.result.capability, allowedSalesChannelIds: [fixture.channels.main],
    requestId: "request_one", expectedRevision: 0, message: "clarify" })
  const run = (value: ReturnType<typeof input>) => pythonAiTurnWorkflow(getContainer()).run({ input: value })
  const credentials = (value: ReturnType<typeof input>) => ({ capability: value.capability, allowedSalesChannelIds: value.allowedSalesChannelIds })
  const control = async (mode?: string) => {
    const response = await fetch(`${url}/test/control`, { method: mode ? "POST" : "GET",
      headers: { authorization: `Bearer ${process.env.AI_SERVICE_TOKEN}`, "Content-Type": "application/json" },
      ...(mode ? { body: JSON.stringify({ mode }) } : {}) })
    expect(response.status).toBe(200)
    return await response.json() as { deliveries: number; models: number; completed: number; waiting: boolean }
  }
  const held = async (value: ReturnType<typeof input>) => {
    await control("hold")
    const pending = run(value).then((result) => ({ result }), (error: unknown) => ({ error }))
    for (let i = 0; i < 150; i++) {
      if ((await control()).waiting) { return { pending } }
      await new Promise((done) => setTimeout(done, 20))
    }
    throw new Error("TEST_RESPONSE_NOT_HELD")
  }
  const rows = (value: ReturnType<typeof input>) => service().listAiTurnExecutions({ conversation_id: value.sessionId })
  const noCommit = async (value: ReturnType<typeof input>) => {
    expect(await service().listAiMessages({ conversation_id: value.sessionId })).toHaveLength(0)
    expect((await service().loadSession(value.sessionId, credentials(value))).revision).toBe(0)
  }
  beforeAll(async () => {
    fixture = await adapterFixtures(getContainer())
    const port = await new Promise<number>((done) => {
      const socket = createServer()
      socket.listen(0, "127.0.0.1", () => { const address = socket.address() as { port: number }; socket.close(() => done(address.port)) })
    })
    url = `http://127.0.0.1:${port}`
    const token = randomBytes(32).toString("base64url"), toolToken = randomBytes(32).toString("base64url")
    process.env.AI_PYTHON_URL = url
    process.env.AI_SERVICE_TOKEN = token
    process.env.AI_MEDUSA_TOOL_TOKEN = toolToken
    const pythonRoot = resolve("../ai-service")
    child = spawn(resolve(pythonRoot, ".venv/bin/python"), ["-m", "uvicorn", "reservation_test_server:app", "--host", "127.0.0.1", "--port", String(port), "--no-access-log"], {
      cwd: pythonRoot, env: { PATH: process.env.PATH, PYTHONPATH: resolve(pythonRoot, "tests"),
        AI_SERVICE_TOKEN: token, AI_MEDUSA_TOOL_TOKEN: toolToken, AI_MEDUSA_TOOL_URL: api.defaults.baseURL,
        AI_TEST_TRACE_PATH: resolve(output, `reservation-traces-${dbName}.jsonl`),
        LANGSMITH_TRACING: "false", LANGCHAIN_TRACING_V2: "false", PYTHONUNBUFFERED: "1" }, stdio: ["ignore", "pipe", "pipe"],
    })
    for (const stream of [child.stdout, child.stderr]) { stream?.on("data", (data) => appendFileSync(resolve(output, `reservation-python-${dbName}.log`), data)) }
    for (let i = 0; i < 100; i++) {
      try { if ((await fetch(`${url}/readyz`)).ok) { break } } catch {}
      if (child.exitCode !== null) { throw new Error("PYTHON_TEST_PROCESS_EXITED") }
      await new Promise((done) => setTimeout(done, 50))
    }
    expect((await fetch(`${url}/readyz`)).status).toBe(200)
  })
  beforeEach(async () => { await control("normal") })
  afterEach(async () => { await control("release") })
  afterAll(async () => {
    if (child && child.exitCode === null && child.signalCode === null) {
      child.kill("SIGTERM")
      await new Promise<void>((done) => {
        const timer = setTimeout(() => { child.kill("SIGKILL"); done() }, 5000)
        child.once("exit", () => { clearTimeout(timer); done() })
      })
    }
    writeFileSync(resolve(output, `reservation-runtime-${dbName}.json`), JSON.stringify({
      level: "real-Medusa-PG-Uvicorn-scripted-model-fault-tests", dbName, ownedPythonPid: child?.pid,
      processStopped: child?.exitCode !== null || child?.signalCode !== null, cases,
    }, null, 2) + "\n")
    delete process.env.AI_PYTHON_URL
    delete process.env.AI_SERVICE_TOKEN
    delete process.env.AI_MEDUSA_TOOL_TOKEN
  })
  it("commits one durable charge and replays with Python unavailable", async () => {
    const value = input(await open()), result = await run(value)
    expect(await rows(value)).toHaveLength(1)
    expect((await rows(value))[0]).toMatchObject({ status: "committed", dispatch_count: 1 })
    const prior = process.env.AI_PYTHON_URL
    process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
    try { expect((await run(value)).result).toEqual({ ...result.result, replayed: true }) }
    finally { process.env.AI_PYTHON_URL = prior }
    expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
    cases.push({ case: "durable-commit-replay-no-new-provider" })
  })
  it("rejects simultaneous same or other requests and input drift before a second model call", async () => {
    const value = input(await open()), { pending } = await held(value)
    try {
      await expect(run(value)).rejects.toMatchObject({ code: "TURN_IN_FLIGHT" })
      await expect(run({ ...value, requestId: "other" })).rejects.toMatchObject({ code: "TURN_IN_FLIGHT" })
      await expect(run({ ...value, message: "changed" })).rejects.toMatchObject({ code: "SESSION_REQUEST_CONFLICT" })
      expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
      expect((await rows(value))[0]).toMatchObject({ status: "dispatching", dispatch_count: 1 })
      await noCommit(value)
    } finally { await control("release") }
    expect(await pending).toHaveProperty("result")
    cases.push({ case: "concurrent-requests-one-delivery-one-charge" })
  })
  it("does not rerun a stateless graph after its HTTP result is lost", async () => {
    const value = input(await open())
    await control("drop")
    await expect(run(value)).rejects.toMatchObject({ code: "network" })
    expect((await rows(value))[0]).toMatchObject({ status: "ambiguous", dispatch_count: 1 })
    await control("release")
    await expect(run(value)).rejects.toMatchObject({ code: "TURN_TERMINAL" })
    expect(await control()).toMatchObject({ deliveries: 1, models: 1, completed: 1 })
    await noCommit(value)
    cases.push({ case: "stateless-result-lost-no-redispatch" })
  })
  it("rolls back history on DB failure after Python completed and denies rerun", async () => {
    const value = input(await open()), module = service(), original = module.updateAiConversations.bind(module)
    const fault = jest.spyOn(module, "updateAiConversations").mockImplementationOnce(async (...args) => {
      await original(...args)
      throw new Error("test-only-DB-failure-after-model")
    })
    try { await expect(run(value)).rejects.toMatchObject({ message: "test-only-DB-failure-after-model" }) }
    finally { fault.mockRestore() }
    await noCommit(value)
    expect((await rows(value))[0]).toMatchObject({ status: "failed", dispatch_count: 1 })
    await expect(run(value)).rejects.toMatchObject({ code: "TURN_TERMINAL" })
    expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
    cases.push({ case: "DB-rollback-after-upstream-no-repeat" })
  })
  it("recovers a successful commit with lost acknowledgement from history", async () => {
    const value = input(await open()), module = service(), original = module.commitTurn.bind(module)
    const fault = jest.spyOn(module, "commitTurn").mockImplementationOnce(async (...args) => {
      await original(...args)
      throw new Error("test-only-commit-ACK-lost")
    })
    try { await expect(run(value)).rejects.toMatchObject({ message: "test-only-commit-ACK-lost" }) }
    finally { fault.mockRestore() }
    expect((await rows(value))[0]).toMatchObject({ status: "committed", dispatch_count: 1 })
    const prior = process.env.AI_PYTHON_URL
    process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
    try { expect((await run(value)).result).toMatchObject({ revision: 1, replayed: true }) }
    finally { process.env.AI_PYTHON_URL = prior }
    expect(await service().listAiMessages({ conversation_id: value.sessionId })).toHaveLength(2)
    expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
    cases.push({ case: "commit-ACK-lost-recovery-no-provider" })
  })
  it("rejects exhausted durable quota before Python receives another request", async () => {
    const opened = await open(), value = input(opened)
    for (let i = 0; i < 60; i++) {
      const reservation = await service().reservePythonTurn({ sessionId: value.sessionId, credentials: credentials(value),
        requestId: "charged_" + i, expectedRevision: 0, message: "clarify", contextDigest: "a".repeat(64),
        sessionDigest: sha256(opened.result.session), memoryDigest: null, native: false, traceId: "trace_quota" })
      await service().failPythonTurn({ sessionId: value.sessionId, credentials: credentials(value), reservation, code: "configuration" })
    }
    await expect(run(value)).rejects.toMatchObject({ code: "TURN_QUOTA" })
    expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
    expect(await service().listAiTurnExecutions({ conversation_id: value.sessionId }, { take: 100 })).toHaveLength(60)
    cases.push({ case: "quota-before-upstream" })
  })
  it("rejects a result when the original reservation deadline expires", async () => {
    const value = input(await open()), { pending } = await held(value)
    const [row] = await rows(value)
    expect(row).toBeDefined()
    await service().updateAiTurnExecutions({ id: row.id, deadline_at: new Date(Date.now() - 1) })
    await control("release")
    expect("error" in await pending).toBe(true)
    await noCommit(value)
    await expect(run(value)).rejects.toMatchObject({ code: "TURN_EXPIRED" })
    expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
    cases.push({ case: "original-reservation-deadline-no-renew" })
  })
  it("rejects an uncommitted result after authenticated session deletion", async () => {
    const value = input(await open()), { pending } = await held(value)
    await service().deleteAuthorizedSession({ sessionId: value.sessionId, credentials: credentials(value) })
    await control("release")
    expect("error" in await pending).toBe(true)
    expect(await rows(value)).toHaveLength(0)
    expect(await service().listAiMessages({ conversation_id: value.sessionId })).toHaveLength(0)
    await expect(run(value)).rejects.toMatchObject({ code: "SESSION_UNAUTHORIZED" })
    expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
    cases.push({ case: "delete-pending-no-resurrection" })
  })
  it("denies a result after server session context changes without revision advance", async () => {
    const value = input(await open()), { pending } = await held(value)
    await service().updateAiConversations({ id: value.sessionId, prompt_version: "prompt_changed" })
    await control("release")
    expect("error" in await pending).toBe(true)
    await noCommit(value)
    expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
    cases.push({ case: "context-drift-without-revision-denied" })
  })
  it("denies a tool callback with a stale durable fence before reading catalog", async () => {
    const opened = await open(), value = input(opened)
    const reservation = await service().reservePythonTurn({ sessionId: value.sessionId, credentials: credentials(value),
      requestId: value.requestId, expectedRevision: 0, message: value.message, contextDigest: "a".repeat(64),
      sessionDigest: sha256(opened.result.session), memoryDigest: null, native: false, traceId: "trace_callback" })
    await service().dispatchPythonTurn({ sessionId: value.sessionId, credentials: credentials(value), reservation })
    const leases = service().pythonToolLeases, authority = leases.issue(opened.result.session, credentials(value), "trace_callback")
    Object.assign(leases.get(authority.leaseId), { reservation })
    await service().updateAiTurnExecutions({ id: reservation.id, fence: reservation.fence + 1 })
    try {
      const response = await api.post("/internal/ai/v1/tools", { version: "ai-tool-v1", leaseId: authority.leaseId,
        traceId: "trace_callback", sequence: 1, tool: "catalog_search",
        arguments: { terms: ["ao"], attributes: {}, maxBudget: null, productIds: [], limit: 5 } },
      { headers: { authorization: `Bearer ${process.env.AI_MEDUSA_TOOL_TOKEN}` }, validateStatus: () => true })
      expect(response.status).toBe(401)
      expect(response.data).toEqual({ errorCode: "auth" })
      expect(() => leases.get(authority.leaseId)).toThrow()
    } finally { leases.revoke(authority.leaseId) }
    cases.push({ case: "callback-stale-durable-fence-denied" })
  })
} })
