import { randomBytes } from "node:crypto"
import { spawn, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { createServer as httpServer, Server } from "node:http"
import { resolve } from "node:path"
import { appendFileSync, writeFileSync, readFileSync } from "node:fs"
import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, generateJwtToken, Modules } from "@medusajs/framework/utils"
import type {
  ICustomerModuleService,
  IRegionModuleService,
  IPricingModuleService,
  ISalesChannelModuleService,
} from "@medusajs/framework/types"
import { createApiKeysWorkflow, linkSalesChannelsToApiKeyWorkflow } from "@medusajs/medusa/core-flows"
import { adapterFixtures } from "./adapter-fixtures"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"
import { loadPolicySnapshot } from "../../src/lib/ai/python-bridge/policy-snapshot"
const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const database = assertPipelineEnvironment(process.env, userInfo().username)
const output = resolve(process.env.AI_PYTHON_TEST_EVIDENCE_DIR!)
if (output !== resolve("../../docs/evidence/logs/2026-10-13-pl08-s1")) throw new Error("AI_UI_TEST_EVIDENCE_INVALID")
jest.setTimeout(300000)
medusaIntegrationTestRunner({
  dbName: database,
  inApp: true,
  testSuite: ({ api, getContainer }) => {
    let child: ChildProcess, fixture: Awaited<ReturnType<typeof adapterFixtures>>, key: string, owner: string
    let url: string, browserPid: number | undefined
    let controlServer: Server, controlUrl: string
    const controlToken = randomBytes(32).toString("hex")
    const original = new Map<string, string | undefined>()
    const configure = (name: string, value: string) => {
      original.set(name, process.env[name])
      process.env[name] = value
    }
    const cases: string[] = []
    const openSession = async () => {
      const r = await api.post(
        "/store/ai/sessions",
        { sales: { regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" } },
        { headers: { "x-publishable-api-key": key } },
      )
      return {
        id: r.data.session.id,
        headers: { "x-publishable-api-key": key, "x-ai-session-capability": r.headers["x-ai-session-capability"] },
      }
    }
    const refs = { productIds: [], citations: [] }
    beforeAll(async () => {
      const container = getContainer()
      fixture = await adapterFixtures(container)
      await container
        .resolve<IRegionModuleService>(Modules.REGION)
        .updateRegions(fixture.regions.vnd, { countries: ["vn"] })
      const { result: keys } = await createApiKeysWorkflow(container).run({
        input: { api_keys: [{ title: "UI fixture", type: "publishable", created_by: "" }] },
      })
      await linkSalesChannelsToApiKeyWorkflow(container).run({
        input: { id: keys[0].id, add: [fixture.channels.main] },
      })
      key = keys[0].token
      const customer = await container
        .resolve<ICustomerModuleService>(Modules.CUSTOMER)
        .createCustomers({ email: "ui-owner@example.test" })
      const config = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
      owner = generateJwtToken(
        { actor_id: customer.id, actor_type: "customer", auth_identity_id: "ui_owner", app_metadata: {} },
        { secret: config.projectConfig.http.jwtSecret, expiresIn: "1h" },
      )
      const policy = resolve(output, `ui-policy-${database}.json`)
      writeFileSync(
        policy,
        JSON.stringify({
          version: "policy-snapshot-v1",
          scopes: [
            {
              salesChannelId: fixture.channels.main,
              locale: "vi",
              documents: [
                {
                  sourceId: "returns",
                  documentId: "returns",
                  version: "v1",
                  text: "Đổi trả trong 7 ngày. javascript:alert(1) <script>window.uiInjected=1</script>",
                  demo: true,
                },
              ],
            },
          ],
        }),
      )
      configure("AI_POLICY_DOCUMENTS", policy)
      configure("AI_PYTHON_MEMORY_MODE", "medusa")
      configure("AI_MEMORY_SUBJECT_KEY", randomBytes(32).toString("hex"))
      const port = await new Promise<number>((done) => {
        const s = createServer().listen(0, "127.0.0.1", () => {
          const p = (s.address() as { port: number }).port
          s.close(() => done(p))
        })
      })
      url = `http://127.0.0.1:${port}`
      configure("AI_PYTHON_URL", url)
      configure("AI_SERVICE_TOKEN", randomBytes(32).toString("hex"))
      configure("AI_MEDUSA_TOOL_TOKEN", randomBytes(32).toString("hex"))
      const pythonRoot = resolve("../ai-service")
      child = spawn(
        resolve(pythonRoot, ".venv/bin/python"),
        ["-m", "uvicorn", "ui_test_server:app", "--host", "127.0.0.1", "--port", String(port), "--no-access-log"],
        {
          cwd: pythonRoot,
          env: {
            PATH: process.env.PATH,
            PYTHONPATH: resolve(pythonRoot, "tests"),
            AI_SERVICE_TOKEN: process.env.AI_SERVICE_TOKEN,
            AI_MEDUSA_TOOL_TOKEN: process.env.AI_MEDUSA_TOOL_TOKEN,
            AI_MEDUSA_TOOL_URL: api.defaults.baseURL,
            AI_POLICY_DOCUMENTS: policy,
            AI_TEST_TRACE_PATH: resolve(output, `ui-traces-${database}.jsonl`),
            LANGSMITH_TRACING: "false",
            LANGCHAIN_TRACING_V2: "false",
          },
          stdio: ["ignore", "pipe", "pipe"],
        },
      )
      writeFileSync(
        resolve(output, `ui-started-${database}.json`),
        JSON.stringify({ database, ownedPythonPid: child.pid, ownerPid: process.pid }),
      )
      for (const stream of [child.stdout, child.stderr])
        stream?.on("data", (data) => appendFileSync(resolve(output, `ui-python-${database}.log`), data))
      for (let i = 0; i < 100; i++) {
        try {
          if ((await fetch(`${url}/readyz`)).ok) break
        } catch {}
        await new Promise((done) => setTimeout(done, 50))
      }
      expect((await fetch(`${url}/readyz`)).status).toBe(200)
      controlServer = httpServer(async (req, res) => {
        res.setHeader("Content-Type", "application/json")
        if (req.headers.authorization !== `Bearer ${controlToken}`) {
          res.writeHead(401).end("{}")
          return
        }
        try {
          const service = getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
          if (req.method === "GET" && req.url === "/counts") {
            const counts = await (
              await fetch(`${url}/test/counts`, {
                headers: { authorization: `Bearer ${process.env.AI_SERVICE_TOKEN}` },
              })
            ).json()
            res.end(JSON.stringify({ ...counts, sessions: (await service.listAiConversations({})).length }))
            return
          }
          if (req.method === "POST" && req.url === "/expire") {
            for (const row of await service.listAiConversations({}))
              await service.updateAiConversations({ id: row.id, expires_at: new Date(Date.now() - 1) })
            res.end("{}")
            return
          }
          res.writeHead(404).end("{}")
        } catch {
          res.writeHead(500).end("{}")
        }
      })
      await new Promise<void>((done) => controlServer.listen(0, "127.0.0.1", done))
      controlUrl = `http://127.0.0.1:${(controlServer.address() as { port: number }).port}`
    })
    afterAll(async () => {
      if (controlServer) await new Promise<void>((done) => controlServer.close(() => done()))
      if (child && child.exitCode === null && child.signalCode === null) {
        child.kill("SIGTERM")
        await new Promise<void>((done) => {
          const t = setTimeout(() => child.kill("SIGKILL"), 5000)
          child.once("exit", () => {
            clearTimeout(t)
            done()
          })
        })
      }
      for (const [name, v] of original) {
        if (v === undefined) delete process.env[name]
        else process.env[name] = v
      }
      writeFileSync(
        resolve(output, `ui-resources-${database}.json`),
        JSON.stringify(
          {
            database,
            ownedPythonPid: child?.pid,
            browserPid,
            cases,
            pythonStopped: child?.exitCode !== null || child?.signalCode !== null,
          },
          null,
          2,
        ),
      )
    })
    it("presentation authenticates before malformed/oversized input and rejects identity/context fields", async () => {
      const session = await openSession(),
        path = `/store/ai/sessions/${session.id}/presentation`
      const raw = (body: unknown, headers: Record<string, string>) =>
        api.post(path, body, { headers, validateStatus: () => true, transformRequest: [(v: unknown) => v] })
      for (const body of ["{", "x".repeat(16385)]) {
        expect((await raw(body, { "x-publishable-api-key": key, "content-type": "application/json" })).status).toBe(401)
        expect(
          (
            await raw(body, {
              ...session.headers,
              authorization: "Bearer invalid.jwt.token",
              "content-type": "application/json",
            })
          ).status,
        ).toBe(401)
      }
      expect((await raw("{", { ...session.headers, "content-type": "application/json" })).status).toBe(400)
      expect((await raw("x".repeat(16385), { ...session.headers, "content-type": "application/json" })).status).toBe(
        413,
      )
      const invalid = await api.post(
        path,
        { ...refs, customerId: "forged", salesChannelId: fixture.channels.other },
        { headers: session.headers, validateStatus: () => true },
      )
      expect(invalid.status).toBe(400)
      expect(invalid.data).toEqual({ code: "TURN_INVALID_INPUT", retryable: false })
      cases.push("auth-before-bounded-presentation-body")
    })
    it("current presentation omits foreign/draft products and preserves unknown price/stock", async () => {
      const session = await openSession()
      const r = await api.post(
        `/store/ai/sessions/${session.id}/presentation`,
        {
          ...refs,
          productIds: [
            fixture.products.shirt.id,
            fixture.products.free.id,
            fixture.products.foreign.id,
            fixture.products.draft.id,
          ],
        },
        { headers: session.headers },
      )
      expect(r.data.cards.map((c: { productId: string }) => c.productId)).toEqual([
        fixture.products.shirt.id,
        fixture.products.free.id,
      ])
      expect(r.data.missingProducts).toBe(2)
      expect(r.data.cards[1].quotes[0]).toMatchObject({ amount: null, availability: "unknown" })
      expect(r.headers["cache-control"]).toBe("no-store")
      cases.push("published-channel-price-stock-projection")
    })
    it("filters current session conditions and reads changed region prices rather than old model prose", async () => {
      const session = await openSession(),
        path = `/store/ai/sessions/${session.id}`
      expect(
        (
          await api.post(
            path + "/turns",
            { requestId: "projection_conditions", expectedRevision: 0, message: "tìm áo cotton size M" },
            { headers: session.headers },
          )
        ).data.revision,
      ).toBe(1)
      const body = { ...refs, productIds: [fixture.products.shirt.id, fixture.products.free.id] }
      const before = (await api.post(path + "/presentation", body, { headers: session.headers })).data
      expect(before.cards).toHaveLength(1)
      expect(before.cards[0].quotes).toHaveLength(1)
      expect(before.cards[0].quotes[0]).toMatchObject({
        variantId: fixture.variants.m,
        amount: "500000",
        quantity: 2,
        currency: "VND",
        availability: "available",
      })
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "variant",
        fields: ["id", "price_set.id"],
        filters: { id: fixture.variants.m },
      })
      const pricing = getContainer().resolve<IPricingModuleService>(Modules.PRICING)
      const priceSetId = data[0].price_set!.id
      const prices = await pricing.listPrices({ price_set_id: [priceSetId] }, { relations: ["price_rules"] })
      const payload = (change: boolean) =>
        prices.map((p) => {
          if (!p.currency_code || p.amount === undefined) throw new Error("AI_UI_PRICE_FIXTURE_INVALID")
          return {
            id: p.id,
            currency_code: p.currency_code,
            amount: change && p.currency_code === "vnd" ? 260000 : p.amount,
            rules: Object.fromEntries((p.price_rules ?? []).map((r) => [r.attribute, r.value])),
          }
        })
      try {
        await pricing.updatePriceSets(priceSetId, { prices: payload(true) })
        const current = (await api.post(path + "/presentation", body, { headers: session.headers })).data
        expect(current.cards[0].quotes[0].amount).toBe("520000")
        expect((await api.get(path, { headers: session.headers })).data.session.state.history[1].content).toContain(
          "500000",
        )
      } finally {
        await pricing.updatePriceSets(priceSetId, { prices: payload(false) })
      }
      cases.push("current-conditions-price-refresh-old-prose-labelled")
    })
    it("resetting size conditions remains reset after a persisted session reload", async () => {
      const session = await openSession(),
        path = `/store/ai/sessions/${session.id}`
      await api.post(
        path + "/turns",
        { requestId: "reset_m", expectedRevision: 0, message: "tìm áo cotton size M" },
        { headers: session.headers },
      )
      await api.post(
        path + "/turns",
        { requestId: "reset_compare", expectedRevision: 1, message: "so sánh các áo" },
        { headers: session.headers },
      )
      const saved = (await api.get(path, { headers: session.headers })).data.session.state.conditions
      expect(saved.attributes).toEqual({})
      const r = (
        await api.post(
          path + "/presentation",
          { ...refs, productIds: [fixture.products.shirt.id, fixture.products.free.id] },
          { headers: session.headers },
        )
      ).data
      expect(r.cards).toHaveLength(2)
      cases.push("reset-condition-durable-reload")
    })
    it("replacing preferences removes omitted values rather than deep-merging old consent data", async () => {
      const path = `/store/ai/preferences/${fixture.channels.main}`,
        headers = { "x-publishable-api-key": key, authorization: `Bearer ${owner}` }
      const prior = (await api.get(path, { headers })).data.memory.snapshot
      try {
        const enabled = (
          await api.post(
            path,
            {
              operation: "enable",
              expectedVersion: prior.revision,
              consent: true,
              preferences: { sizes: ["M"], colors: ["blue"], budget: { amount: "300000", currency: "VND" } },
            },
            { headers },
          )
        ).data.memory.snapshot
        const replaced = (
          await api.post(
            path,
            { operation: "replace", expectedVersion: enabled.revision, preferences: { colors: ["red"] } },
            { headers },
          )
        ).data.memory.snapshot
        expect(replaced.preferences).toEqual({ colors: ["red"] })
        expect((await api.get(path, { headers })).data.memory.snapshot.preferences).toEqual({ colors: ["red"] })
        cases.push("preference-replace-removes-omitted-fields")
      } finally {
        const current = (await api.get(path, { headers })).data.memory.snapshot
        await api.delete(path, { headers, data: { expectedVersion: current.revision } })
      }
    })
    it("resolves only current channel citations with exact version and refuses revoked channel", async () => {
      const session = await openSession(),
        path = `/store/ai/sessions/${session.id}/presentation`
      const policyPath = process.env.AI_POLICY_DOCUMENTS!,
        raw = readFileSync(policyPath, "utf8")
      const p = (await loadPolicySnapshot(policyPath, fixture.channels.main)).passages[0]
      const body = { productIds: [], citations: [{ sourceId: p.sourceId, version: p.version, passageId: p.passageId }] }
      expect((await api.post(path, body, { headers: session.headers })).data.sources).toEqual([p])
      try {
        const value = JSON.parse(raw)
        value.scopes[0].documents[0].version = "v2"
        writeFileSync(policyPath, JSON.stringify(value))
        expect((await api.post(path, body, { headers: session.headers })).data).toMatchObject({
          sources: [],
          missingSources: 1,
        })
      } finally {
        writeFileSync(policyPath, raw)
      }
      const channels = getContainer().resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
      try {
        await channels.updateSalesChannels(fixture.channels.main, { is_disabled: true })
        expect((await api.post(path, body, { headers: session.headers, validateStatus: () => true })).status).toBe(401)
      } finally {
        await channels.updateSalesChannels(fixture.channels.main, { is_disabled: false })
      }
      cases.push("exact-current-policy-version-channel-revocation")
    })
    it("runs the isolated Next/Chrome E2E against owned realMedusa/PG/Python", async () => {
      const config = {
        database,
        output,
        backend: api.defaults.baseURL,
        key,
        owner,
        channel: fixture.channels.main,
        cookieKey: randomBytes(32).toString("hex"),
        controlUrl,
        controlToken,
      }
      const browser = spawn(process.execPath, [resolve("../storefront/scripts/ai-browser-runner.cjs")], {
        env: { PATH: process.env.PATH },
        stdio: ["pipe", "pipe", "pipe"],
      })
      browserPid = browser.pid
      browser.stdin!.end(JSON.stringify(config))
      for (const stream of [browser.stdout, browser.stderr])
        stream?.on("data", (data) => appendFileSync(resolve(output, `ui-runner-${database}.log`), data))
      const status = await new Promise((done) => browser.once("exit", (code) => done(code)))
      expect(status).toBe(0)
    })
  },
})
