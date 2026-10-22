import { randomBytes } from "node:crypto"
import { resolve } from "node:path"
import { writeFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { generateJwtToken, ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { ICustomerModuleService, ISalesChannelModuleService } from "@medusajs/framework/types"
import { createApiKeysWorkflow, linkSalesChannelsToApiKeyWorkflow } from "@medusajs/medusa/core-flows"
import { adapterFixtures } from "./adapter-fixtures"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { sha256 } from "../../src/lib/ai/python-bridge/checkpoint"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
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
jest.setTimeout(120000)

medusaIntegrationTestRunner({
  dbName,
  inApp: true,
  testSuite: ({ api, getContainer }) => {
    let fixture: Awaited<ReturnType<typeof adapterFixtures>>, customerId: string, otherCustomerId: string
    let owner: string, other: string, key: string, foreignKey: string
    const cases: unknown[] = [],
      original = new Map<string, string | undefined>()
    const configure = (name: string, value: string) => {
      original.set(name, process.env[name])
      process.env[name] = value
    }
    const service = () =>
      getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE) as AiConversationModuleService &
        Record<string, any>
    const identity = () => ({
      customerId,
      salesChannelId: fixture.channels.main,
      allowedSalesChannelIds: [fixture.channels.main],
    })
    const headers = (token = owner, publishable = key) => ({
      authorization: `Bearer ${token}`,
      "x-publishable-api-key": publishable,
    })
    const path = () => `/store/ai/preferences/${fixture.channels.main}`
    const read = (token = owner, publishable = key) =>
      api.get(path(), { headers: headers(token, publishable), validateStatus: () => true })
    const change = (body: unknown, token = owner) =>
      api.post(path(), body, { headers: headers(token), validateStatus: () => true })
    const preference = { sizes: ["L"], colors: ["blue"], budget: { amount: "300000", currency: "VND" } }
    const enable = async () => {
      const before = await read()
      return change({
        operation: "enable",
        expectedVersion: before.data.memory.snapshot.revision,
        consent: true,
        preferences: preference,
      })
    }
    beforeAll(async () => {
      fixture = await adapterFixtures(getContainer())
      const customers = getContainer().resolve<ICustomerModuleService>(Modules.CUSTOMER)
      const rows = await customers.createCustomers([
        { email: "memory-owner@example.test" },
        { email: "memory-other@example.test" },
      ])
      customerId = rows[0].id
      otherCustomerId = rows[1].id
      const config = getContainer().resolve(ContainerRegistrationKeys.CONFIG_MODULE)
      const jwt = { secret: config.projectConfig.http.jwtSecret, expiresIn: "1h" }
      owner = generateJwtToken(
        { actor_id: customerId, actor_type: "customer", auth_identity_id: "auth_memory_owner", app_metadata: {} },
        jwt,
      )
      other = generateJwtToken(
        { actor_id: otherCustomerId, actor_type: "customer", auth_identity_id: "auth_memory_other", app_metadata: {} },
        jwt,
      )
      const { result: keys } = await createApiKeysWorkflow(getContainer()).run({
        input: {
          api_keys: [
            { title: "Memory test", type: "publishable", created_by: "" },
            { title: "Memory foreign", type: "publishable", created_by: "" },
          ],
        },
      })
      await linkSalesChannelsToApiKeyWorkflow(getContainer()).run({
        input: { id: keys[0].id, add: [fixture.channels.main] },
      })
      await linkSalesChannelsToApiKeyWorkflow(getContainer()).run({
        input: { id: keys[1].id, add: [fixture.channels.other] },
      })
      key = keys[0].token
      foreignKey = keys[1].token
      configure("AI_PYTHON_MEMORY_MODE", "medusa")
      configure("AI_MEMORY_SUBJECT_KEY", randomBytes(32).toString("base64url"))
    })
    afterAll(() => {
      writeFileSync(
        resolve(output, `memory-db-${dbName}.json`),
        JSON.stringify({ level: "Medusa-PGtest-real-HTTP-customer-auth", dbName, cases }, null, 2) + "\n",
      )
      for (const [name, value] of original) {
        if (value === undefined) {
          delete process.env[name]
        } else {
          process.env[name] = value
        }
      }
    })
    it("authenticates preferences before parsing malformed/oversized JSON and hides transport faults", async () => {
      const before = (await read()).data
      const raw = (body: string | Buffer, token = owner, media = "application/json", method = "post") => {
        const options = {
          headers: { ...headers(token), "content-type": media },
          validateStatus: () => true,
          transformRequest: [(value: unknown) => value],
        }
        return method === "post" ? api.post(path(), body, options) : api.delete(path(), { ...options, data: body })
      }
      for (const method of ["post", "delete"]) {
        for (const body of ["{private-canary", "x".repeat(16385)]) {
          const denied = await raw(body, "invalid.jwt.token", "application/json", method)
          expect(denied.status).toBe(401)
          expect(denied.data).toEqual({ code: "MEMORY_UNAUTHORIZED" })
          expect(denied.headers["cache-control"]).toBe("no-store")
        }
        for (const body of ["{private-canary", Buffer.from([0xff])]) {
          const malformed = await raw(body, owner, "application/json", method)
          expect(malformed.status).toBe(400)
          expect(malformed.data).toEqual({ code: "MEMORY_INVALID_INPUT" })
        }
        expect((await raw("x".repeat(16385), owner, "application/json", method)).status).toBe(413)
        expect((await raw("{}", owner, "text/plain", method)).status).toBe(415)
      }
      expect((await read()).data).toEqual(before)
      cases.push({ case: "auth-before-bounded-parser-no-memory-mutation" })
    })
    it("starts disabled and never enables consent or renews retention on GET", async () => {
      const response = await read()
      expect(response.status).toBe(200)
      expect(response.headers["cache-control"]).toBe("no-store")
      expect(response.data.memory.snapshot).toMatchObject({
        revision: 0,
        enabled: false,
        preferences: null,
        provenance: null,
        expiresAt: null,
      })
      expect((await read()).data).toEqual(response.data)
      cases.push({ case: "default-off-get-no-renew" })
    })
    it("requires authenticated customer and publishable channel, and rejects caller identity fields", async () => {
      expect((await read("invalid")).status).toBe(401)
      expect(
        (await api.get(path(), { headers: { "x-publishable-api-key": key }, validateStatus: () => true })).status,
      ).toBe(401)
      expect((await read(owner, foreignKey)).status).toBe(401)
      for (const extra of [{ customerId }, { subject: "forged" }, { history: [] }, { consent: false }]) {
        expect(
          (await change({ operation: "enable", expectedVersion: 0, consent: true, preferences: preference, ...extra }))
            .status,
        ).toBe(400)
      }
      cases.push({ case: "auth-channel-client-identity-denied" })
    })
    it("hides invalid free text in API validation responses", async () => {
      const response = await change({
        operation: "enable",
        expectedVersion: 0,
        consent: true,
        preferences: { colors: ["private-canary@example.test"] },
      })
      expect(response.status).toBe(400)
      expect(response.data).toEqual({ code: "MEMORY_INVALID_INPUT" })
      cases.push({ case: "invalid-input-response-redacted" })
    })
    it("fails closed when memory is off or the subject key is unconfigured", async () => {
      const previousMode = process.env.AI_PYTHON_MEMORY_MODE,
        previousKey = process.env.AI_MEMORY_SUBJECT_KEY
      try {
        process.env.AI_PYTHON_MEMORY_MODE = "off"
        expect((await read()).status).toBe(503)
        process.env.AI_PYTHON_MEMORY_MODE = "medusa"
        process.env.AI_MEMORY_SUBJECT_KEY = "short"
        const unavailable = await read()
        expect(unavailable.status).toBe(503)
        expect(unavailable.data).toEqual({ code: "MEMORY_UNAVAILABLE" })
      } finally {
        process.env.AI_PYTHON_MEMORY_MODE = previousMode
        process.env.AI_MEMORY_SUBJECT_KEY = previousKey
      }
      cases.push({ case: "memory-off-unconfigured-fail-closed" })
    })
    it("persists explicit consent, allowlist and truthful settings provenance", async () => {
      const result = await enable()
      expect(result.status).toBe(200)
      const snapshot = result.data.memory.snapshot
      expect(snapshot).toMatchObject({
        revision: 1,
        enabled: true,
        preferences: preference,
        provenance: { source: "customer-settings", sourceTurn: null, consentVersion: "shopping-consent-v1" },
      })
      expect(snapshot.expiresAt - snapshot.provenance.recordedAt).toBe(7 * 86400000)
      expect((await read()).data).toEqual(result.data)
      const stored = await service().listAiPreferences({ id: snapshot.subject })
      expect(stored).toHaveLength(1)
      const raw = JSON.stringify(stored)
      expect(raw).not.toContain(customerId)
      expect(raw).not.toContain("@example.test")
      expect(raw).not.toContain(owner)
      cases.push({ case: "durable-consent-provenance-no-pii" })
    })
    it("isolates customer subjects and concurrent initialization in the database", async () => {
      const [a, b] = await Promise.all([read(other), read(other)])
      expect(a.status).toBe(200)
      expect(b.data).toEqual(a.data)
      expect(a.data.memory.snapshot.subject).not.toBe((await read()).data.memory.snapshot.subject)
      expect(a.data.memory.snapshot.preferences).toBe(null)
      expect(await service().listAiPreferences({ id: a.data.memory.snapshot.subject })).toHaveLength(1)
      cases.push({ case: "other-customer-concurrent-initialize" })
    })
    it("allows only one concurrent version-CAS update and refuses stale writes", async () => {
      const snapshot = (await enable()).data.memory.snapshot
      const body = {
        operation: "replace",
        expectedVersion: snapshot.revision,
        preferences: { colors: ["red"] },
        ttlDays: 30,
      }
      const results = await Promise.all([change(body), change(body)])
      expect(results.map((r) => r.status).sort()).toEqual([200, 409])
      const current = (await read()).data.memory.snapshot
      expect(current.revision).toBe(snapshot.revision + 1)
      expect(current.expiresAt - current.provenance.recordedAt).toBe(30 * 86400000)
      expect((await change(body)).status).toBe(409)
      cases.push({ case: "version-cas-one-writer-max-ttl" })
    })
    it("withdraws consent and deletes payload while keeping a monotonic revision", async () => {
      const snapshot = (await enable()).data.memory.snapshot
      const disabled = await change({ operation: "disable", expectedVersion: snapshot.revision })
      expect(disabled.status).toBe(200)
      expect(disabled.data.memory.snapshot).toMatchObject({
        revision: snapshot.revision + 1,
        enabled: false,
        preferences: null,
        provenance: null,
        expiresAt: null,
      })
      expect(
        (
          await change({
            operation: "replace",
            expectedVersion: disabled.data.memory.snapshot.revision,
            preferences: preference,
          })
        ).status,
      ).toBe(409)
      const again = (await enable()).data.memory.snapshot
      const deleted = await api.delete(path(), {
        data: { expectedVersion: again.revision },
        headers: headers(),
        validateStatus: () => true,
      })
      expect(deleted.status).toBe(200)
      expect(deleted.data.memory.snapshot).toMatchObject({
        revision: again.revision + 1,
        enabled: false,
        preferences: null,
        provenance: null,
      })
      cases.push({ case: "withdraw-delete-no-version-reset" })
    })
    it("expires immediately without implicit reconsent and clears expired values", async () => {
      const snapshot = (await enable()).data.memory.snapshot
      await service().updateAiPreferences({ id: snapshot.subject, expires_at: new Date(Date.now() - 1) })
      const expired = await read()
      expect(expired.status).toBe(200)
      expect(expired.data.memory.snapshot).toMatchObject({
        revision: snapshot.revision + 1,
        enabled: false,
        preferences: null,
        provenance: null,
      })
      const stored = await service().retrieveAiPreference(snapshot.subject)
      expect(stored.preferences).toBe(null)
      expect(stored.provenance).toBe(null)
      cases.push({ case: "expiry-clear-without-reconsent" })
    })
    it("cleans expired payloads in a bounded locked service operation", async () => {
      const snapshot = (await enable()).data.memory.snapshot
      await service().updateAiPreferences({ id: snapshot.subject, expires_at: new Date(Date.now() - 1) })
      expect(await service().cleanupExpiredPreferences(1)).toBe(1)
      expect((await service().retrieveAiPreference(snapshot.subject)).preferences).toBe(null)
      cases.push({ case: "bounded-expiry-cleanup" })
    })
    it("refuses disabled sales channels and leaves preference revision intact", async () => {
      const prior = (await read()).data.memory.snapshot
      const channels = getContainer().resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
      await channels.updateSalesChannels(fixture.channels.main, { is_disabled: true })
      try {
        expect((await read()).status).toBe(401)
      } finally {
        await channels.updateSalesChannels(fixture.channels.main, { is_disabled: false })
      }
      expect((await read()).data.memory.snapshot.revision).toBe(prior.revision)
      cases.push({ case: "active-channel-required" })
    })
    const open = (customer = customerId) =>
      createAiSessionWorkflow(getContainer()).run({
        input: {
          sales: { regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" },
          allowedSalesChannelIds: [fixture.channels.main],
          ...(customer ? { customerId: customer } : {}),
        },
      })
    const credentials = (opened: Awaited<ReturnType<typeof open>>, customer = customerId) => ({
      capability: opened.result.capability,
      allowedSalesChannelIds: [fixture.channels.main],
      ...(customer ? { customerId: customer } : {}),
    })
    const ownerMemory = async (opened: Awaited<ReturnType<typeof open>>) => {
      const memory = await service().loadSessionMemory(opened.result.session.id, credentials(opened))
      if (!memory?.snapshot) {
        throw new Error("AI_TEST_OWNER_MEMORY_REQUIRED")
      }
      return { ...memory, snapshot: memory.snapshot }
    }
    const result = {
      reply: "Bạn cần thêm thông tin gì?",
      productIds: [],
      citations: [],
      traceId: "memory_trace",
      nextState: { conditions: null, history: [] },
      usage: {
        modelCalls: 1,
        toolCalls: 0,
        retries: 0,
        totalMs: 1,
        inputTokens: null,
        outputTokens: null,
        costUsd: null,
      },
    }
    it("reads customer memory from the session owner and leaves guest sessions without a subject", async () => {
      await enable()
      const ownerSession = await open(),
        guest = await open("")
      expect((await ownerMemory(ownerSession)).snapshot.subject).toBe((await read()).data.memory.snapshot.subject)
      expect(await service().loadSessionMemory(guest.result.session.id, credentials(guest))).toEqual({
        version: "shopping-memory-v1",
        snapshot: null,
      })
      await expect(
        service().loadSessionMemory(ownerSession.result.session.id, credentials(ownerSession, otherCustomerId)),
      ).rejects.toThrow()
      cases.push({ case: "session-derived-customer-guest-boundary" })
    })
    it("authorizes memory over authenticated bounded control HTTP without spending a tool sequence", async () => {
      const opened = await open(),
        creds = credentials(opened)
      const memory = await service().loadSessionMemory(opened.result.session.id, creds)
      const leases = service().pythonToolLeases
      const authority = leases.issue(opened.result.session, creds, "memory_control", null, undefined, memory)
      const payload = {
        version: "shopping-memory-check-v1",
        leaseId: authority.leaseId,
        traceId: "memory_control",
        memoryDigest: sha256(memory),
      }
      const token = randomBytes(32).toString("hex")
      configure("AI_MEDUSA_TOOL_TOKEN", token)
      const post = (body: unknown = payload, authenticated = true) =>
        api.post("/internal/ai/v1/memory-authority", body, {
          headers: authenticated ? { authorization: `Bearer ${token}` } : {},
          validateStatus: () => true,
        })
      try {
        expect((await post("x".repeat(150000), false)).status).toBe(401)
        expect((await post()).data).toEqual({
          version: "shopping-memory-confirmed-v1",
          leaseId: authority.leaseId,
          traceId: "memory_control",
          memoryDigest: sha256(memory),
          sessionRevision: 0,
        })
        expect(leases.get(authority.leaseId).sequence).toBe(0)
        expect((await post({ ...payload, memoryDigest: "f".repeat(64) })).status).toBe(401)
        expect(() => leases.get(authority.leaseId)).toThrow("auth")
      } finally {
        leases.revoke(authority.leaseId)
      }
      cases.push({ case: "memory-control-auth-digest-sequence-zero" })
    })
    it("denies changed, withdrawn and expired preference authority before commit", async () => {
      for (const action of ["replace", "disable", "expiry"]) {
        await enable()
        const opened = await open(),
          creds = credentials(opened)
        const memory = await ownerMemory(opened)
        if (action === "expiry") {
          await service().updateAiPreferences({ id: memory.snapshot.subject, expires_at: new Date(Date.now() - 1) })
        } else {
          await change(
            action === "disable"
              ? { operation: "disable", expectedVersion: memory.snapshot.revision }
              : { operation: "replace", expectedVersion: memory.snapshot.revision, preferences: { colors: ["red"] } },
          )
        }
        await expect(
          service().commitTurn({
            sessionId: opened.result.session.id,
            credentials: creds,
            requestId: `memory_${action}`,
            expectedRevision: 0,
            message: "áo",
            result,
            memory,
          }),
        ).rejects.toThrow()
        expect(await service().listAiMessages({ conversation_id: opened.result.session.id })).toHaveLength(0)
        expect((await service().loadSession(opened.result.session.id, creds)).revision).toBe(0)
      }
      cases.push({ case: "stale-withdrawn-expired-atomic-commit-denied" })
    })
    it("commits a current snapshot and keeps committed replay after account preference deletion", async () => {
      await enable()
      const opened = await open(),
        creds = credentials(opened)
      const memory = await ownerMemory(opened)
      const input = {
        sessionId: opened.result.session.id,
        credentials: creds,
        requestId: "memory_commit",
        expectedRevision: 0,
        message: "áo",
        result,
        memory,
      }
      expect((await service().commitTurn(input)).revision).toBe(1)
      await change({ operation: "disable", expectedVersion: memory.snapshot.revision })
      expect((await service().commitTurn(input)).replayed).toBe(true)
      expect(await service().listAiMessages({ conversation_id: opened.result.session.id })).toHaveLength(2)
      cases.push({ case: "fresh-commit-replay-without-reusing-memory" })
    })
    it("reads the same consent snapshot after a separate Medusa module process reload", async () => {
      const snapshot = (await enable()).data.memory.snapshot
      const child = spawnSync(
        process.execPath,
        [
          require.resolve("ts-node/dist/bin"),
          "--transpile-only",
          "--project",
          "tsconfig.json",
          "integration-tests/ai-preference-reload.ts",
        ],
        { env: process.env, input: JSON.stringify(identity()), encoding: "utf8", timeout: 15000 },
      )
      expect(child.status).toBe(0)
      const line = child.stdout.split("\n").find((value) => value.startsWith("AI_PREFERENCE_RELOAD "))
      expect(line).toBeDefined()
      expect(JSON.parse(line!.slice("AI_PREFERENCE_RELOAD ".length))).toEqual({
        digest: sha256(snapshot),
        revision: snapshot.revision,
        enabled: true,
      })
      cases.push({ case: "durable-consent-separate-module-reload", ownedRunnerPid: child.pid })
    })
    it("rejects customer memory on a guest commit", async () => {
      await enable()
      const ownerSession = await open(),
        guest = await open("")
      const memory = await ownerMemory(ownerSession)
      await expect(
        service().commitTurn({
          sessionId: guest.result.session.id,
          credentials: credentials(guest),
          requestId: "forged_guest_memory",
          expectedRevision: 0,
          message: "áo",
          result,
          memory,
        }),
      ).rejects.toThrow("auth")
      expect(await service().listAiMessages({ conversation_id: guest.result.session.id })).toHaveLength(0)
      cases.push({ case: "guest-commit-cannot-use-customer-memory" })
    })
    it("waits on the preference row lock and refuses a concurrent withdrawal inside the commit transaction", async () => {
      await enable()
      const opened = await open(),
        memory = await ownerMemory(opened)
      const pg = getContainer().resolve(ContainerRegistrationKeys.PG_CONNECTION)
      const transaction = await pg.transaction()
      let pending: Promise<{ code: string }> | undefined,
        committed = false
      try {
        await transaction("ai_preference").where({ id: memory.snapshot.subject }).forUpdate().first()
        pending = service()
          .commitTurn({
            sessionId: opened.result.session.id,
            credentials: credentials(opened),
            requestId: "locked_memory_commit",
            expectedRevision: 0,
            message: "áo",
            result,
            memory,
          })
          .then(
            () => ({ code: "unexpected-success" }),
            (error) => ({ code: error.code }),
          )
        let waiting = false
        for (let i = 0; i < 100 && !waiting; i++) {
          const state = await pg.raw(
            "SELECT count(*)::int AS waiting FROM pg_stat_activity WHERE datname=? AND wait_event_type='Lock' AND query LIKE '%ai_preference%'",
            [dbName],
          )
          waiting = state.rows[0].waiting > 0
          if (!waiting) {
            await new Promise((done) => setTimeout(done, 10))
          }
        }
        expect(waiting).toBe(true)
        await transaction("ai_preference")
          .where({ id: memory.snapshot.subject })
          .update({
            revision: memory.snapshot.revision + 1,
            enabled: false,
            preferences: null,
            provenance: null,
            expires_at: null,
          })
        await transaction.commit()
        committed = true
        expect(await pending).toEqual({ code: "auth" })
        expect(await service().listAiMessages({ conversation_id: opened.result.session.id })).toHaveLength(0)
        expect((await service().loadSession(opened.result.session.id, credentials(opened))).revision).toBe(0)
        cases.push({ case: "PG-row-lock-withdrawal-race-atomic-commit-denied", observedWaitEvent: "Lock" })
      } finally {
        if (!committed) {
          await transaction.rollback()
        }
        if (pending) {
          await pending
        }
      }
    })
  },
})
