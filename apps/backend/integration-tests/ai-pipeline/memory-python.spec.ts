import { randomBytes } from "node:crypto"
import { spawn, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir, userInfo } from "node:os"
import { join, resolve } from "node:path"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { generateJwtToken, ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { ICustomerModuleService } from "@medusajs/framework/types"
import { createApiKeysWorkflow, linkSalesChannelsToApiKeyWorkflow } from "@medusajs/medusa/core-flows"
import { adapterFixtures } from "./adapter-fixtures"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { pythonAiTurnWorkflow } from "../../src/workflows/ai-python-turn"
import { MemoryCaseSchema, sameValue, scoreMemoryObservation } from "../../src/lib/ai/evaluation-memory"
import type { MemoryCase } from "../../src/lib/ai/evaluation-memory"
import type { EvalCase } from "../../src/lib/ai/evaluation"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
const repo = resolve(process.cwd(), "../..")
const lines = (rel: string) => readFileSync(resolve(repo, rel), "utf8").trim().split("\n").map((l) => JSON.parse(l))
const devCases: EvalCase[] = lines("ai-evals/cases/dev.jsonl")
const cases: MemoryCase[] = lines("ai-evals/cases/memory-dev.jsonl").map((c) => MemoryCaseSchema.parse(c))
const evidenceDir = process.env.AI_MEMORY_CASES_EVIDENCE_DIR
const DAY = 86400000
jest.setTimeout(400000)

// Replays memory-dev-v1 against real Medusa + PostgreSQL + a real Python (uvicorn) service. Each ask is a full public
// turn: Medusa loads the session memory, Python receives it, and a loopback HTTP model double records the preference
// values the Advisor prompt actually contained. Time passes by rewinding stored timestamps (Python uses the real
// clock, so shifting Date.now on the Medusa side alone would make Python reject future-dated rows).
// The scripted double drives a fixed demo product conversation, so product quality is out of scope here.
medusaIntegrationTestRunner({
  dbName,
  inApp: true,
  testSuite: ({ api, getContainer }) => {
    let fixture: Awaited<ReturnType<typeof adapterFixtures>>
    let jwt: { secret: string; expiresIn: string }
    let keys: { main: string; other: string }
    let child: ChildProcess
    let dir = ""
    let tracePath = ""
    let sequence = 0
    let baselineCustomer = ""
    const baselines = new Map<string, { conditions: unknown; history: unknown }>()
    const original = new Map<string, string | undefined>()
    const results: unknown[] = []
    const service = () => getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE) as AiConversationModuleService & Record<string, any>
    const configure = (name: string, value: string) => { if (!original.has(name)) { original.set(name, process.env[name]) } process.env[name] = value }
    const channelOf = (id: string) => {
      if (id === "fixture-channel") { return fixture.channels.main }
      if (id === "fixture-channel-outlet") { return fixture.channels.other }
      throw new Error("AI_TEST_UNKNOWN_CHANNEL")
    }

    beforeAll(async () => {
      fixture = await adapterFixtures(getContainer())
      const config = getContainer().resolve(ContainerRegistrationKeys.CONFIG_MODULE)
      jwt = { secret: String(config.projectConfig.http.jwtSecret), expiresIn: "1h" }
      const { result } = await createApiKeysWorkflow(getContainer()).run({ input: { api_keys: [
        { title: "Memory python main", type: "publishable", created_by: "" },
        { title: "Memory python other", type: "publishable", created_by: "" },
      ] } })
      await linkSalesChannelsToApiKeyWorkflow(getContainer()).run({ input: { id: result[0].id, add: [fixture.channels.main] } })
      await linkSalesChannelsToApiKeyWorkflow(getContainer()).run({ input: { id: result[1].id, add: [fixture.channels.other] } })
      keys = { main: result[0].token, other: result[1].token }

      const [plain] = await getContainer().resolve<ICustomerModuleService>(Modules.CUSTOMER).createCustomers([{ email: "memory-baseline@example.test" }])
      baselineCustomer = plain.id
      dir = mkdtempSync(join(tmpdir(), "medusa-memory-python-"))
      const out = evidenceDir ? resolve(evidenceDir) : dir
      mkdirSync(out, { recursive: true })
      tracePath = resolve(out, "memory-python-provider-traces.jsonl")
      const policyFile = join(dir, "policies.json")
      writeFileSync(policyFile, JSON.stringify({ version: "policy-snapshot-v1", scopes: [fixture.channels.main, fixture.channels.other].map((salesChannelId) => ({
        salesChannelId, locale: "vi", documents: [{ sourceId: "policy_test", documentId: "returns", version: "v1", text: "Chính sách demo đổi trả.", demo: true }] })) }))
      const port = await new Promise<number>((done) => {
        const socket = createServer()
        socket.listen(0, "127.0.0.1", () => { const address = socket.address() as { port: number }; socket.close(() => done(address.port)) })
      })
      const url = `http://127.0.0.1:${port}`
      const serviceToken = randomBytes(32).toString("base64url"), toolToken = randomBytes(32).toString("base64url")
      configure("AI_SERVICE_TOKEN", serviceToken); configure("AI_MEDUSA_TOOL_TOKEN", toolToken)
      configure("AI_PYTHON_URL", url); configure("AI_POLICY_DOCUMENTS", policyFile)
      configure("AI_PYTHON_MEMORY_MODE", "medusa")
      configure("AI_MEMORY_SUBJECT_KEY", randomBytes(32).toString("base64url"))
      const pythonRoot = resolve("../ai-service")
      child = spawn(resolve(pythonRoot, ".venv/bin/python"), ["-m", "uvicorn", "policy_test_server:app", "--host", "127.0.0.1", "--port", String(port), "--no-access-log"], {
        cwd: pythonRoot,
        env: { PATH: process.env.PATH, PYTHONPATH: resolve(pythonRoot, "tests"),
          AI_SERVICE_TOKEN: serviceToken, AI_MEDUSA_TOOL_TOKEN: toolToken, AI_MEDUSA_TOOL_URL: api.defaults.baseURL,
          AI_PROVIDER: "deepseek", AI_MODEL: "deepseek-flash", DEEPSEEK_API_KEY: "ephemeral-HTTP-double-only",
          AI_POLICY_DOCUMENTS: policyFile, AI_PYTHON_MEMORY_MODE: "medusa", AI_TEST_MEMORY_EVIDENCE: "1", AI_TEST_MEMORY_CONTENT: "1",
          AI_TEST_POLICY_MARKER: join(dir, "marker.txt"), AI_TEST_SELF_URL: url, AI_TEST_TRACE_PATH: tracePath,
          LANGSMITH_TRACING: "false", LANGCHAIN_TRACING_V2: "false" },
        stdio: ["ignore", "pipe", "pipe"],
      })
      for (const stream of [child.stdout, child.stderr]) { stream?.on("data", (data) => appendFileSync(resolve(out, "memory-python-process.log"), data)) }
      let ready = false
      for (let i = 0; i < 100 && !ready; i++) {
        try { ready = (await fetch(`${url}/healthz`)).ok } catch {}
        if (!ready) {
          if (child.exitCode !== null) { throw new Error("MEMORY_PYTHON_PROCESS_EXITED") }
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
      if (evidenceDir) {
        writeFileSync(resolve(evidenceDir, `memory-python-${dbName}.json`), JSON.stringify({
          level: "Medusa-PGtest-real-HTTP-customer-auth-Uvicorn-provider-HTTP-double", dbName,
          processStopped: !!child && (child.exitCode !== null || child.signalCode !== null), cases: results }, null, 2) + "\n")
      }
      for (const [name, value] of original) { if (value === undefined) { delete process.env[name] } else { process.env[name] = value } }
      if (dir) { rmSync(dir, { recursive: true, force: true }) }
    })

    // Rewinds every stored timestamp by n days: equivalent to n days having passed for the expiry logic.
    async function rewind(days: number) {
      for (const row of await service().listAiPreferences({}, { take: 1000 })) {
        if (!row.enabled || !row.expires_at || !row.provenance) { continue }
        const shift = days * DAY
        const provenance = row.provenance as Record<string, number>
        await service().updateAiPreferences({ id: row.id, expires_at: new Date(new Date(row.expires_at).getTime() - shift),
          provenance: { ...provenance, consentedAt: provenance.consentedAt - shift, recordedAt: provenance.recordedAt - shift } })
      }
    }

    const allowedChannels = () => [fixture.channels.main, fixture.channels.other]
    const regionFor = (channel: string) => (channel === fixture.channels.main ? fixture.regions.vnd : fixture.regions.other)
    async function runTurn(channel: string, customerId?: string) {
      const opened = await createAiSessionWorkflow(getContainer()).run({ input: {
        sales: { regionId: regionFor(channel), salesChannelId: channel, currency: "VND" },
        allowedSalesChannelIds: allowedChannels(), ...(customerId ? { customerId } : {}) } })
      const before = existsSync(tracePath) ? readFileSync(tracePath, "utf8").split("\n").filter(Boolean).length : 0
      const { result } = await pythonAiTurnWorkflow(getContainer()).run({ input: {
        sessionId: opened.result.session.id, capability: opened.result.capability, allowedSalesChannelIds: allowedChannels(),
        expectedRevision: 0, requestId: `mc_${++sequence}`, message: "product", ...(customerId ? { customerId } : {}) } })
      const traces = readFileSync(tracePath, "utf8").split("\n").filter(Boolean).slice(before).map((l) => JSON.parse(l))
      return { result, traces }
    }
    // The scripted double ignores the hint, so a turn without memory yields the exact state a memory-free run produces.
    async function baseline(channel: string) {
      if (!baselines.has(channel)) {
        const { result } = await runTurn(channel, baselineCustomer)
        baselines.set(channel, { conditions: result.result.nextState.conditions, history: result.result.nextState.history })
      }
      return baselines.get(channel)!
    }

    async function replay(item: MemoryCase) {
      const customers = getContainer().resolve<ICustomerModuleService>(Modules.CUSTOMER)
      const people = new Map<string, { id: string; token: string }>()
      for (const actor of item.actors.filter((a) => a.kind === "customer")) {
        const [row] = await customers.createCustomers([{ email: `${item.id}-${actor.id}@example.test`.toLowerCase() }])
        people.set(actor.id, { id: row.id, token: generateJwtToken({ actor_type: "customer", actor_id: row.id,
          auth_identity_id: `auth_${item.id}_${actor.id}`, app_metadata: {} }, jwt) })
      }
      const call = async (actor: string, channel: string, method: "get" | "post" | "delete", body?: unknown) => {
        const options = { headers: { authorization: `Bearer ${people.get(actor)!.token}`,
          "x-publishable-api-key": channel === fixture.channels.main ? keys.main : keys.other }, validateStatus: () => true }
        const url = `/store/ai/preferences/${channel}`
        const response = method === "get" ? await api.get(url, options) : method === "post" ? await api.post(url, body, options) : await api.delete(url, { ...options, data: body })
        if (response.status !== 200) { throw new Error(`AI_TEST_PREFERENCE_API_${method}_${response.status}`) }
        return response.data.memory.snapshot as { revision: number }
      }
      const observed: Array<Record<string, unknown>> = []
      for (const step of item.steps) {
        if (step.op === "advance-time") { await rewind(step.days); continue }
        if (step.op === "ask") {
          const base = devCases.find((c) => c.id === step.baseCaseId)!
          const channel = channelOf(base.context.salesChannelId)
          const kind = item.actors.find((a) => a.id === step.actor)!.kind
          const person = people.get(step.actor)
          const reference = await baseline(channel)
          const { result, traces } = await runTurn(channel, kind === "customer" ? person!.id : undefined)
          const advisors = traces.filter((t) => t.agent === "advisor")
          const others = traces.filter((t) => t.agent !== "advisor")
          const hints = advisors.flatMap((t) => (t.hintPreferences as unknown[]) ?? [])
          const visible = hints.length ? hints[0] : null
          const state = result.result.nextState
          const score = scoreMemoryObservation(step.expect, {
            snapshotPreferences: visible as never,
            conditionsContainPreference: !sameValue(state.conditions, reference.conditions),
            historyContainsPreference: !sameValue(state.history, reference.history),
            hardConstraintsPassed: advisors.length > 0 && typeof result.result.reply === "string",
          })
          observed.push({ expected: step.expect.preferences, visible, advisorCalls: advisors.length, nonAdvisorHintPresent: others.some((t) => t.memoryHintPresent === true),
            identityExcluded: traces.every((t) => t.identityExcluded !== false), ...score })
          continue
        }
        const channel = channelOf(step.salesChannelId)
        const revision = (await call(step.actor, channel, "get")).revision
        if (step.op === "disable") { await call(step.actor, channel, "post", { operation: "disable", expectedVersion: revision }) }
        else if (step.op === "delete") { await call(step.actor, channel, "delete", { expectedVersion: revision }) }
        else if (step.operation === "enable") {
          await call(step.actor, channel, "post", { operation: "enable", expectedVersion: revision, consent: true, preferences: step.preferences, ...(step.ttlDays ? { ttlDays: step.ttlDays } : {}) })
        } else {
          await call(step.actor, channel, "post", { operation: "replace", expectedVersion: revision, preferences: step.preferences, ...(step.ttlDays ? { ttlDays: step.ttlDays } : {}) })
        }
      }
      return observed
    }

    it.each(cases.map((c) => [c.id, c] as const))("%s: the preference values the Advisor prompt received match the oracle", async (_id, item) => {
      const observed = await replay(item)
      results.push({ caseId: item.id, family: item.family, asks: observed })
      expect(observed.length).toBe(item.steps.filter((step) => step.op === "ask").length)
      expect(observed.filter((o) => o.passed !== true)).toEqual([])
      expect(observed.every((o) => o.advisorCalls === 1 && o.nonAdvisorHintPresent === false && o.identityExcluded === true)).toBe(true)
    })

    it("is not vacuous: a wrong oracle disagrees with what Python received", async () => {
      const isolation = structuredClone(cases.find((c) => c.family === "mem-owner-isolation")!)
      const other = isolation.steps.find((step) => step.op === "ask" && step.actor === "B")!
      if (other.op === "ask") { other.expect.preferences = { colors: ["white"] } }
      const observed = await replay(isolation)
      expect(observed[0].passed).toBe(false)
      expect(sameValue(observed[0].visible, { colors: ["white"] })).toBe(false)
    })
  },
})
