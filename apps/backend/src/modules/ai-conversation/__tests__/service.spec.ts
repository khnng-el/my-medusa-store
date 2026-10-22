import { createHash } from "node:crypto"
import { userInfo } from "node:os"
import { resolve } from "node:path"
import { spawnSync } from "node:child_process"
import { initModules, moduleIntegrationTestRunner, TestDatabaseUtils } from "@medusajs/test-utils"
import { toMikroOrmEntities } from "@medusajs/framework/utils"
import { AI_CONVERSATION_MODULE } from ".."
import AiConversationModuleService from "../service"
import AiConversation from "../models/conversation"
import AiMessage from "../models/message"

const dbName = process.env.DB_TEMP_NAME
if (!dbName || !/^medusa_ai_test_p03_\d{14}_[a-f0-9]{8}$/.test(dbName) ||
  process.env.DB_HOST !== "localhost" || process.env.DB_PORT !== "5432" ||
  process.env.DB_USERNAME !== userInfo().username) {
  throw new Error("Use pnpm run ai:test:modules to allocate a dedicated local test DB")
}
jest.setTimeout(60000)

const sales = { regionId: "reg_demo", salesChannelId: "sc_demo", currency: "VND" }
const sessionInput = { sales, configurationId: "B1" as const, promptVersion: "b1-p03-v1" }
const answer = (reply = "Tôi sẽ tìm áo phù hợp.") => ({
  reply, productIds: [], citations: [], traceId: "trace_demo",
  usage: { inputTokens: null, outputTokens: null, modelCalls: 0, toolCalls: 0,
    retries: 0, totalMs: 0, costUsd: null },
  nextState: {
    conditions: { terms: ["áo"], attributes: {}, maxBudget: null, productIds: [], limit: 3 },
    history: [{ role: "assistant", content: "untrusted provider history" }],
  },
})

describe("generated migration on the dedicated test database", () => {
  const database = TestDatabaseUtils.getMikroOrmWrapper({
    mikroOrmEntities: toMikroOrmEntities([AiConversation, AiMessage]),
    pathToMigrations: resolve(__dirname, "../migrations"),
    clientUrl: TestDatabaseUtils.getDatabaseURL(dbName), schema: "public",
  })
  beforeAll(async () => { await database.setupDatabase() })
  afterAll(async () => { await database.clearDatabase() })
  it("applies the generated migration once and enforces unique request roles", async () => {
    expect(await database.getOrm().getMigrator().getPendingMigrations()).toHaveLength(0)
    await database.getOrm().getMigrator().up()
    const dbConfig = { clientUrl: TestDatabaseUtils.getDatabaseURL(dbName), schema: "public" }
    const app = await initModules({
      databaseConfig: dbConfig,
      modulesConfig: { [AI_CONVERSATION_MODULE]: {
        resolve: "./src/modules/ai-conversation", options: { database: dbConfig },
      } },
    })
    try {
      const service: AiConversationModuleService = app.medusaApp.modules[AI_CONVERSATION_MODULE]
      const { session, capability } = await service.openSession(sessionInput)
      await service.commitTurn({ sessionId: session.id, credentials: { capability }, requestId: "req_migration",
        expectedRevision: 0, message: "Tìm áo", result: answer() })
      await expect(service.createAiMessages({ conversation_id: session.id, request_id: "req_migration",
        request_hash: "0".repeat(64), role: "user", sequence: 3, content: "duplicate", result: null })).rejects.toThrow()
      expect(await service.listAiMessages({ conversation_id: session.id })).toHaveLength(2)
    } finally { await app.shutdown() }
  })
})

moduleIntegrationTestRunner<AiConversationModuleService>({
  moduleName: AI_CONVERSATION_MODULE,
  resolve: "./src/modules/ai-conversation",
  moduleModels: [AiConversation, AiMessage], dbName,
  testSuite: ({ service, dbConfig, medusaApp }) => {
    describe("conversation persistence", () => {
      it("persists version2 budget and quantity with exact replay and legacy compatibility", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        const result = answer()
        const conditions = { ...result.nextState.conditions, quantity: 2,
          maxBudget: { amount: "900000", currency: "VND", operator: "lte", scope: "total" } }
        const input = { sessionId: session.id, credentials: { capability }, requestId: "req_semantics_v2",
          expectedRevision: 0, message: "Hai chiếc tổng tối đa900000", result: {
            ...result, nextState: { ...result.nextState, conditions },
          } }
        const committed = await service.commitTurn(input)
        expect((await service.loadSession(session.id, { capability })).state.conditions).toEqual(conditions)
        expect(await service.commitTurn({ ...input, result: answer("Changed retry") }))
          .toEqual({ ...committed, replayed: true })
        const legacy = await service.openSession(sessionInput)
        await service.commitTurn({ sessionId: legacy.session.id, credentials: { capability: legacy.capability },
          requestId: "req_legacy", expectedRevision: 0, message: "Tìm áo", result: answer() })
        expect((await service.loadSession(legacy.session.id, { capability: legacy.capability })).state.conditions)
          .toEqual(answer().nextState.conditions)
      })

      it("stores only a capability hash and returns a safe session DTO", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        expect(capability).toMatch(/^[A-Za-z0-9_-]{43}$/)
        const stored = await service.retrieveAiConversation(session.id)
        expect(stored.capability_hash).toBe(createHash("sha256").update(capability).digest("hex"))
        expect(JSON.stringify(stored)).not.toContain(capability)
        expect(session).toMatchObject({ revision: 0, state: { conditions: null, history: [] }, sales })
        expect(session.expiresAt.getTime() - new Date(stored.created_at).getTime()).toBeLessThanOrEqual(7 * 86400000)
        const loaded = await service.loadSession(session.id, { capability })
        expect(loaded).toEqual(session)
        expect(JSON.stringify(loaded)).not.toMatch(/capability|customer_id|customerId/)
      })

      it("denies missing/wrong capability and unknown IDs with the same safe error", async () => {
        const { session } = await service.openSession(sessionInput)
        for (const [id, capability] of [[session.id, ""], [session.id, "wrong"], ["aic_missing", "wrong"]]) {
          await expect(service.loadSession(id, { capability })).rejects.toMatchObject({ code: "SESSION_UNAUTHORIZED" })
        }
      })

      it("requires the authenticated customer in addition to capability for a bound session", async () => {
        const { session, capability } = await service.openSession({ ...sessionInput, customerId: "cus_owner" })
        await expect(service.loadSession(session.id, { capability })).rejects.toMatchObject({ code: "SESSION_UNAUTHORIZED" })
        await expect(service.loadSession(session.id, { capability, customerId: "cus_other" })).rejects.toMatchObject({ code: "SESSION_UNAUTHORIZED" })
        expect((await service.loadSession(session.id, { capability, customerId: "cus_owner" })).id).toBe(session.id)
      })

      it("rejects invalid context before writing a session", async () => {
        await expect(service.openSession({ ...sessionInput, sales: { ...sales, currency: "vnd" } })).rejects.toThrow()
        expect(await service.listAiConversations()).toHaveLength(0)
      })

      it("atomically stores a turn and derives history from trusted messages", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        const result = await service.commitTurn({ sessionId: session.id, credentials: { capability },
          requestId: "req_1", expectedRevision: 0, message: "Tìm áo", result: answer() })
        expect(result.replayed).toBe(false)
        expect(result.result.nextState.history).toEqual([
          { role: "user", content: "Tìm áo" }, { role: "assistant", content: "Tôi sẽ tìm áo phù hợp." },
        ])
        const loaded = await service.loadSession(session.id, { capability })
        expect(loaded.revision).toBe(1)
        expect(loaded.state.conditions?.terms).toEqual(["áo"])
        const messages = await service.listAiMessages({ conversation_id: session.id }, { order: { sequence: "ASC" } })
        expect(messages.map((m) => [m.role, m.sequence])).toEqual([["user", 1], ["assistant", 2]])
        expect(JSON.stringify(messages)).not.toContain(capability)
      })

      it("replays an identical retry without overwriting the original answer", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        const input = { sessionId: session.id, credentials: { capability }, requestId: "req_1",
          expectedRevision: 0, message: "Tìm áo", result: answer() }
        const original = await service.commitTurn(input)
        const retried = await service.commitTurn({ ...input, result: answer("Changed output") })
        expect(retried).toEqual({ ...original, replayed: true })
        expect(await service.listAiMessages({ conversation_id: session.id })).toHaveLength(2)
        expect((await service.loadSession(session.id, { capability })).revision).toBe(1)
        await expect(service.commitTurn({ ...input, message: "Khác" })).rejects.toMatchObject({ code: "SESSION_REQUEST_CONFLICT" })
        await expect(service.commitTurn({ ...input, expectedRevision: 1 })).rejects.toMatchObject({ code: "SESSION_REQUEST_CONFLICT" })
        await expect(service.commitTurn({ ...input, credentials: { capability: "wrong" } })).rejects.toMatchObject({ code: "SESSION_UNAUTHORIZED" })
      })

      it("serializes simultaneous identical retries to one persisted turn", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        const input = { sessionId: session.id, credentials: { capability }, requestId: "req_parallel",
          expectedRevision: 0, message: "Tìm áo", result: answer() }
        const results = await Promise.all([service.commitTurn(input), service.commitTurn(input), service.commitTurn(input)])
        expect(results.filter((r) => !r.replayed)).toHaveLength(1)
        expect(await service.listAiMessages({ conversation_id: session.id })).toHaveLength(2)
      })

      it("rejects a competing request at the same revision without partial messages", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        const input = { sessionId: session.id, credentials: { capability }, expectedRevision: 0,
          message: "Tìm áo", result: answer() }
        const results = await Promise.allSettled([
          service.commitTurn({ ...input, requestId: "req_a" }), service.commitTurn({ ...input, requestId: "req_b" }),
        ])
        expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1)
        expect(results.find((r) => r.status === "rejected")).toMatchObject({ reason: { code: "SESSION_REVISION_CONFLICT" } })
        expect(await service.listAiMessages({ conversation_id: session.id })).toHaveLength(2)
      })

      it("rejects invalid answers without changing messages or revision", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        await expect(service.commitTurn({ sessionId: session.id, credentials: { capability }, requestId: "req_invalid",
          expectedRevision: 0, message: "Tìm áo", result: { ...answer(), reply: "" } })).rejects.toThrow()
        expect(await service.listAiMessages({ conversation_id: session.id })).toHaveLength(0)
        expect((await service.loadSession(session.id, { capability })).revision).toBe(0)
      })

      it("rolls back both messages if updating state fails after message inserts", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        const actual = medusaApp.modules[AI_CONVERSATION_MODULE] as AiConversationModuleService
        const failure = jest.spyOn(actual, "updateAiConversations").mockRejectedValueOnce(new Error("injected write failure"))
        try {
          await expect(service.commitTurn({ sessionId: session.id, credentials: { capability }, requestId: "req_rollback",
            expectedRevision: 0, message: "Tìm áo", result: answer() })).rejects.toThrow("injected write failure")
        } finally { failure.mockRestore() }
        expect(await service.listAiMessages({ conversation_id: session.id })).toHaveLength(0)
        const loaded = await service.loadSession(session.id, { capability })
        expect(loaded.revision).toBe(0)
        expect(loaded.state).toEqual({ conditions: null, history: [] })
      })

      it("rejects oversized messages and unexpected identity/history fields", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        const input = { sessionId: session.id, credentials: { capability }, requestId: "req_bad",
          expectedRevision: 0, message: "Tìm áo", result: answer() }
        for (const invalid of [{ ...input, message: "a".repeat(4001) },
          { ...input, userId: "cus_spoofed" }, { ...input, history: [] }, { ...input, requestId: "bad/request" }]) {
          await expect(service.commitTurn(invalid)).rejects.toThrow()
        }
        expect(await service.listAiMessages({ conversation_id: session.id })).toHaveLength(0)
      })

      it("bounds authoritative history and prevents more than sixty turns", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        for (let revision = 0; revision < 60; revision++) {
          await service.commitTurn({ sessionId: session.id, credentials: { capability }, requestId: `req_${revision}`,
            expectedRevision: revision, message: `User ${revision}`, result: answer(`Assistant ${revision}`) })
        }
        const loaded = await service.loadSession(session.id, { capability })
        expect(loaded.state.history).toHaveLength(12)
        expect(loaded.state.history[0]).toEqual({ role: "user", content: "User 54" })
        expect(loaded.state.history[11]).toEqual({ role: "assistant", content: "Assistant 59" })
        await expect(service.commitTurn({ sessionId: session.id, credentials: { capability }, requestId: "req_60",
          expectedRevision: 60, message: "Another", result: answer() })).rejects.toMatchObject({ code: "SESSION_LIMIT" })
        const [, count] = await service.listAndCountAiMessages({ conversation_id: session.id })
        expect(count).toBe(120)
      })

      it("denies expired sessions including replay and physically removes their messages", async () => {
        const expired = await service.openSession(sessionInput)
        const live = await service.openSession(sessionInput)
        const input = { sessionId: expired.session.id, credentials: { capability: expired.capability },
          requestId: "req_expired", expectedRevision: 0, message: "Tìm áo", result: answer() }
        await service.commitTurn(input)
        await service.updateAiConversations({ id: expired.session.id, expires_at: new Date(Date.now() - 1000) })
        await expect(service.loadSession(expired.session.id, input.credentials)).rejects.toMatchObject({ code: "SESSION_EXPIRED" })
        await expect(service.commitTurn(input)).rejects.toMatchObject({ code: "SESSION_EXPIRED" })
        expect(await service.cleanupExpiredSessions()).toBe(1)
        expect(await service.listAiMessages({ conversation_id: expired.session.id }, { withDeleted: true })).toHaveLength(0)
        expect(await service.listAiConversations({ id: expired.session.id }, { withDeleted: true })).toHaveLength(0)
        expect((await service.loadSession(live.session.id, { capability: live.capability })).revision).toBe(0)
        expect(await service.cleanupExpiredSessions()).toBe(0)
      })

      it("loads committed state after module shutdown and fresh initialization", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        await service.commitTurn({ sessionId: session.id, credentials: { capability }, requestId: "req_restart",
          expectedRevision: 0, message: "Tìm áo", result: answer() })
        const modulesConfig = { [AI_CONVERSATION_MODULE]: {
          resolve: "./src/modules/ai-conversation", options: { database: dbConfig },
        } }
        const first = await initModules({ modulesConfig, databaseConfig: dbConfig })
        await first.shutdown()
        const second = await initModules({ modulesConfig, databaseConfig: dbConfig })
        try {
          const fresh: AiConversationModuleService = second.medusaApp.modules[AI_CONVERSATION_MODULE]
          const loaded = await fresh.loadSession(session.id, { capability })
          expect(loaded.revision).toBe(1)
          expect(loaded.state.history).toEqual([
            { role: "user", content: "Tìm áo" }, { role: "assistant", content: "Tôi sẽ tìm áo phù hợp." },
          ])
        } finally {
          await second.shutdown()
        }
      })

      it("bounds each cleanup batch and leaves the next expired session for the next run", async () => {
        const first = await service.openSession(sessionInput)
        const second = await service.openSession(sessionInput)
        await service.updateAiConversations([
          { id: first.session.id, expires_at: new Date(Date.now() - 2000) },
          { id: second.session.id, expires_at: new Date(Date.now() - 1000) },
        ])
        expect(await service.cleanupExpiredSessions(1)).toBe(1)
        expect(await service.listAiConversations()).toHaveLength(1)
        expect(await service.cleanupExpiredSessions(1)).toBe(1)
        expect(await service.listAiConversations()).toHaveLength(0)
        await expect(service.cleanupExpiredSessions(101)).rejects.toThrow()
      })

      it("reads persisted state from a separate Node process without passing history to it", async () => {
        const { session, capability } = await service.openSession(sessionInput)
        await service.commitTurn({ sessionId: session.id, credentials: { capability }, requestId: "req_process",
          expectedRevision: 0, message: "Tìm áo", result: answer() })
        const child = spawnSync(process.execPath, ["-r", require.resolve("ts-node/register/transpile-only"),
          resolve(__dirname, "../../../../integration-tests/ai-session-reload.ts")], {
          env: process.env, input: JSON.stringify({ id: session.id, capability }), encoding: "utf8", timeout: 15000,
        })
        if (child.status !== 0) {
          console.log("Reload diagnostics", { status: child.status, signal: child.signal,
            errorCode: child.error && "code" in child.error ? child.error.code : null,
            stages: child.stdout.split("\n").filter((line) => line.startsWith("AI_RELOAD_STAGE ")),
            returnedState: child.stdout.includes("AI_RELOAD_RESULT ") })
        }
        expect(child.status).toBe(0)
        const line = child.stdout.split("\n").find((entry) => entry.startsWith("AI_RELOAD_RESULT "))
        const loaded = JSON.parse(line!.slice("AI_RELOAD_RESULT ".length))
        expect(loaded.revision).toBe(1)
        expect(loaded.state.conditions.terms).toEqual(["áo"])
        expect(loaded.state.history).toEqual([
          { role: "user", content: "Tìm áo" }, { role: "assistant", content: "Tôi sẽ tìm áo phù hợp." },
        ])
        expect(child.stdout.includes(capability)).toBe(false)
        expect(child.stderr.includes(capability)).toBe(false)
      })
    })
  },
})
