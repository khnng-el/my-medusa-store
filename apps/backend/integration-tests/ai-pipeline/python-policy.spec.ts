import { randomBytes } from "node:crypto"
import { spawn, spawnSync, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { resolve, join } from "node:path"
import { appendFileSync, writeFileSync, mkdtempSync, rmSync, existsSync, unlinkSync } from "node:fs"
import { tmpdir, userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { adapterFixtures } from "./adapter-fixtures"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { pythonAiTurnWorkflow } from "../../src/workflows/ai-python-turn"
import { loadPolicySnapshot } from "../../src/lib/ai/python-bridge/policy-snapshot"
import { vectorFromEnv } from "../../src/lib/ai/python-bridge/vector-authority"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
jest.setTimeout(120000)

medusaIntegrationTestRunner({ dbName, inApp: true, testSuite: ({ api, getContainer }) => {
  let fixture: Awaited<ReturnType<typeof adapterFixtures>>
  let child: ChildProcess, url: string, file: string, marker: string, dir: string
  const evidence: unknown[] = []
  const output = process.env.AI_PYTHON_TEST_EVIDENCE_DIR ?? resolve("../../docs/evidence/logs/2026-10-07-py03-s1")
  const vectorMode = process.env.AI_PYTHON_RETRIEVAL_MODE === "vector"
  const original = new Map<string, string | undefined>()
  const configure = (key: string, value: string) => { original.set(key, process.env[key]); process.env[key] = value }
  const service = () => getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const sales = () => ({ regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" })
  const open = () => createAiSessionWorkflow(getContainer()).run({ input: { sales: sales(), allowedSalesChannelIds: [fixture.channels.main] } })
  const documents = () => ({ version: "policy-snapshot-v1", scopes: [{ salesChannelId: fixture.channels.main, locale: "vi", documents: [{
    sourceId: "policy_test", documentId: "returns", version: "v1", text: "Chính sách demo đổi trả: trong 14 ngày, giữ nhãn và hóa đơn.", demo: true,
  }] }, { salesChannelId: fixture.channels.other, locale: "vi", documents: [{ sourceId: "foreign_policy", documentId: "returns", version: "v1",
    text: "Đổi trả nội bộ kênh khác trong 99 ngày.", demo: true }] }] })
  const turn = async (message: string, opened?: Awaited<ReturnType<typeof open>>) => {
    const session = opened ?? await open()
    const input = { sessionId: session.result.session.id, capability: session.result.capability,
      allowedSalesChannelIds: [fixture.channels.main], expectedRevision: 0, requestId: "policy_request", message }
    const { result } = await pythonAiTurnWorkflow(getContainer()).run({ input })
    return { result, input }
  }
  beforeAll(async () => {
    fixture = await adapterFixtures(getContainer())
    dir = mkdtempSync(join(tmpdir(), "medusa-py03-policy-"))
    file = join(dir, "policies.json"); marker = join(dir, "marker.txt")
    writeFileSync(file, JSON.stringify(documents()))
    const port = await new Promise<number>((done) => {
      const socket = createServer()
      socket.listen(0, "127.0.0.1", () => { const address = socket.address() as { port: number }; socket.close(() => done(address.port)) })
    })
    url = `http://127.0.0.1:${port}`
    const token = randomBytes(32).toString("base64url"), toolToken = randomBytes(32).toString("base64url")
    configure("AI_SERVICE_TOKEN", token); configure("AI_MEDUSA_TOOL_TOKEN", toolToken)
    configure("AI_PYTHON_URL", url); configure("AI_POLICY_DOCUMENTS", file)
    const pythonRoot = resolve("../ai-service")
    if (vectorMode) {
      for (const scope of documents().scopes) {
        const ingestion = spawnSync(resolve(pythonRoot, ".venv/bin/python"), ["-m", "medusa_ai.knowledge.cli", "ingest",
          "--policy", file, "--channel", scope.salesChannelId, "--apply"], { cwd: pythonRoot, env: process.env, encoding: "utf8", timeout: 60000 })
        appendFileSync(resolve(output, "vector-policy-ingestion.log"), ingestion.stdout + ingestion.stderr)
        expect(ingestion.status).toBe(0)
      }
    }
    child = spawn(resolve(pythonRoot, ".venv/bin/python"), ["-m", "uvicorn", "policy_test_server:app", "--host", "127.0.0.1", "--port", String(port), "--no-access-log"], {
      cwd: pythonRoot, env: { PATH: process.env.PATH, PYTHONPATH: resolve(pythonRoot, "tests"),
        AI_SERVICE_TOKEN: token, AI_MEDUSA_TOOL_TOKEN: toolToken, AI_MEDUSA_TOOL_URL: api.defaults.baseURL,
        AI_PROVIDER: "deepseek", AI_MODEL: "deepseek-flash", DEEPSEEK_API_KEY: "ephemeral-HTTP-double-only",
        AI_POLICY_DOCUMENTS: file, AI_TEST_POLICY_MARKER: marker, AI_TEST_SELF_URL: url,
        ...(vectorMode ? Object.fromEntries(["AI_PYTHON_RETRIEVAL_MODE", "AI_PYTHON_QDRANT_URL", "AI_PYTHON_QDRANT_COLLECTION",
          "AI_PYTHON_KNOWLEDGE_LOCK_ROOT", "AI_PYTHON_E5_CACHE"].map((key) => [key, process.env[key]])) : {}),
        AI_TEST_TRACE_PATH: resolve(output, "provider-http-traces.jsonl"), LANGSMITH_TRACING: "false", LANGCHAIN_TRACING_V2: "false" },
      stdio: ["ignore", "pipe", "pipe"],
    })
    for (const stream of [child.stdout, child.stderr]) { stream?.on("data", (data) => appendFileSync(resolve(output, "python-policy-process.log"), data)) }
    let ready = false
    for (let i = 0; i < 100; i++) {
      try { if ((await fetch(`${url}/healthz`)).ok) { ready = true; break } } catch {}
      if (child.exitCode !== null) { throw new Error("PYTHON_POLICY_PROCESS_EXITED") }
      await new Promise((done) => setTimeout(done, 50))
    }
    expect(ready).toBe(true)
    const readiness = await fetch(`${url}/readyz`)
    expect(readiness.status).toBe(200)
    evidence.push({ case: "production-readiness", result: await readiness.json() })
  })
  afterEach(() => { if (marker && existsSync(marker)) { unlinkSync(marker) } })
  afterAll(async () => {
    if (child && child.exitCode === null) {
      child.kill("SIGTERM")
      await new Promise<void>((done) => {
        const timer = setTimeout(() => { child.kill("SIGKILL"); done() }, 5000)
        child.once("exit", () => { clearTimeout(timer); done() })
      })
    }
    writeFileSync(resolve(output, "policy-service-results.json"), JSON.stringify({ level: vectorMode ? "Medusa-PGtest-Uvicorn-real-E5-Qdrant-provider-HTTP-double" : "Medusa-PGtest-Uvicorn-provider-HTTP-double",
      dbName, processStopped: !!child && (child.exitCode !== null || child.signalCode !== null), cases: evidence }, null, 2) + "\n")
    for (const [key, value] of original) { if (value === undefined) { delete process.env[key] } else { process.env[key] = value } }
    if (dir) { rmSync(dir, { recursive: true, force: true }) }
  })

  it("commits scoped policy citations, source text and history; replay bypasses Python", async () => {
    const run = await turn("policy")
    expect(run.result.result.citations).toHaveLength(1)
    expect(run.result.result.citations[0]).toMatchObject({ sourceId: "policy_test", version: "v1" })
    expect(run.result.result.reply).toContain("trong 14 ngày, giữ nhãn và hóa đơn")
    expect(run.result.result.reply).not.toContain("99 ngày")
    expect(run.result.result.usage).toMatchObject({ modelCalls: 3, toolCalls: 1, inputTokens: 9, outputTokens: 15 })
    const previous = process.env.AI_PYTHON_URL
    process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
    try {
      const replay = await pythonAiTurnWorkflow(getContainer()).run({ input: run.input })
      expect(replay.result).toEqual({ ...run.result, replayed: true })
    } finally { process.env.AI_PYTHON_URL = previous }
    expect(await service().listAiMessages({ conversation_id: run.input.sessionId })).toHaveLength(2)
    evidence.push({ case: "policy-scoped-commit-replay", result: run.result })
  })

  it("commits combined Product/Support/Advisor with real commerce and policy evidence", async () => {
    const run = await turn("combined")
    expect(run.result.result.productIds).toEqual([fixture.products.shirt.id])
    expect(run.result.result.reply).toContain("500000 VND")
    expect(run.result.result.reply).toContain("trong 14 ngày")
    expect(run.result.result.citations).toHaveLength(1)
    expect(run.result.result.usage).toMatchObject({ modelCalls: 4, toolCalls: 3, retries: 0 })
    evidence.push({ case: "combined-commerce-policy", result: run.result })
  })

  it("attests empty retrieval and commits no-source without fabricated citation", async () => {
    const run = await turn("no-source")
    expect(run.result.result.citations).toEqual([])
    expect(run.result.result.usage).toMatchObject({ modelCalls: 2, toolCalls: 1 })
    expect(run.result.result.reply).toContain("Chưa có nguồn")
    evidence.push({ case: "no-source", result: run.result })
  })

  it("rejects a forged version at Python grounding without changing session", async () => {
    writeFileSync(marker, "forged")
    const opened = await open()
    await expect(turn("policy", opened)).rejects.toMatchObject({ message: expect.any(String) })
    expect((await service().loadSession(opened.result.session.id, { capability: opened.result.capability })).revision).toBe(0)
    expect(await service().listAiMessages()).toHaveLength(0)
    evidence.push({ case: "forged-citation", committed: false })
  })

  it("fails provider authentication safely and preserves uncommitted state", async () => {
    const opened = await open()
    await expect(turn("provider-auth-failure", opened)).rejects.toMatchObject({ message: expect.any(String) })
    expect((await service().loadSession(opened.result.session.id, { capability: opened.result.capability })).revision).toBe(0)
    expect(await service().listAiMessages()).toHaveLength(0)
    evidence.push({ case: "provider-auth-failure", committed: false })
  })

  it("uses the same model/retry budget for an HTTP 429 recovery", async () => {
    const run = await turn("rate-limit")
    expect(run.result.result.usage).toMatchObject({ modelCalls: 4, toolCalls: 1, retries: 1, inputTokens: null, outputTokens: null })
    evidence.push({ case: "provider-429-shared-budget", result: run.result })
  })

  it("denies callback generation/IDs/text tampering and revokes the lease", async () => {
    const opened = await open()
    const snapshot = await loadPolicySnapshot(file, fixture.channels.main)
    const leases = service().pythonToolLeases
    const authority = leases.issue(opened.result.session, { capability: opened.result.capability, allowedSalesChannelIds: [fixture.channels.main] }, "trace_policy", snapshot)
    const payload = { version: "ai-tool-v1", leaseId: authority.leaseId, traceId: "trace_policy", sequence: 1,
      tool: "knowledge_attest", arguments: { generation: snapshot.generation, passageIds: [snapshot.passages[0].passageId] } }
    const post = (body: unknown) => api.post("/internal/ai/v1/tools", body, {
      headers: { authorization: `Bearer ${process.env.AI_MEDUSA_TOOL_TOKEN}` }, validateStatus: () => true })
    try {
      expect((await post({ ...payload, arguments: { ...payload.arguments, text: "injected" } })).status).toBe(422)
      expect((await post({ ...payload, arguments: { ...payload.arguments, passageIds: ["foreign"] } })).status).toBe(422)
      expect(() => leases.get(authority.leaseId)).toThrow("auth")
    } finally { leases.revoke(authority.leaseId) }
    evidence.push({ case: "callback-tampering", committed: false })
  })

  it("rejects a policy update after retrieval and before commit", async () => {
    writeFileSync(marker, "stale")
    const opened = await open()
    await expect(turn("policy", opened)).rejects.toMatchObject({ message: expect.any(String) })
    expect((await service().loadSession(opened.result.session.id, { capability: opened.result.capability })).revision).toBe(0)
    expect(await service().listAiMessages()).toHaveLength(0)
    evidence.push({ case: "policy-stale-before-commit", committed: false })
  })

  if (vectorMode) {
    it("denies a turn while its scope writer lock is held", async () => {
      writeFileSync(file, JSON.stringify(documents()))
      const configured = vectorFromEnv()!
      const opened = await open()
      await configured.vector.withLock({ salesChannelId: fixture.channels.main, locale: "vi" }, async () => {
        await expect(turn("policy", opened)).rejects.toMatchObject({ message: expect.any(String) })
      })
      expect((await service().loadSession(opened.result.session.id, { capability: opened.result.capability })).revision).toBe(0)
      expect(await service().listAiMessages()).toHaveLength(0)
      evidence.push({ case: "writer-lock-contention", committed: false })
    })

    it("denies vector attestation with missing index generation", async () => {
      const opened = await open()
      const policy = await loadPolicySnapshot(file, fixture.channels.main)
      const configured = vectorFromEnv()!
      const manifest = await configured.vector.assertFresh(policy)
      const pin = { mode: configured.mode, indexGeneration: manifest.generation, policyGeneration: manifest.policyGeneration, modelId: manifest.modelId }
      const leases = service().pythonToolLeases
      const authority = leases.issue(opened.result.session, { capability: opened.result.capability, allowedSalesChannelIds: [fixture.channels.main] }, "vector_pin", policy, pin)
      const response = await api.post("/internal/ai/v1/tools", { version: "ai-tool-v1", leaseId: authority.leaseId,
        traceId: "vector_pin", sequence: 1, tool: "knowledge_attest", arguments: { generation: policy.generation, passageIds: [] } },
      { headers: { authorization: `Bearer ${process.env.AI_MEDUSA_TOOL_TOKEN}` }, validateStatus: () => true })
      expect(response.status).toBe(422)
      expect(() => leases.get(authority.leaseId)).toThrow("auth")
      evidence.push({ case: "vector-pin-missing", committed: false })
    })
  }
} })
