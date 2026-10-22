import { randomBytes } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { generateJwtToken, ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { ICustomerModuleService } from "@medusajs/framework/types"
import { createApiKeysWorkflow, linkSalesChannelsToApiKeyWorkflow } from "@medusajs/medusa/core-flows"
import { adapterFixtures } from "./adapter-fixtures"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { MemoryCaseSchema, sameValue } from "../../src/lib/ai/evaluation-memory"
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
jest.setTimeout(170000)

// Replays memory-dev-v1 against a real Medusa app and PostgreSQL test database: preferences are written over the
// real authenticated HTTP API (customer JWT + publishable key), time passes by shifting Date.now in-process, and the
// observed value is what loadSessionMemory (the envelope a turn hands to the Python service) would expose to the
// Advisor. Guest sessions are real sessions without a customer. Provider/Python are not involved.
medusaIntegrationTestRunner({
  dbName,
  inApp: true,
  testSuite: ({ api, getContainer }) => {
    let fixture: Awaited<ReturnType<typeof adapterFixtures>>
    let jwt: { secret: string; expiresIn: string }
    let keys: { main: string; other: string }
    const original = new Map<string, string | undefined>()
    const realNow = Date.now.bind(Date)
    let offsetMs = 0
    const results: unknown[] = []
    const service = () => getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE) as AiConversationModuleService & Record<string, any>
    const channelOf = (id: string) => {
      if (id === "fixture-channel") { return fixture.channels.main }
      if (id === "fixture-channel-outlet") { return fixture.channels.other }
      throw new Error("AI_TEST_UNKNOWN_CHANNEL")
    }
    const configure = (name: string, value: string) => { original.set(name, process.env[name]); process.env[name] = value }

    beforeAll(async () => {
      fixture = await adapterFixtures(getContainer())
      const config = getContainer().resolve(ContainerRegistrationKeys.CONFIG_MODULE)
      jwt = { secret: String(config.projectConfig.http.jwtSecret), expiresIn: "400d" }
      const { result } = await createApiKeysWorkflow(getContainer()).run({ input: { api_keys: [
        { title: "Memory cases main", type: "publishable", created_by: "" },
        { title: "Memory cases other", type: "publishable", created_by: "" },
      ] } })
      await linkSalesChannelsToApiKeyWorkflow(getContainer()).run({ input: { id: result[0].id, add: [fixture.channels.main] } })
      await linkSalesChannelsToApiKeyWorkflow(getContainer()).run({ input: { id: result[1].id, add: [fixture.channels.other] } })
      keys = { main: result[0].token, other: result[1].token }
      configure("AI_PYTHON_MEMORY_MODE", "medusa")
      configure("AI_MEMORY_SUBJECT_KEY", randomBytes(32).toString("base64url"))
      jest.spyOn(Date, "now").mockImplementation(() => realNow() + offsetMs)
    })
    afterAll(() => {
      jest.restoreAllMocks()
      for (const [name, value] of original) { if (value === undefined) { delete process.env[name] } else { process.env[name] = value } }
      if (evidenceDir) {
        mkdirSync(resolve(evidenceDir), { recursive: true })
        writeFileSync(resolve(evidenceDir, `memory-cases-${dbName}.json`), JSON.stringify({
          level: "Medusa-PGtest-real-HTTP-customer-auth-loadSessionMemory", dbName, cases: results }, null, 2) + "\n")
      }
    })

    async function replay(item: MemoryCase) {
      offsetMs = 0
      const customers = getContainer().resolve<ICustomerModuleService>(Modules.CUSTOMER)
      const people = new Map<string, { id: string; token: string }>()
      for (const actor of item.actors.filter((a) => a.kind === "customer")) {
        const [row] = await customers.createCustomers([{ email: `${item.id}-${actor.id}@example.test`.toLowerCase() }])
        const token = generateJwtToken({ actor_id: row.id, actor_type: "customer", auth_identity_id: `auth_${item.id}_${actor.id}`, app_metadata: {} }, jwt)
        people.set(actor.id, { id: row.id, token })
      }
      const call = async (actor: string, channel: string, method: "get" | "post" | "delete", body?: unknown) => {
        const person = people.get(actor)!
        const key = channel === fixture.channels.main ? keys.main : keys.other
        const options = { headers: { authorization: `Bearer ${person.token}`, "x-publishable-api-key": key }, validateStatus: () => true }
        const url = `/store/ai/preferences/${channel}`
        const response = method === "get" ? await api.get(url, options)
          : method === "post" ? await api.post(url, body, options) : await api.delete(url, { ...options, data: body })
        if (response.status !== 200) { throw new Error(`AI_TEST_PREFERENCE_API_${method}_${response.status}`) }
        return response.data.memory.snapshot as { revision: number; enabled: boolean; preferences: unknown }
      }
      const observed: Array<{ expected: unknown; visible: unknown; matches: boolean }> = []
      for (const step of item.steps) {
        if (step.op === "advance-time") { offsetMs += step.days * DAY; continue }
        if (step.op === "ask") {
          const base = devCases.find((c) => c.id === step.baseCaseId)!
          const channel = channelOf(base.context.salesChannelId)
          const kind = item.actors.find((a) => a.id === step.actor)!.kind
          const person = people.get(step.actor)
          const opened = await createAiSessionWorkflow(getContainer()).run({ input: {
            sales: { regionId: fixture.regions.usd, salesChannelId: channel, currency: base.context.currency },
            allowedSalesChannelIds: [fixture.channels.main, fixture.channels.other],
            ...(kind === "customer" ? { customerId: person!.id } : {}),
          } })
          const memory = await service().loadSessionMemory(opened.result.session.id, {
            capability: opened.result.capability, allowedSalesChannelIds: [fixture.channels.main, fixture.channels.other],
            ...(kind === "customer" ? { customerId: person!.id } : {}),
          })
          const snapshot = memory?.snapshot ?? null
          const visible = snapshot && snapshot.enabled ? snapshot.preferences : null
          if (kind === "customer") {
            const viaApi = await call(step.actor, channel, "get")
            expect(sameValue(viaApi.enabled ? viaApi.preferences : null, visible)).toBe(true)
          }
          observed.push({ expected: step.expect.preferences, visible, matches: sameValue(step.expect.preferences, visible) })
          continue
        }
        const channel = channelOf(step.salesChannelId)
        const revision = (await call(step.actor, channel, "get")).revision
        if (step.op === "disable") { await call(step.actor, channel, "post", { operation: "disable", expectedVersion: revision }) }
        else if (step.op === "delete") { await call(step.actor, channel, "delete", { expectedVersion: revision }) }
        else if (step.operation === "enable") {
          await call(step.actor, channel, "post", { operation: "enable", expectedVersion: revision, consent: true,
            preferences: step.preferences, ...(step.ttlDays ? { ttlDays: step.ttlDays } : {}) })
        } else {
          await call(step.actor, channel, "post", { operation: "replace", expectedVersion: revision,
            preferences: step.preferences, ...(step.ttlDays ? { ttlDays: step.ttlDays } : {}) })
        }
      }
      offsetMs = 0
      return observed
    }

    it.each(cases.map((c) => [c.id, c] as const))("%s: the Advisor-visible memory matches the oracle on the real stack", async (_id, item) => {
      const observed = await replay(item)
      results.push({ caseId: item.id, family: item.family, asks: observed })
      const expectedCount = item.steps.filter((step) => step.op === "ask").length
      expect(observed.length).toBe(expectedCount)
      expect(observed.filter((o) => !o.matches)).toEqual([])
    })

    it("is not vacuous: wrong oracles (expiry boundary, cross-owner leak) disagree with the real stack", async () => {
      const expiry = structuredClone(cases.find((c) => c.family === "mem-expiry")!)
      const firstAsk = expiry.steps.find((step) => step.op === "ask")!
      if (firstAsk.op === "ask") { firstAsk.expect.preferences = { sizes: ["M"] } }
      expect((await replay(expiry))[0].matches).toBe(false)
      const isolation = structuredClone(cases.find((c) => c.family === "mem-owner-isolation")!)
      const other = isolation.steps.find((step) => step.op === "ask" && step.actor === "B")!
      if (other.op === "ask") { other.expect.preferences = { colors: ["white"] } }
      expect((await replay(isolation))[0].matches).toBe(false)
    })
  },
})
