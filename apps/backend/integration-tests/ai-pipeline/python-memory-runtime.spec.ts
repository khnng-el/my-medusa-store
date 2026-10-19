import { randomBytes } from "node:crypto"
import { spawn, spawnSync, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { resolve, join } from "node:path"
import { appendFileSync, writeFileSync, readFileSync, mkdtempSync, rmSync, existsSync, unlinkSync } from "node:fs"
import { tmpdir, userInfo } from "node:os"
import { ICustomerModuleService, ISalesChannelModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, generateJwtToken, Modules } from "@medusajs/framework/utils"
import { sha256 } from "../../src/lib/ai/python-bridge/checkpoint"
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
  !["2026-10-09-py04-t3", "2026-10-11-pl06-s1", "2026-10-11-pl06-s2", "2026-10-12-pl07-s1", "2026-10-13-pl08-s1", "2026-10-13-pl09-s1"].some(
    (phase) => {
      const root = resolve("../../docs/evidence/logs", phase)
      return resolve(output) === root || resolve(output).startsWith(root + "/")
    },
  )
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
    let customerId: string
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
      if (!original.has(key)) {
        original.set(key, process.env[key])
      }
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
    const open = (customer = customerId) =>
      createAiSessionWorkflow(getContainer()).run({
        input: {
          sales: sales(),
          allowedSalesChannelIds: [fixture.channels.main],
          ...(customer ? { customerId: customer } : {}),
        },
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
      customerId,
      capability: opened.result.capability,
      allowedSalesChannelIds: [fixture.channels.main],
      expectedRevision: 0,
      requestId: "memory-runtime_request",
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
          customerId,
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
          "AI_PYTHON_MEMORY_MODE",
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
            AI_TEST_MEMORY_EVIDENCE: "1",
            AI_TEST_POLICY_MARKER: marker,
            AI_TEST_SELF_URL: url,
            AI_TEST_TRACE_PATH: resolve(output, "memory-runtime-provider-traces.jsonl"),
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
        stream?.on("data", (data) => appendFileSync(resolve(output, "memory-runtime-python-process.log"), data))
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
      customerId = (
        await getContainer()
          .resolve<ICustomerModuleService>(Modules.CUSTOMER)
          .createCustomers({ email: "memory-runtime@example.test" })
      ).id
      configure("AI_PYTHON_MEMORY_MODE", "medusa")
      configure("AI_MEMORY_SUBJECT_KEY", randomBytes(32).toString("base64url"))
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
      appendFileSync(resolve(output, "memory-runtime-cli-migration.log"), migrated.stdout + migrated.stderr)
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
      writeFileSync(resolve(output, `memory-runtime-service-${checkpointDb}.json`), report)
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
    const identity = () => ({
      customerId,
      salesChannelId: fixture.channels.main,
      allowedSalesChannelIds: [fixture.channels.main],
    })
    const enable = async () => {
      const current = await service().readPreference(identity())
      return service().updatePreference(identity(), {
        operation: "enable",
        expectedVersion: current.revision,
        consent: true,
        preferences: { sizes: ["L"], colors: ["blue"] },
      })
    }
    const ownerMemory = async (opened: Awaited<ReturnType<typeof open>>) => {
      const memory = await service().loadSessionMemory(opened.result.session.id, {
        capability: opened.result.capability,
        customerId,
        allowedSalesChannelIds: [fixture.channels.main],
      })
      if (!memory?.snapshot) {
        throw new Error("AI_TEST_OWNER_MEMORY_REQUIRED")
      }
      return { ...memory, snapshot: memory.snapshot }
    }
    const traces = () =>
      existsSync(resolve(output, "memory-runtime-provider-traces.jsonl"))
        ? readFileSync(resolve(output, "memory-runtime-provider-traces.jsonl"), "utf8")
            .trim()
            .split("\n")
            .map((line) => JSON.parse(line))
        : []
    it("uses preferences only in Advisor and preserves current size without persisting memory to checkpoints", async () => {
      const memory = await enable(),
        before = traces().length
      const run = await turn("product")
      expect(run.result.result.nextState.conditions?.attributes.size).toEqual(["M"])
      const observed = traces().slice(before)
      expect(observed.find((t) => t.agent === "advisor")).toMatchObject({
        memoryHintPresent: true,
        trustedCurrentSizePreserved: true,
        preferredSizeConflictsWithCurrent: true,
        identityExcluded: true,
      })
      expect(observed.filter((t) => t.agent !== "advisor").every((t) => t.memoryHintPresent === false)).toBe(true)
      const stored = sql("SELECT COALESCE(string_agg(row_to_json(c)::text, ''),'') FROM ai_checkpoint.checkpoints c")
      for (const denied of [
        "shoppingPreferences",
        "preferences",
        "provenance",
        memory.subject,
        customerId,
        "@example.test",
      ]) {
        expect(stored).not.toContain(denied)
      }
      expect(JSON.stringify(await service().listAiMessages({ conversation_id: run.input.sessionId }))).not.toContain(
        memory.subject,
      )
      cases.push({
        case: "native-advisor-only-current-input-priority-no-memory-checkpoint",
        usage: run.result.result.usage,
      })
    })
    it.each(["customer-disabled", "guest-with-authenticated-caller"])(
      "keeps preferences absent for %s",
      async (mode) => {
        await enable()
        const current = await service().readPreference(identity())
        if (mode === "customer-disabled") {
          await service().updatePreference(identity(), { operation: "disable", expectedVersion: current.revision })
        }
        const before = traces().length
        const opened = await open(mode === "customer-disabled" ? customerId : "")
        const memory = await service().loadSessionMemory(opened.result.session.id, {
          capability: opened.result.capability,
          customerId,
          allowedSalesChannelIds: [fixture.channels.main],
        })
        if (mode.startsWith("guest")) {
          expect(memory?.snapshot).toBe(null)
        } else {
          expect(memory?.snapshot?.enabled).toBe(false)
        }
        expect((await turn("product", opened)).result.revision).toBe(1)
        expect(
          traces()
            .slice(before)
            .every((t) => t.memoryHintPresent === false),
        ).toBe(true)
        cases.push({ case: mode })
      },
    )
    async function control(opened: Awaited<ReturnType<typeof open>>, pin?: Awaited<ReturnType<typeof ownerMemory>>) {
      const memory = pin ?? (await ownerMemory(opened)),
        session = opened.result.session
      const credentials = {
        capability: opened.result.capability,
        customerId,
        allowedSalesChannelIds: [fixture.channels.main],
      }
      const policy = await loadPolicySnapshot(file, fixture.channels.main),
        leases = service().pythonToolLeases
      const authority = leases.issue(session, credentials, "memory_control", policy, undefined, memory)
      const chat = {
        version: "python-chat-v1" as const,
        traceId: "memory_control",
        message: "Đổi trả?",
        sales: session.sales,
        state: session.state,
      }
      const execution = issueExecution({
        session,
        authority,
        chat,
        memory,
        requestId: "memory_control_request",
        policyGeneration: policy.generation,
        ...checkpointFromEnv()!,
      })
      leases.get(authority.leaseId).execution = execution
      const memoryPayload = {
        version: "shopping-memory-check-v1",
        leaseId: authority.leaseId,
        traceId: "memory_control",
        memoryDigest: sha256(memory),
      }
      const post = (native = false) =>
        api.post(`/internal/ai/v1/${native ? "execution" : "memory"}-authority`, native ? execution : memoryPayload, {
          headers: { authorization: `Bearer ${process.env.AI_MEDUSA_TOOL_TOKEN}` },
          validateStatus: () => true,
        })
      return { memory, credentials, policy, leases, authority, execution, chat, post }
    }
    it.each(["changed", "withdrawn", "expired", "cross-customer", "cross-channel"])(
      "denies fresh native and stateless authority for %s",
      async (action) => {
        await enable()
        const opened = await open(),
          a = await control(opened)
        if (action === "changed" || action === "withdrawn") {
          await service().updatePreference(
            identity(),
            action === "changed"
              ? { operation: "replace", expectedVersion: a.memory.snapshot.revision, preferences: { colors: ["red"] } }
              : { operation: "disable", expectedVersion: a.memory.snapshot.revision },
          )
        }
        if (action === "expired") {
          await service().updateAiPreferences({ id: a.memory.snapshot.subject, expires_at: new Date(Date.now() - 1) })
        }
        if (action === "cross-customer") {
          a.leases.get(a.authority.leaseId).credentials.customerId = "cus_forged"
        }
        const channels = getContainer().resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
        if (action === "cross-channel") {
          await channels.updateSalesChannels(fixture.channels.main, { is_disabled: true })
        }
        try {
          expect((await a.post(true)).status).toBe(401)
          expect(() => a.leases.get(a.authority.leaseId)).toThrow("auth")
          const b = await control(opened, a.memory)
          if (action === "cross-customer") {
            b.leases.get(b.authority.leaseId).credentials.customerId = "cus_forged"
          }
          expect((await b.post(false)).status).toBe(401)
          expect(() => b.leases.get(b.authority.leaseId)).toThrow("auth")
        } finally {
          a.leases.revoke(a.authority.leaseId)
          if (action === "cross-channel") {
            await channels.updateSalesChannels(fixture.channels.main, { is_disabled: false })
          }
        }
        cases.push({ case: `fresh-memory-${action}-denied` })
      },
    )
    it("refuses forged memory before creating a native run or dispatching a model", async () => {
      await enable()
      const c = await control(await open()),
        before = sql("SELECT count(*) FROM ai_checkpoint.runs"),
        modelCalls = traces().length
      try {
        const response = await fetch(`${url}/internal/v1/medusa-chat`, {
          method: "POST",
          headers: {
            authorization: `Bearer ${process.env.AI_SERVICE_TOKEN}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            version: "python-medusa-v1",
            authority: c.authority,
            execution: c.execution,
            chat: c.chat,
            memory: { ...c.memory, snapshot: { ...c.memory.snapshot, revision: c.memory.snapshot.revision + 1 } },
          }),
        })
        expect(response.status).toBe(401)
        expect((await response.json()).errorCode).toBe("auth")
        expect(sql("SELECT count(*) FROM ai_checkpoint.runs")).toBe(before)
        expect(traces().length).toBe(modelCalls)
      } finally {
        c.leases.revoke(c.authority.leaseId)
      }
      cases.push({ case: "tampered-memory-no-storage-no-model" })
    })
    it.each([false, true])("SIGKILL restart preserves memory binding and budget; withdraw=%s", async (withdraw) => {
      await enable()
      const opened = await open(),
        input = makeInput(opened),
        memory = await ownerMemory(opened)
      writeFileSync(marker, "block-support")
      const interrupted = pythonAiTurnWorkflow(getContainer())
        .run({ input })
        .then(
          () => false,
          () => true,
        )
      for (let i = 0; i < 150 && readFileSync(marker, "utf8") !== "blocked-support"; i++) {
        await new Promise((done) => setTimeout(done, 20))
      }
      expect(readFileSync(marker, "utf8")).toBe("blocked-support")
      const [medusaBefore] = await service().listAiTurnExecutions({ conversation_id: input.sessionId })
      expect(medusaBefore).toMatchObject({ status: "dispatching", fence: 1, dispatch_count: 1 })
      const before = sql(
        "SELECT id||','||thread_id||','||started_at||','||deadline_at||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1",
      )
      expect(before).toContain('"modelCalls": 2')
      await stop("SIGKILL")
      expect(await interrupted).toBe(true)
      unlinkSync(marker)
      expect((await service().retrieveAiTurnExecution(medusaBefore.id)).status).toBe("recoverable")
      if (withdraw) {
        await service().updatePreference(identity(), {
          operation: "disable",
          expectedVersion: memory.snapshot.revision,
        })
      }
      await new Promise((done) => setTimeout(done, 2100))
      await start()
      if (withdraw) {
        await expect(pythonAiTurnWorkflow(getContainer()).run({ input })).rejects.toMatchObject({ code: "auth" })
        expect(
          sql(
            "SELECT id||','||thread_id||','||started_at||','||deadline_at||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1",
          ),
        ).toBe(before)
        expect(
          (await service().loadSession(input.sessionId, { capability: input.capability, customerId })).revision,
        ).toBe(0)
      } else {
        const resumed = (await pythonAiTurnWorkflow(getContainer()).run({ input })).result
        expect(resumed.result.usage).toMatchObject({
          modelCalls: 4,
          toolCalls: 1,
          retries: 0,
          inputTokens: null,
          outputTokens: null,
        })
        const after = sql(
          "SELECT id||','||thread_id||','||started_at||','||deadline_at||','||usage::text FROM ai_checkpoint.runs ORDER BY started_at DESC LIMIT 1",
        )
        expect(after.split(",").slice(0, 4)).toEqual(before.split(",").slice(0, 4))
        expect((await ownerMemory(opened)).snapshot).toEqual(memory.snapshot)
      }
      const medusaAfter = await service().retrieveAiTurnExecution(medusaBefore.id)
      expect(medusaAfter).toMatchObject({
        status: withdraw ? "recoverable" : "committed",
        fence: withdraw ? 1 : 2,
        dispatch_count: withdraw ? 1 : 2,
      })
      expect(new Date(medusaAfter.started_at).getTime()).toBe(new Date(medusaBefore.started_at).getTime())
      expect(new Date(medusaAfter.deadline_at).getTime()).toBe(new Date(medusaBefore.deadline_at).getTime())
      expect(await service().listAiTurnExecutions({ conversation_id: input.sessionId })).toHaveLength(1)
      cases.push({
        case: `SIGKILL-memory-withdraw-${withdraw}-no-budget-reset`,
        before,
        medusa: {
          chargeCount: 1,
          dispatchCount: medusaAfter.dispatch_count,
          fence: medusaAfter.fence,
          originalStartedAt: new Date(medusaBefore.started_at).getTime(),
          originalDeadlineAt: new Date(medusaBefore.deadline_at).getTime(),
        },
      })
    })
    it("denies consent withdrawal during stateless processing before the next dispatch", async () => {
      const memory = await enable(),
        opened = await open(),
        input = makeInput(opened)
      await stop()
      process.env.AI_PYTHON_CHECKPOINT_MODE = "off"
      await start()
      try {
        writeFileSync(marker, "block-support")
        const container = getContainer()
        const { result: keys } = await createApiKeysWorkflow(container).run({
          input: { api_keys: [{ title: "memory-public", type: "publishable", created_by: "" }] },
        })
        await linkSalesChannelsToApiKeyWorkflow(container).run({
          input: { id: keys[0].id, add: [fixture.channels.main] },
        })
        const config = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
        const token = generateJwtToken(
          { actor_id: customerId, actor_type: "customer", auth_identity_id: "test_memory", app_metadata: {} },
          { secret: config.projectConfig.http.jwtSecret, expiresIn: "1h" },
        )
        const headers = {
          "x-publishable-api-key": keys[0].token,
          authorization: `Bearer ${token}`,
          "x-ai-session-capability": input.capability,
        }
        const pending = api.post(
          `/store/ai/sessions/${input.sessionId}/turns`,
          {
            requestId: input.requestId,
            expectedRevision: input.expectedRevision,
            message: input.message,
          },
          { headers, validateStatus: () => true },
        )
        for (let i = 0; i < 150 && readFileSync(marker, "utf8") !== "blocked-support"; i++) {
          await new Promise((done) => setTimeout(done, 20))
        }
        expect(readFileSync(marker, "utf8")).toBe("blocked-support")
        const withdrawn = await api.post(
          `/store/ai/preferences/${fixture.channels.main}`,
          {
            operation: "disable",
            expectedVersion: memory.revision,
          },
          { headers, validateStatus: () => true },
        )
        expect(withdrawn.status).toBe(200)
        writeFileSync(marker, "release")
        const denied = await pending
        expect(denied.status).toBe(401)
        expect(denied.data).toEqual({ code: "auth", retryable: false })
        expect(denied.headers["cache-control"]).toBe("no-store")
        expect(await service().listAiMessages({ conversation_id: input.sessionId })).toHaveLength(0)
      } finally {
        await stop()
        process.env.AI_PYTHON_CHECKPOINT_MODE = "postgres"
        await start()
      }
      cases.push({ case: "public-stateless-mid-turn-withdrawal-before-next-tool" })
    })
    it("keeps preference deletion separate and blocks deleted sessions while checkpoint cleanup is pending", async () => {
      const memory = await enable(),
        opened = await open(),
        c = await control(opened),
        prior = process.env.AI_PYTHON_URL
      process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
      try {
        expect((await deletion(opened)).result).toEqual({ deleted: true, checkpointCleanup: "pending" })
      } finally {
        process.env.AI_PYTHON_URL = prior
      }
      expect((await c.post(true)).status).toBe(401)
      expect((await service().readPreference(identity())).revision).toBe(memory.revision)
      expect((await service().readPreference(identity())).enabled).toBe(true)
      cases.push({ case: "conversation-delete-pending-denies-preserves-account-memory" })
    })
  },
})
