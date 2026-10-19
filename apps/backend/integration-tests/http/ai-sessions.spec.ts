import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, generateJwtToken, Modules } from "@medusajs/framework/utils"
import { ICustomerModuleService, IRegionModuleService, ISalesChannelModuleService, IWorkflowEngineService } from "@medusajs/framework/types"
import { createApiKeysWorkflow, createSalesChannelsWorkflow, linkSalesChannelsToApiKeyWorkflow } from "@medusajs/medusa/core-flows"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"

const dbName = process.env.DB_TEMP_NAME
if (!dbName || !/^medusa_ai_test_p03_\d{14}_[a-f0-9]{8}$/.test(dbName) ||
  process.env.DB_HOST !== "localhost" || process.env.DB_PORT !== "5432" ||
  process.env.DB_USERNAME !== userInfo().username) {
  throw new Error("Use pnpm run ai:test:http to allocate a dedicated local test DB")
}
jest.setTimeout(120000)

medusaIntegrationTestRunner({
  dbName, inApp: true,
  testSuite: ({ api, getContainer }) => {
    let sales: { regionId: string; salesChannelId: string; currency: string }
    let key: string
    let otherKey: string
    let owner: string
    let other: string
    let ownerId: string
    const headers = () => ({ "x-publishable-api-key": key })
    const service = () => getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
    const create = (authorization?: string) => api.post("/store/ai/sessions", { sales }, {
      headers: { ...headers(), ...(authorization ? { authorization: `Bearer ${authorization}` } : {}) },
      validateStatus: () => true,
    })
    const read = (id: string, capability?: string, authorization?: string, scopedKey = key) =>
      api.get(`/store/ai/sessions/${id}`, { headers: {
        "x-publishable-api-key": scopedKey,
        ...(capability ? { "x-ai-session-capability": capability } : {}),
        ...(authorization ? { authorization: `Bearer ${authorization}` } : {}),
      }, validateStatus: () => true })

    beforeAll(async () => {
      const container = getContainer()
      const regions = container.resolve<IRegionModuleService>(Modules.REGION)
      const region = await regions.createRegions({ name: "AI session HTTP test", currency_code: "vnd", countries: [] })
      const { result: channels } = await createSalesChannelsWorkflow(container).run({ input: {
        salesChannelsData: [{ name: "AI sessions test" }, { name: "Other scope" }],
      } })
      const { result: keys } = await createApiKeysWorkflow(container).run({ input: { api_keys: [
        { title: "AI test key", type: "publishable", created_by: "" },
        { title: "AI other key", type: "publishable", created_by: "" },
      ] } })
      await linkSalesChannelsToApiKeyWorkflow(container).run({ input: { id: keys[0].id, add: [channels[0].id] } })
      await linkSalesChannelsToApiKeyWorkflow(container).run({ input: { id: keys[1].id, add: [channels[1].id] } })
      sales = { regionId: region.id, salesChannelId: channels[0].id, currency: "VND" }
      key = keys[0].token
      otherKey = keys[1].token
      const customers = container.resolve<ICustomerModuleService>(Modules.CUSTOMER)
      const rows = await customers.createCustomers([{ email: "owner@example.test" }, { email: "other@example.test" }])
      ownerId = rows[0].id
      const config = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
      const jwtConfig = { secret: config.projectConfig.http.jwtSecret, expiresIn: "1h" }
      owner = generateJwtToken({ actor_id: rows[0].id, actor_type: "customer", auth_identity_id: "auth_test_owner", app_metadata: {} }, jwtConfig)
      other = generateJwtToken({ actor_id: rows[1].id, actor_type: "customer", auth_identity_id: "auth_test_other", app_metadata: {} }, jwtConfig)
    })

    it("creates a session with one-time capability transport and safe uncached JSON", async () => {
      const response = await create()
      expect(response.status).toBe(201)
      const capability = response.headers["x-ai-session-capability"]
      expect(typeof capability === "string" && /^[A-Za-z0-9_-]{43}$/.test(capability)).toBe(true)
      expect(response.headers["cache-control"]).toBe("no-store")
      expect(JSON.stringify(response.data).includes(capability)).toBe(false)
      expect(response.data.session).toMatchObject({ sales, configurationId: "B1", revision: 0,
        state: { conditions: null, history: [] } })
      const loaded = await read(response.data.session.id, capability)
      expect(loaded.status).toBe(200)
      expect(loaded.headers["cache-control"]).toBe("no-store")
      expect(loaded.headers["x-ai-session-capability"]).toBeUndefined()
      expect(JSON.stringify(loaded.data).includes(capability)).toBe(false)
      expect(Object.keys(loaded.data.session).sort()).toEqual([
        "configurationId", "expiresAt", "id", "promptVersion", "revision", "sales", "state",
      ])
      const workflows = getContainer().resolve<IWorkflowEngineService>(Modules.WORKFLOW_ENGINE)
      const executions = await workflows.listWorkflowExecutions({
        workflow_id: ["ai-create-session-workflow", "ai-read-session-workflow"],
      })
      expect(executions).toHaveLength(0)
    })

    it("requires publishable key on session routes", async () => {
      const response = await api.post("/store/ai/sessions", { sales }, { validateStatus: () => true })
      expect(response.status).toBe(400)
      expect(await service().listAiConversations()).toHaveLength(0)
    })

    it("denies missing/wrong/cross-session capabilities and unknown IDs without leaking state", async () => {
      const first = await create()
      const second = await create()
      for (const [id, capability] of [[first.data.session.id, undefined], [first.data.session.id, "wrong"],
        [first.data.session.id, second.headers["x-ai-session-capability"]], ["aic_missing", first.headers["x-ai-session-capability"]]]) {
        const response = await read(id, capability)
        expect(response.status).toBe(401)
        expect(response.data).toEqual({ code: "SESSION_UNAUTHORIZED" })
        expect(response.headers["cache-control"]).toBe("no-store")
      }
    })

    it("binds identity from authenticated Medusa JWT and denies another or unauthenticated customer", async () => {
      const response = await create(owner)
      expect(response.status).toBe(201)
      const id = response.data.session.id
      const capability = response.headers["x-ai-session-capability"]
      expect((await service().retrieveAiConversation(id)).customer_id).toBe(ownerId)
      for (const token of [undefined, other, "invalid.jwt.token"]) {
        expect((await read(id, capability, token)).status).toBe(401)
      }
      expect((await read(id, capability, owner)).status).toBe(200)
    })

    it("denies a valid capability under a different publishable-key channel scope", async () => {
      const response = await create()
      const loaded = await read(response.data.session.id, response.headers["x-ai-session-capability"], undefined, otherKey)
      expect(loaded.status).toBe(401)
      expect(loaded.data).toEqual({ code: "SESSION_UNAUTHORIZED" })
    })

    it("uses authenticated customer session cookies as a trusted identity", async () => {
      const login = await api.post("/auth/session", {}, {
        headers: { authorization: `Bearer ${owner}` }, validateStatus: () => true,
      })
      expect(login.status).toBe(200)
      const cookie = login.headers["set-cookie"].map((entry: string) => entry.split(";")[0]).join("; ")
      const response = await api.post("/store/ai/sessions", { sales }, {
        headers: { ...headers(), cookie }, validateStatus: () => true,
      })
      expect(response.status).toBe(201)
      const id = response.data.session.id
      const capability = response.headers["x-ai-session-capability"]
      expect((await service().retrieveAiConversation(id)).customer_id).toBe(ownerId)
      const loaded = await api.get(`/store/ai/sessions/${id}`, {
        headers: { ...headers(), cookie, "x-ai-session-capability": capability }, validateStatus: () => true,
      })
      expect(loaded.status).toBe(200)
      expect((await read(id, capability)).status).toBe(401)
    })

    it("validates region/currency/channel and never creates commerce data implicitly", async () => {
      for (const invalid of [{ ...sales, regionId: "reg_missing" }, { ...sales, currency: "USD" },
        { ...sales, salesChannelId: "sc_missing" }]) {
        const response = await api.post("/store/ai/sessions", { sales: invalid }, { headers: headers(), validateStatus: () => true })
        expect(response.status).toBe(400)
      }
      expect(await service().listAiConversations()).toHaveLength(0)
    })

    it("rejects disabled channels both on create and reading an existing session", async () => {
      const response = await create()
      const channels = getContainer().resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
      await channels.updateSalesChannels(sales.salesChannelId, { is_disabled: true })
      expect((await create()).status).toBe(400)
      expect((await read(response.data.session.id, response.headers["x-ai-session-capability"])).status).toBe(401)
    })

    it("rejects client identity/history/conditions/config rather than persisting them", async () => {
      for (const extra of [{ userId: ownerId }, { customerId: ownerId }, { history: [{ role: "user", content: "spoof" }] },
        { nextState: { conditions: null, history: [] } }, { configurationId: "B0" }, { capability: "client-generated" }]) {
        const response = await api.post("/store/ai/sessions", { sales, ...extra }, { headers: headers(), validateStatus: () => true })
        expect(response.status).toBe(400)
      }
      expect(await service().listAiConversations()).toHaveLength(0)
    })

    it("rejects capability in URL and exposes no client state-update endpoint", async () => {
      const response = await create()
      const id = response.data.session.id
      const secretHeaders = { ...headers(), "x-ai-session-capability": response.headers["x-ai-session-capability"] }
      const query = await api.get(`/store/ai/sessions/${id}?capability=not-a-secret`, { headers: secretHeaders, validateStatus: () => true })
      expect(query.status).toBe(400)
      const overwrite = await api.post(`/store/ai/sessions/${id}`, { history: [], userId: ownerId },
        { headers: secretHeaders, validateStatus: () => true })
      expect(overwrite.status).toBe(404)
      expect((await read(id, response.headers["x-ai-session-capability"])).data.session.revision).toBe(0)
    })

    it("returns latest trusted conditions/history across two committed turns", async () => {
      const response = await create()
      const id = response.data.session.id
      const capability = response.headers["x-ai-session-capability"]
      const conditions = { terms: ["áo"], attributes: { size: ["M"] }, maxBudget: null, productIds: [], limit: 3 }
      for (let revision = 0; revision < 2; revision++) {
        await service().commitTurn({ sessionId: id, credentials: { capability }, requestId: `req_${revision}`,
          expectedRevision: revision, message: revision ? "Đổi size L" : "Tìm áo size M", result: {
            reply: revision ? "Đã đổi size L" : "Đã chọn size M", productIds: [], citations: [], traceId: `trace_${revision}`,
            usage: { inputTokens: null, outputTokens: null, modelCalls: 0, toolCalls: 0, retries: 0, totalMs: 0, costUsd: null },
            nextState: { conditions: revision ? { ...conditions, attributes: { size: ["L"] } } : conditions, history: [] },
          } })
      }
      const loaded = await read(id, capability)
      expect(loaded.status).toBe(200)
      expect(loaded.data.session.revision).toBe(2)
      expect(loaded.data.session.state.conditions.attributes).toEqual({ size: ["L"] })
      expect(loaded.data.session.state.history).toEqual([
        { role: "user", content: "Tìm áo size M" }, { role: "assistant", content: "Đã chọn size M" },
        { role: "user", content: "Đổi size L" }, { role: "assistant", content: "Đã đổi size L" },
      ])
    })

    it("returns expired only to an authorized caller and hides it from a wrong capability", async () => {
      const response = await create()
      const id = response.data.session.id
      await service().updateAiConversations({ id, expires_at: new Date(Date.now() - 1000) })
      const expired = await read(id, response.headers["x-ai-session-capability"])
      expect(expired.status).toBe(410)
      expect(expired.data).toEqual({ code: "SESSION_EXPIRED" })
      expect((await read(id, "wrong")).data).toEqual({ code: "SESSION_UNAUTHORIZED" })
      expect((await read(id, response.headers["x-ai-session-capability"], undefined, otherKey)).data).toEqual({ code: "SESSION_UNAUTHORIZED" })
    })
  },
})
