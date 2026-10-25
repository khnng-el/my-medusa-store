import { randomBytes } from "node:crypto"
import { spawn, spawnSync, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { resolve, join } from "node:path"
import { appendFileSync, writeFileSync, readFileSync, mkdtempSync, rmSync, existsSync, unlinkSync } from "node:fs"
import { tmpdir, userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createApiKeysWorkflow, linkSalesChannelsToApiKeyWorkflow } from "@medusajs/medusa/core-flows"
import { adapterFixtures } from "./adapter-fixtures"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { deleteAiSessionWorkflow } from "../../src/workflows/ai-session-delete"
import { pythonAiTurnWorkflow } from "../../src/workflows/ai-python-turn"
import { issueExecution, checkpointFromEnv } from "../../src/lib/ai/python-bridge/checkpoint"
import { loadPolicySnapshot } from "../../src/lib/ai/python-bridge/policy-snapshot"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const username = userInfo().username,
  dbName = assertPipelineEnvironment(process.env, username)
const output = process.env.AI_PYTHON_TEST_EVIDENCE_DIR!
if (
  !output ||
  ![
    "2026-10-09-py04-t2",
    "2026-10-09-py04-t3",
    "2026-10-11-pl06-s1",
    "2026-10-11-pl06-s2",
    "2026-10-12-pl07-s1",
    "2026-10-13-pl08-s1", "2026-10-13-pl09-s1",
  ].some((phase) => {
    const root = resolve("../../docs/evidence/logs", phase)
    return resolve(output) === root || resolve(output).startsWith(root + "/")
  })
) {
  throw new Error("AI_TEST_EVIDENCE_REQUIRED")
}
const checkpointDb = `medusa_ai_checkpoint_test_${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}_${randomBytes(4).toString("hex")}`
if (!/^medusa_ai_checkpoint_test_\d{14}_[a-f0-9]{8}$/.test(checkpointDb)) {
  throw new Error("AI_TEST_TARGET_INVALID")
}
jest.setTimeout(120000)

medusaIntegrationTestRunner({
  dbName,
  inApp: true,
  testSuite: ({ api, getContainer }) => {
    let fixture: Awaited<ReturnType<typeof adapterFixtures>>, child: ChildProcess, url: string, port: number
    let dir: string,
      file: string,
      marker: string,
      created = false,
      runtimeVersion: string
    const ownedProcessIds: number[] = [],
      cases: unknown[] = [],
      original = new Map<string, string | undefined>()
    const pythonRoot = resolve("../ai-service"),
      python = resolve(pythonRoot, ".venv/bin/python")
    const configure = (key: string, value: string) => {
      original.set(key, process.env[key])
      process.env[key] = value
    }
    const sql = (statement: string, database = checkpointDb) => {
      if (!["postgres", checkpointDb].includes(database)) {
        throw new Error("AI_TEST_TARGET_INVALID")
      }
      const r = spawnSync(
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
          database,
          "-At",
          "-v",
          "ON_ERROR_STOP=1",
          "-c",
          statement,
        ],
        { env: { PATH: process.env.PATH, PGPASSWORD: "", PGCONNECT_TIMEOUT: "3" }, encoding: "utf8", timeout: 10000 },
      )
      if (r.status !== 0) {
        throw new Error("AI_CHECKPOINT_TEST_SQL_FAILED")
      }
      return r.stdout.trim()
    }
    const service = () => getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
    const sales = () => ({ regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" })
    const open = () =>
      createAiSessionWorkflow(getContainer()).run({
        input: { sales: sales(), allowedSalesChannelIds: [fixture.channels.main] },
      })
    const documents = () => ({
      version: "policy-snapshot-v1",
      scopes: [
        {
          salesChannelId: fixture.channels.main,
          locale: "vi",
          documents: [
            {
              sourceId: "policy_test",
              documentId: "returns",
              version: "v1",
              text: "Chính sách demo đổi trả: trong 14 ngày, giữ nhãn và hóa đơn.",
              demo: true,
            },
          ],
        },
      ],
    })
    const makeInput = (opened: Awaited<ReturnType<typeof open>>, message = "Đổi trả?") => ({
      sessionId: opened.result.session.id,
      capability: opened.result.capability,
      allowedSalesChannelIds: [fixture.channels.main],
      expectedRevision: 0,
      requestId: "checkpoint_request",
      message,
    })
    const turn = async (message = "Đổi trả?", opened?: Awaited<ReturnType<typeof open>>) => {
      const session = opened ?? (await open()),
        input = makeInput(session, message)
      const { result } = await pythonAiTurnWorkflow(getContainer()).run({ input })
      return { result, input, session }
    }
    const deletion = (opened: Awaited<ReturnType<typeof open>>) =>
      deleteAiSessionWorkflow(getContainer()).run({
        input: {
          sessionId: opened.result.session.id,
          capability: opened.result.capability,
          allowedSalesChannelIds: [fixture.channels.main],
        },
      })
    const environment = () =>
      Object.fromEntries(
        [
          "AI_PYTHON_CHECKPOINT_MODE",
          "AI_CHECKPOINT_AUTHORITY_KEY",
          "AI_CHECKPOINT_RUNTIME_VERSION",
          "AI_CHECKPOINT_DATABASE",
          "AI_CHECKPOINT_DB_USER",
          "AI_CHECKPOINT_DB_HOST",
          "AI_CHECKPOINT_DB_PORT",
          "AI_SERVICE_TOKEN",
          "AI_MEDUSA_TOOL_TOKEN",
          "AI_POLICY_DOCUMENTS",
          "AI_PROVIDER",
          "AI_MODEL",
          "AI_PYTHON_RETRIEVAL_MODE",
          "AI_PYTHON_VECTOR_THRESHOLD",
        ].map((key) => [key, process.env[key]]),
      )
    async function start() {
      child = spawn(
        python,
        ["-m", "uvicorn", "policy_test_server:app", "--host", "127.0.0.1", "--port", String(port), "--no-access-log"],
        {
          cwd: pythonRoot,
          env: {
            PATH: process.env.PATH,
            PYTHONPATH: resolve(pythonRoot, "tests"),
            ...environment(),
            AI_MEDUSA_TOOL_URL: api.defaults.baseURL,
            AI_PROVIDER: "deepseek",
            AI_MODEL: "deepseek-flash",
            DEEPSEEK_API_KEY: "ephemeral-HTTP-double-only",
            AI_TEST_POLICY_MARKER: marker,
            AI_TEST_SELF_URL: url,
            AI_TEST_TRACE_PATH: resolve(output, "checkpoint-provider-traces.jsonl"),
            LANGSMITH_TRACING: "false",
            LANGCHAIN_TRACING_V2: "false",
          },
          stdio: ["ignore", "pipe", "pipe"],
        },
      )
      if (child.pid) {
        ownedProcessIds.push(child.pid)
      }
      for (const stream of [child.stdout, child.stderr]) {
        stream?.on("data", (data) => appendFileSync(resolve(output, "checkpoint-python-process.log"), data))
      }
      for (let i = 0; i < 100; i++) {
        try {
          if ((await fetch(`${url}/healthz`)).ok) {
            return
          }
        } catch {}
        if (child.exitCode !== null) {
          throw new Error("AI_CHECKPOINT_PROCESS_EXITED")
        }
        await new Promise((done) => setTimeout(done, 30))
      }
      throw new Error("AI_CHECKPOINT_PROCESS_NOT_READY")
    }
    async function stop(signal: "SIGTERM" | "SIGKILL" = "SIGTERM") {
      if (child && child.exitCode === null && child.signalCode === null) {
        const stopped = new Promise<void>((done) => {
          const timer = setTimeout(() => {
            child.kill("SIGKILL")
            done()
          }, 3000)
          child.once("exit", () => {
            clearTimeout(timer)
            done()
          })
        })
        child.kill(signal)
        await stopped
      }
    }
    beforeAll(async () => {
      fixture = await adapterFixtures(getContainer())
      dir = mkdtempSync(join(tmpdir(), "medusa-py04-checkpoint-"))
      file = join(dir, "policies.json")
      marker = join(dir, "marker.txt")
      writeFileSync(file, JSON.stringify(documents()))
      port = await new Promise<number>((done) => {
        const socket = createServer()
        socket.listen(0, "127.0.0.1", () => {
          const address = socket.address() as { port: number }
          socket.close(() => done(address.port))
        })
      })
      url = `http://127.0.0.1:${port}`
      configure("AI_PROVIDER", "deepseek")
      configure("AI_MODEL", "deepseek-flash")
      configure("AI_PYTHON_RETRIEVAL_MODE", "bm25")
      configure("AI_PYTHON_VECTOR_THRESHOLD", "0.86")
      runtimeVersion = spawnSync(python, ["-m", "medusa_ai.checkpoints.cli", "fingerprint"], {
        cwd: pythonRoot,
        env: { PATH: process.env.PATH, ...environment() },
        encoding: "utf8",
        timeout: 10000,
      }).stdout.trim()
      expect(runtimeVersion).toMatch(/^py_rt_[a-f0-9]{64}$/)
      configure("AI_SERVICE_TOKEN", randomBytes(32).toString("base64url"))
      configure("AI_MEDUSA_TOOL_TOKEN", randomBytes(32).toString("base64url"))
      configure("AI_CHECKPOINT_AUTHORITY_KEY", randomBytes(32).toString("base64url"))
      configure("AI_CHECKPOINT_RUNTIME_VERSION", runtimeVersion)
      configure("AI_PYTHON_CHECKPOINT_MODE", "postgres")
      configure("AI_CHECKPOINT_DATABASE", checkpointDb)
      configure("AI_CHECKPOINT_DB_USER", username)
      configure("AI_CHECKPOINT_DB_HOST", "127.0.0.1")
      configure("AI_CHECKPOINT_DB_PORT", "5432")
      configure("AI_PYTHON_URL", url)
      configure("AI_POLICY_DOCUMENTS", file)
      expect(sql(`SELECT count(*) FROM pg_database WHERE datname='${checkpointDb}'`, "postgres")).toBe("0")
      sql(`CREATE DATABASE "${checkpointDb}"`, "postgres")
      created = true
      const migrated = spawnSync(python, ["-m", "medusa_ai.checkpoints.cli", "migrate"], {
        cwd: pythonRoot,
        env: { PATH: process.env.PATH, ...environment() },
        encoding: "utf8",
        timeout: 10000,
      })
      appendFileSync(resolve(output, "checkpoint-cli-migration.log"), migrated.stdout + migrated.stderr)
      expect(migrated.status).toBe(0)
      await start()
      const ready = await fetch(`${url}/readyz`)
      expect(ready.status).toBe(200)
      cases.push({ case: "native-production-readiness", result: await ready.json() })
    })
    beforeEach(() => {
      writeFileSync(file, JSON.stringify(documents()))
      if (existsSync(marker)) {
        unlinkSync(marker)
      }
    })
    afterAll(async () => {
      await stop()
      const stopped = !child || child.exitCode !== null || child.signalCode !== null
      if (created) {
        sql(`DROP DATABASE "${checkpointDb}" WITH (FORCE)`, "postgres")
      }
      const report =
        JSON.stringify(
          {
            level: "Medusa-PGtest-own-checkpoint-PG-Uvicorn-provider-HTTP-double",
            dbName,
            checkpointDb,
            checkpointCleaned:
              sql(`SELECT count(*) FROM pg_database WHERE datname='${checkpointDb}'`, "postgres") === "0",
            runtimeVersion,
            ownedProcessIds,
            processStopped: stopped,
            cases,
          },
          null,
          2,
        ) + "\n"
      writeFileSync(resolve(output, "checkpoint-service-results.json"), report)
      writeFileSync(resolve(output, `checkpoint-service-${checkpointDb}.json`), report)
      for (const [key, value] of original) {
        if (value === undefined) {
          delete process.env[key]
        } else {
          process.env[key] = value
        }
      }
      if (dir) {
        rmSync(dir, { recursive: true, force: true })
      }
    })

    it.each(["clarify", "product", "Đổi trả?", "combined"])(
      "commits %s with native checkpoints and signed receipt; replay bypasses Python",
      async (message) => {
        const run = await turn(message)
        expect(run.result.revision).toBe(1)
        expect(sql("SELECT count(*) FROM ai_checkpoint.checkpoints")).not.toBe("0")
        expect(run.result.result.usage.modelCalls).toBeLessThanOrEqual(4)
        const prior = process.env.AI_PYTHON_URL
        process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
        try {
          expect((await pythonAiTurnWorkflow(getContainer()).run({ input: run.input })).result).toEqual({
            ...run.result,
            replayed: true,
          })
        } finally {
          process.env.AI_PYTHON_URL = prior
        }
        expect(await service().listAiMessages({ conversation_id: run.input.sessionId })).toHaveLength(2)
        cases.push({ case: `native-${message}-commit-replay`, usage: run.result.result.usage })
      },
    )

    it.each([
      { mode: "block-support", blocked: "blocked-support", priorTools: 0, finalTools: 1 },
      { mode: "block-attest", blocked: "blocked-attest", priorTools: 1, finalTools: 2 },
    ])(
      "kills Python at $mode and resumes the native cursor under the original budget",
      async ({ mode, blocked, priorTools, finalTools }) => {
        const opened = await open(),
          input = makeInput(opened)
        writeFileSync(marker, mode)
        const interrupted = pythonAiTurnWorkflow(getContainer())
          .run({ input })
          .then(
            () => ({ failed: false }),
            () => ({ failed: true }),
          )
        for (let i = 0; i < 150 && readFileSync(marker, "utf8") !== blocked; i++) {
          await new Promise((done) => setTimeout(done, 20))
        }
        expect(readFileSync(marker, "utf8")).toBe(blocked)
        const [medusaBefore] = await service().listAiTurnExecutions({ conversation_id: input.sessionId })
        expect(medusaBefore).toMatchObject({ status: "dispatching", fence: 1, dispatch_count: 1 })
        await expect(
          pythonAiTurnWorkflow(getContainer()).run({ input: { ...input, requestId: "concurrent" } }),
        ).rejects.toMatchObject({ message: expect.any(String) })
        const before = sql(
          "SELECT id||','||thread_id||','||started_at||','||deadline_at||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1",
        )
        expect(before).toContain('"modelCalls": 2')
        expect(before).toContain(`"toolCalls": ${priorTools}`)
        await stop("SIGKILL")
        expect((await interrupted).failed).toBe(true)
        expect((await service().retrieveAiTurnExecution(medusaBefore.id)).status).toBe("recoverable")
        unlinkSync(marker)
        await new Promise((done) => setTimeout(done, 2100))
        await start()
        const resumed = (await pythonAiTurnWorkflow(getContainer()).run({ input })).result
        expect(resumed.result.usage).toMatchObject({
          modelCalls: 4,
          toolCalls: finalTools,
          retries: 0,
          inputTokens: null,
          outputTokens: null,
        })
        expect(resumed.result.reply).toContain("trong 14 ngày")
        const after = sql(
          "SELECT id||','||thread_id||','||started_at||','||deadline_at||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1",
        )
        expect(after.split(",").slice(0, 4)).toEqual(before.split(",").slice(0, 4))
        const medusaAfter = await service().retrieveAiTurnExecution(medusaBefore.id)
        expect(medusaAfter).toMatchObject({ status: "committed", fence: 2, dispatch_count: 2 })
        expect(new Date(medusaAfter.started_at).getTime()).toBe(new Date(medusaBefore.started_at).getTime())
        expect(new Date(medusaAfter.deadline_at).getTime()).toBe(new Date(medusaBefore.deadline_at).getTime())
        expect(await service().listAiTurnExecutions({ conversation_id: input.sessionId })).toHaveLength(1)
        cases.push({
          case: `SIGKILL-${mode}-same-run-thread-start-deadline-receipt-delta`,
          before,
          after,
          usage: resumed.result.usage,
          medusa: {
            chargeCount: 1,
            dispatchCount: medusaAfter.dispatch_count,
            fence: medusaAfter.fence,
            originalStartedAt: new Date(medusaBefore.started_at).getTime(),
            originalDeadlineAt: new Date(medusaBefore.deadline_at).getTime(),
          },
        })
      },
    )

    it("serves native public turns with receipt validation then authenticated replay", async () => {
      const opened = await open(),
        value = makeInput(opened, "combined"),
        container = getContainer()
      const { result: keys } = await createApiKeysWorkflow(container).run({
        input: { api_keys: [{ title: "native-public", type: "publishable", created_by: "" }] },
      })
      await linkSalesChannelsToApiKeyWorkflow(container).run({
        input: { id: keys[0].id, add: [fixture.channels.main] },
      })
      const post = () =>
        api.post(
          `/store/ai/sessions/${value.sessionId}/turns`,
          {
            requestId: value.requestId,
            expectedRevision: value.expectedRevision,
            message: value.message,
          },
          {
            headers: { "x-publishable-api-key": keys[0].token, "x-ai-session-capability": value.capability },
            validateStatus: () => true,
          },
        )
      const result = await post()
      expect(result.status).toBe(200)
      expect(result.data).toMatchObject({ revision: 1, replayed: false })
      expect(result.data.result.usage.modelCalls).toBeLessThanOrEqual(4)
      expect(result.data.result.citations.length).toBeGreaterThan(0)
      expect(Object.keys(result.data.result).sort()).toEqual(["citations", "productIds", "reply", "steps", "traceId", "usage"])
      expect(result.data.result.steps.every((s: object) => Object.keys(s).sort().join() === "agent,kind,ms,name,status")).toBe(true)
      expect(sql("SELECT count(*) FROM ai_checkpoint.checkpoints")).not.toBe("0")
      const prior = process.env.AI_PYTHON_URL
      process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
      try {
        expect((await post()).data).toEqual({ ...result.data, replayed: true })
      } finally {
        process.env.AI_PYTHON_URL = prior
      }
      cases.push({ case: "public-native-signed-receipt-safe-projection-replay", usage: result.data.result.usage })
    })
    it("retries the same public request after Python SIGKILL with original native budget and deadline", async () => {
      const opened = await open(),
        value = makeInput(opened),
        container = getContainer()
      const { result: keys } = await createApiKeysWorkflow(container).run({
        input: { api_keys: [{ title: "native-public-resume", type: "publishable", created_by: "" }] },
      })
      await linkSalesChannelsToApiKeyWorkflow(container).run({
        input: { id: keys[0].id, add: [fixture.channels.main] },
      })
      const post = () =>
        api.post(
          `/store/ai/sessions/${value.sessionId}/turns`,
          {
            requestId: value.requestId,
            expectedRevision: value.expectedRevision,
            message: value.message,
          },
          {
            headers: { "x-publishable-api-key": keys[0].token, "x-ai-session-capability": value.capability },
            validateStatus: () => true,
          },
        )
      writeFileSync(marker, "block-support")
      const pending = post()
      for (let i = 0; i < 150 && readFileSync(marker, "utf8") !== "blocked-support"; i++) {
        await new Promise((done) => setTimeout(done, 20))
      }
      expect(readFileSync(marker, "utf8")).toBe("blocked-support")
      const [medusaBefore] = await service().listAiTurnExecutions({ conversation_id: value.sessionId })
      const before = sql(
        "SELECT id||','||thread_id||','||started_at||','||deadline_at||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1",
      )
      await stop("SIGKILL")
      const lost = await pending
      expect(lost.status).toBe(502)
      expect(lost.data).toEqual({ code: "network", retryable: true })
      expect((await service().retrieveAiTurnExecution(medusaBefore.id)).status).toBe("recoverable")
      unlinkSync(marker)
      await new Promise((done) => setTimeout(done, 2100))
      await start()
      const resumed = await post()
      expect(resumed.status).toBe(200)
      expect(resumed.data.result.usage).toMatchObject({ modelCalls: 4, toolCalls: 1, retries: 0 })
      const after = sql(
        "SELECT id||','||thread_id||','||started_at||','||deadline_at||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1",
      )
      expect(after.split(",").slice(0, 4)).toEqual(before.split(",").slice(0, 4))
      const row = await service().retrieveAiTurnExecution(medusaBefore.id)
      expect(row).toMatchObject({ status: "committed", dispatch_count: 2, fence: 2 })
      expect(new Date(row.deadline_at).getTime()).toBe(new Date(medusaBefore.deadline_at).getTime())
      expect(await service().listAiTurnExecutions({ conversation_id: value.sessionId })).toHaveLength(1)
      expect((await post()).data).toMatchObject({ replayed: true, revision: 1 })
      cases.push({
        case: "public-SIGKILL-native-original-budget-receipt-deadline",
        before,
        after,
        usage: resumed.data.result.usage,
      })
    })

    async function control(opened: Awaited<ReturnType<typeof open>>) {
      const session = opened.result.session,
        policy = await loadPolicySnapshot(file, fixture.channels.main)
      const leases = service().pythonToolLeases
      const authority = leases.issue(
        session,
        { capability: opened.result.capability, allowedSalesChannelIds: [fixture.channels.main] },
        "control_trace",
        policy,
      )
      const execution = issueExecution({
        session,
        authority,
        chat: {
          version: "python-chat-v1",
          traceId: "control_trace",
          message: "Đổi trả?",
          sales: session.sales,
          state: session.state,
        },
        requestId: "control_request",
        policyGeneration: policy.generation,
        ...checkpointFromEnv()!,
      })
      leases.get(authority.leaseId).execution = execution
      const post = (body = execution, auth = true) =>
        api.post("/internal/ai/v1/execution-authority", body, {
          headers: auth ? { authorization: `Bearer ${process.env.AI_MEDUSA_TOOL_TOKEN}` } : {},
          validateStatus: () => true,
        })
      return { execution, authority, leases, post }
    }
    it("authenticates control before body and refuses intent/scope tamper without spending a tool sequence", async () => {
      const c = await control(await open())
      try {
        expect((await c.post(c.execution, false)).status).toBe(401)
        expect((await c.post()).status).toBe(200)
        expect(c.leases.get(c.authority.leaseId).sequence).toBe(0)
        expect(
          (await c.post({ ...c.execution, intent: { ...c.execution.intent, requestKey: "f".repeat(64) } })).status,
        ).toBe(401)
      } finally {
        c.leases.revoke(c.authority.leaseId)
      }
      cases.push({ case: "control-auth-seal-sequence-zero" })
    })
    it.each(["revision", "expiry", "capability", "channel", "sales", "configuration", "policy", "delete"])(
      "fresh authorization denies %s changes before a checkpoint opens",
      async (change) => {
        const opened = await open(),
          c = await control(opened),
          id = opened.result.session.id
        if (change === "revision") {
          await service().updateAiConversations({ id, revision: 1 })
        }
        if (change === "expiry") {
          await service().updateAiConversations({ id, expires_at: new Date(Date.now() - 1) })
        }
        if (change === "capability") {
          c.leases.get(c.authority.leaseId).credentials.capability = "wrong"
        }
        if (change === "channel") {
          c.leases.get(c.authority.leaseId).credentials.allowedSalesChannelIds = []
        }
        if (change === "sales") {
          await service().updateAiConversations({ id, sales: { ...sales(), regionId: fixture.regions.other } })
        }
        if (change === "configuration") {
          await service().updateAiConversations({ id, prompt_version: "changed" })
        }
        if (change === "policy") {
          const changed = documents()
          changed.scopes[0].documents[0].version = "v2"
          writeFileSync(file, JSON.stringify(changed))
        }
        if (change === "delete") {
          await service().deleteAiConversations(id)
        }
        expect((await c.post()).status).toBe(401)
        expect(() => c.leases.get(c.authority.leaseId)).toThrow("auth")
        cases.push({ case: `fresh-${change}-denied` })
      },
    )
    it("refuses changed input/runtime/schema and expired original run without resetting counters", async () => {
      const opened = await open()
      await expect(turn("provider-auth-failure", opened)).rejects.toMatchObject({ message: expect.any(String) })
      const before = sql("SELECT id||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1")
      await expect(turn("Đổi trả?", opened)).rejects.toMatchObject({ message: expect.any(String) })
      expect(sql("SELECT id||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1")).toBe(before)
      const prior = process.env.AI_CHECKPOINT_RUNTIME_VERSION
      process.env.AI_CHECKPOINT_RUNTIME_VERSION = "py_rt_" + "f".repeat(64)
      try {
        await expect(turn("Đổi trả?")).rejects.toMatchObject({ message: expect.any(String) })
      } finally {
        process.env.AI_CHECKPOINT_RUNTIME_VERSION = prior
      }
      sql("UPDATE ai_checkpoint.schema_version SET version=999")
      try {
        expect((await fetch(`${url}/readyz`)).status).toBe(503)
        await expect(turn()).rejects.toMatchObject({ message: expect.any(String) })
      } finally {
        sql("UPDATE ai_checkpoint.schema_version SET version=2")
      }
      sql("UPDATE ai_checkpoint.runs SET deadline_at=1 WHERE status='active'")
      await expect(turn("provider-auth-failure", opened)).rejects.toMatchObject({ message: expect.any(String) })
      expect(sql("SELECT id||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1")).toBe(before)
      cases.push({ case: "input-runtime-schema-original-deadline-denied-no-reset" })
    })
    it("checks session deletion permission again inside the module transaction", async () => {
      const opened = await open()
      expect(typeof service().deleteAuthorizedSession).toBe("function")
      await expect(
        service().deleteAuthorizedSession({
          sessionId: opened.result.session.id,
          credentials: { capability: "wrong", allowedSalesChannelIds: [fixture.channels.main] },
        }),
      ).rejects.toMatchObject({ code: "SESSION_UNAUTHORIZED" })
      expect(
        (await service().loadSession(opened.result.session.id, { capability: opened.result.capability })).revision,
      ).toBe(0)
      cases.push({ case: "atomic-delete-authority" })
    })
    it("deletes scoped native checkpoints and rejects further use of the Medusa session", async () => {
      const run = await turn(),
        thread = sql("SELECT id FROM ai_checkpoint.threads ORDER BY expires_at DESC LIMIT 1")
      expect((await deletion(run.session)).result).toEqual({ deleted: true, checkpointCleanup: "deleted" })
      expect(sql(`SELECT count(*) FROM ai_checkpoint.threads WHERE id='${thread}'`)).toBe("0")
      await expect(service().loadSession(run.input.sessionId, { capability: run.input.capability })).rejects.toThrow()
      await expect(pythonAiTurnWorkflow(getContainer()).run({ input: run.input })).rejects.toMatchObject({
        message: expect.any(String),
      })
      cases.push({ case: "scoped-deletion-cascade-authoritative-refusal" })
    })
    it("keeps authoritative deletion when Python cleanup is unavailable and reports pending", async () => {
      const opened = await open(),
        c = await control(opened),
        prior = process.env.AI_PYTHON_URL
      process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
      try {
        expect((await deletion(opened)).result).toEqual({ deleted: true, checkpointCleanup: "pending" })
      } finally {
        process.env.AI_PYTHON_URL = prior
      }
      expect((await c.post()).status).toBe(401)
      cases.push({ case: "cleanup-pending-cannot-resume" })
    })
    it("does not commit forged or stale policy evidence", async () => {
      for (const mode of ["forged", "stale"]) {
        writeFileSync(file, JSON.stringify(documents()))
        writeFileSync(marker, mode)
        const opened = await open()
        await expect(turn("Đổi trả?", opened)).rejects.toMatchObject({ message: expect.any(String) })
        expect(
          (await service().loadSession(opened.result.session.id, { capability: opened.result.capability })).revision,
        ).toBe(0)
      }
      cases.push({ case: "native-forged-stale-policy-denied" })
    })
  },
})
