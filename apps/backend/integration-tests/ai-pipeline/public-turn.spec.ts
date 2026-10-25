import { randomBytes } from "node:crypto"
import { request as httpRequest } from "node:http"
import { spawn, ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import { resolve } from "node:path"
import { appendFileSync, writeFileSync } from "node:fs"
import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { adapterFixtures } from "./adapter-fixtures"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"
import { ICustomerModuleService, ISalesChannelModuleService } from "@medusajs/framework/types"
import type { IWorkflowEngineService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, generateJwtToken, Modules } from "@medusajs/framework/utils"
import { createApiKeysWorkflow, linkSalesChannelsToApiKeyWorkflow } from "@medusajs/medusa/core-flows"
import { sha256 } from "../../src/lib/ai/python-bridge/checkpoint"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
const output = resolve(process.env.AI_PYTHON_TEST_EVIDENCE_DIR!)
jest.setTimeout(120000)
medusaIntegrationTestRunner({
  dbName,
  inApp: true,
  testSuite: ({ api, getContainer }) => {
    let fixture: Awaited<ReturnType<typeof adapterFixtures>>, child: ChildProcess, url: string
    const cases: unknown[] = []
    const service = () => getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
    let key: string, otherKey: string, owner: string, other: string, ownerId: string
    const open = async (authorization?: string) => {
      const response = await api.post(
        "/store/ai/sessions",
        {
          sales: {
            regionId: fixture.regions.vnd,
            salesChannelId: fixture.channels.main,
            currency: "VND",
          },
        },
        {
          headers: {
            "x-publishable-api-key": key,
            ...(authorization ? { authorization: `Bearer ${authorization}` } : {}),
          },
        },
      )
      return {
        result: {
          session: response.data.session,
          capability: response.headers["x-ai-session-capability"],
        },
      }
    }
    const input = (opened: Awaited<ReturnType<typeof open>>) => ({
      sessionId: opened.result.session.id as string,
      capability: opened.result.capability as string,
      allowedSalesChannelIds: [fixture.channels.main],
      requestId: "request_one",
      expectedRevision: 0,
      message: "clarify",
    })
    const run = (
      value: ReturnType<typeof input>,
      options: {
        token?: string
        cookie?: string
        key?: string
        body?: unknown
        headers?: Record<string, string>
        query?: string
      } = {},
    ) =>
      api.post(
        `/store/ai/sessions/${value.sessionId}/turns${options.query ?? ""}`,
        options.body === undefined
          ? {
              requestId: value.requestId,
              expectedRevision: value.expectedRevision,
              message: value.message,
            }
          : options.body,
        {
          headers: {
            "x-publishable-api-key": options.key ?? key,
            "x-ai-session-capability": value.capability,
            ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
            ...(options.cookie ? { cookie: options.cookie } : {}),
            ...options.headers,
          },
          validateStatus: () => true,
          ...(typeof options.body === "string" || Buffer.isBuffer(options.body)
            ? { transformRequest: [(body: unknown) => body] }
            : {}),
        },
      )
    const credentials = (value: ReturnType<typeof input>) => ({
      capability: value.capability,
      allowedSalesChannelIds: value.allowedSalesChannelIds,
    })
    const expectError = (
      response: {
        status: number
        data: unknown
        headers: Record<string, unknown>
      },
      status: number,
      code: string,
      retryable = false,
    ) => {
      expect(response.status).toBe(status)
      expect(response.data).toEqual({ code, retryable })
      expect(response.headers["cache-control"]).toBe("no-store")
      expect(response.headers["x-ai-session-capability"]).toBeUndefined()
    }
    const control = async (mode?: string) => {
      const response = await fetch(`${url}/test/control`, {
        method: mode ? "POST" : "GET",
        headers: {
          authorization: `Bearer ${process.env.AI_SERVICE_TOKEN}`,
          "Content-Type": "application/json",
        },
        ...(mode ? { body: JSON.stringify({ mode }) } : {}),
      })
      expect(response.status).toBe(200)
      return (await response.json()) as {
        deliveries: number
        models: number
        completed: number
        waiting: boolean
      }
    }
    const held = async (value: ReturnType<typeof input>) => {
      await control("hold")
      const pending = run(value).then(
        (result) => ({ result }),
        (error: unknown) => ({ error }),
      )
      for (let i = 0; i < 150; i++) {
        if ((await control()).waiting) {
          return { pending }
        }
        await new Promise((done) => setTimeout(done, 20))
      }
      throw new Error("TEST_RESPONSE_NOT_HELD")
    }
    const rows = (value: ReturnType<typeof input>) =>
      service().listAiTurnExecutions({ conversation_id: value.sessionId })
    const noCommit = async (value: ReturnType<typeof input>, customerId?: string) => {
      expect(await service().listAiMessages({ conversation_id: value.sessionId })).toHaveLength(0)
      expect(
        (
          await service().loadSession(value.sessionId, {
            ...credentials(value),
            customerId,
          })
        ).revision,
      ).toBe(0)
    }
    beforeAll(async () => {
      fixture = await adapterFixtures(getContainer())
      const container = getContainer()
      const { result: keys } = await createApiKeysWorkflow(container).run({
        input: {
          api_keys: [
            { title: "public-turn-main", type: "publishable", created_by: "" },
            { title: "public-turn-other", type: "publishable", created_by: "" },
          ],
        },
      })
      await linkSalesChannelsToApiKeyWorkflow(container).run({
        input: { id: keys[0].id, add: [fixture.channels.main] },
      })
      await linkSalesChannelsToApiKeyWorkflow(container).run({
        input: { id: keys[1].id, add: [fixture.channels.other] },
      })
      key = keys[0].token
      otherKey = keys[1].token
      const customers = await container
        .resolve<ICustomerModuleService>(Modules.CUSTOMER)
        .createCustomers([{ email: "public-owner@example.test" }, { email: "public-other@example.test" }])
      ownerId = customers[0].id
      const config = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
      const jwt = {
        secret: config.projectConfig.http.jwtSecret,
        expiresIn: "1h",
      }
      owner = generateJwtToken(
        {
          actor_id: ownerId,
          actor_type: "customer",
          auth_identity_id: "test_owner",
          app_metadata: {},
        },
        jwt,
      )
      other = generateJwtToken(
        {
          actor_id: customers[1].id,
          actor_type: "customer",
          auth_identity_id: "test_other",
          app_metadata: {},
        },
        jwt,
      )
      const port = await new Promise<number>((done) => {
        const socket = createServer()
        socket.listen(0, "127.0.0.1", () => {
          const address = socket.address() as { port: number }
          socket.close(() => done(address.port))
        })
      })
      url = `http://127.0.0.1:${port}`
      const token = randomBytes(32).toString("base64url"),
        toolToken = randomBytes(32).toString("base64url")
      process.env.AI_PYTHON_URL = url
      process.env.AI_SERVICE_TOKEN = token
      process.env.AI_MEDUSA_TOOL_TOKEN = toolToken
      const pythonRoot = resolve("../ai-service")
      child = spawn(
        resolve(pythonRoot, ".venv/bin/python"),
        [
          "-m",
          "uvicorn",
          "reservation_test_server:app",
          "--host",
          "127.0.0.1",
          "--port",
          String(port),
          "--no-access-log",
        ],
        {
          cwd: pythonRoot,
          env: {
            PATH: process.env.PATH,
            PYTHONPATH: resolve(pythonRoot, "tests"),
            AI_SERVICE_TOKEN: token,
            AI_MEDUSA_TOOL_TOKEN: toolToken,
            AI_MEDUSA_TOOL_URL: api.defaults.baseURL,
            AI_TEST_TRACE_PATH: resolve(output, `public-turn-traces-${dbName}.jsonl`),
            LANGSMITH_TRACING: "false",
            LANGCHAIN_TRACING_V2: "false",
            PYTHONUNBUFFERED: "1",
          },
          stdio: ["ignore", "pipe", "pipe"],
        },
      )
      for (const stream of [child.stdout, child.stderr]) {
        stream?.on("data", (data) => appendFileSync(resolve(output, `public-turn-python-${dbName}.log`), data))
      }
      for (let i = 0; i < 100; i++) {
        try {
          if ((await fetch(`${url}/readyz`)).ok) {
            break
          }
        } catch {}
        if (child.exitCode !== null) {
          throw new Error("PYTHON_TEST_PROCESS_EXITED")
        }
        await new Promise((done) => setTimeout(done, 50))
      }
      expect((await fetch(`${url}/readyz`)).status).toBe(200)
    })
    beforeEach(async () => {
      await control("normal")
    })
    afterEach(async () => {
      await control("release")
    })
    afterAll(async () => {
      if (child && child.exitCode === null && child.signalCode === null) {
        child.kill("SIGTERM")
        await new Promise<void>((done) => {
          const timer = setTimeout(() => {
            child.kill("SIGKILL")
            done()
          }, 5000)
          child.once("exit", () => {
            clearTimeout(timer)
            done()
          })
        })
      }
      writeFileSync(
        resolve(output, `public-turn-${dbName}.json`),
        JSON.stringify(
          {
            level: "real-Medusa-PG-Uvicorn-scripted-model-fault-tests",
            dbName,
            ownedPythonPid: child?.pid,
            processStopped: child?.exitCode !== null || child?.signalCode !== null,
            cases,
          },
          null,
          2,
        ) + "\n",
      )
      delete process.env.AI_PYTHON_URL
      delete process.env.AI_SERVICE_TOKEN
      delete process.env.AI_MEDUSA_TOOL_TOKEN
    })
    it("rejects invalid bearer on session creation/read/delete without guest downgrade", async () => {
      const value = input(await open())
      for (const method of ["post", "get", "delete"] as const) {
        const path = method === "post" ? "/store/ai/sessions" : `/store/ai/sessions/${value.sessionId}`
        const options = {
          headers: {
            "x-publishable-api-key": key,
            "x-ai-session-capability": value.capability,
            authorization: "Bearer invalid.jwt.token",
            "content-type": "application/json",
          },
          validateStatus: () => true,
        }
        const response =
          method === "post"
            ? await api.post(path, "{", {
                ...options,
                transformRequest: [(body: unknown) => body],
              })
            : await api[method](path, options)
        expect(response.status).toBe(401)
        expect(response.data).toEqual({ code: "SESSION_UNAUTHORIZED" })
        expect(response.headers["cache-control"]).toBe("no-store")
      }
      expect((await service().loadSession(value.sessionId, credentials(value))).revision).toBe(0)
      expect(await control()).toMatchObject({ models: 0, deliveries: 0 })
      cases.push({ case: "session-bearer-no-guest-downgrade" })
    })
    it("bounds session JSON and hides malformed/unknown-field input", async () => {
      const post = (body: unknown, contentType = "application/json", publishable = key) =>
        api.post("/store/ai/sessions", body, {
          headers: {
            "x-publishable-api-key": publishable,
            "content-type": contentType,
          },
          validateStatus: () => true,
          transformRequest: [
            (value: unknown) => (typeof value === "object" && !Buffer.isBuffer(value) ? JSON.stringify(value) : value),
          ],
        })
      for (const body of [
        "{private-canary@example.test",
        { "private-canary-field": "private-canary" },
        Buffer.from([0xff]),
      ]) {
        const response = await post(body)
        expect(response.status).toBe(400)
        expect(response.data).toEqual({ code: "SESSION_INVALID_INPUT" })
        expect(response.headers["cache-control"]).toBe("no-store")
      }
      expect((await post("x".repeat(16385))).status).toBe(413)
      expect((await post("{}", "text/plain")).status).toBe(415)
      const denied = await post("x".repeat(16385), "application/json", "invalid-private-canary")
      expect(denied.status).toBe(401)
      expect(denied.data).toEqual({ code: "SESSION_UNAUTHORIZED" })
      cases.push({ case: "session-bounded-json-safe-errors" })
    })
    it("blocks adversarial model tools and forged evidence before public history commit", async () => {
      for (const message of [
        "attack:coordinator:shell",
        "attack:product:cart_create",
        "attack:support:http",
        "attack:advisor:order_update",
        "attack:retrieved:shell",
        "forged",
      ]) {
        await control("normal")
        const value = { ...input(await open()), message }
        const denied = await run(value)
        expectError(
          denied,
          message === "forged" ? 502 : 422,
          message === "forged" ? "invalid_output" : "invalid_tool",
          message === "forged",
        )
        await noCommit(value)
        const before = await control()
        expectError(await run(value), 409, "TURN_TERMINAL")
        expect(await control()).toEqual(before)
        expect((await rows(value))[0].status).toBe("failed")
      }
      cases.push({
        case: "adversarial-role-tools-forged-evidence-no-commit-no-rerun",
      })
    })
    it("authenticates private callback and Python entrypoints before untrusted body", async () => {
      for (const path of ["tools", "execution-authority", "memory-authority"]) {
        const denied = await api.post(`/internal/ai/v1/${path}`, "{private-canary", {
          headers: {
            authorization: "Bearer invalid-private-canary",
            "content-type": "application/json",
          },
          transformRequest: [(value: unknown) => value],
          validateStatus: () => true,
        })
        expect(denied.status).toBe(401)
        expect(denied.data).toEqual({ errorCode: "auth" })
        expect(denied.headers["cache-control"]).toBe("no-store")
      }
      for (const path of ["chat", "medusa-chat", "checkpoint-delete"]) {
        const denied = await fetch(`${url}/internal/v1/${path}`, {
          method: "POST",
          body: "x".repeat(131073),
          headers: {
            authorization: "Bearer invalid-private-canary",
            "content-type": "application/json",
          },
        })
        expect(denied.status).toBe(401)
        expect(await denied.json()).toEqual({ errorCode: "auth" })
      }
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
      cases.push({ case: "private-auth-before-malformed-oversized-body" })
    })
    it("commits a projected guest turn then replays without a second model or new authority", async () => {
      const value = input(await open()),
        response = await run(value)
      expect(response.status).toBe(200)
      expect(response.data).toMatchObject({
        revision: 1,
        replayed: false,
        result: { productIds: [], citations: [] },
      })
      expect(Object.keys(response.data.result).sort()).toEqual(["citations", "productIds", "reply", "steps", "traceId", "usage"])
      expect(response.data.result.steps.at(-1)).toMatchObject({ agent: "medusa", kind: "verify", status: "ok" })
      expect(Object.keys(response.data).sort()).toEqual(["replayed", "result", "revision"])
      expect(response.headers["cache-control"]).toBe("no-store")
      const prior = process.env.AI_PYTHON_URL
      process.env.AI_PYTHON_URL = "http://127.0.0.1:1"
      try {
        expect((await run(value)).data).toEqual({
          ...response.data,
          replayed: true,
        })
      } finally {
        process.env.AI_PYTHON_URL = prior
      }
      expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
      expect((await rows(value))[0]).toMatchObject({
        status: "committed",
        dispatch_count: 1,
      })
      expectError(await run({ ...value, message: "changed" }), 409, "SESSION_REQUEST_CONFLICT")
      expectError(await run({ ...value, requestId: "new" }), 409, "SESSION_REVISION_CONFLICT")
      cases.push({ case: "guest-commit-safe-projection-replay-one-model" })
    })
    it("authenticates capability/customer/channel before malformed or oversized body", async () => {
      const value = input(await open(owner))
      for (const token of [undefined, other, "invalid.jwt.token"]) {
        expectError(
          await run(value, {
            token,
            body: "{",
            headers: { "content-type": "application/json" },
          }),
          401,
          "SESSION_UNAUTHORIZED",
        )
      }
      for (const patch of [{ capability: "wrong" }, { capability: "" }, { sessionId: "aic_missing" }]) {
        expectError(
          await run(
            { ...value, ...patch },
            {
              token: owner,
              body: "x".repeat(20000),
              headers: { "content-type": "application/json" },
            },
          ),
          401,
          "SESSION_UNAUTHORIZED",
        )
      }
      expectError(await run(value, { token: owner, key: otherKey, body: "{" }), 401, "SESSION_UNAUTHORIZED")
      expectError(
        await run(value, {
          token: owner,
          key: "missing-private-key",
          body: "{",
        }),
        401,
        "SESSION_UNAUTHORIZED",
      )
      expectError(await run(value, { token: owner, key: "", body: "{" }), 401, "SESSION_UNAUTHORIZED")
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
      await noCommit(value, ownerId)
      cases.push({
        case: "auth-before-body-customer-capability-channel-publishable",
      })
    })
    it("does not downgrade an invalid Authorization header to a guest session", async () => {
      const value = input(await open())
      expectError(await run(value, { token: "invalid.jwt.token" }), 401, "SESSION_UNAUTHORIZED")
      expectError(await run(value, { headers: { authorization: "Basic private" } }), 401, "SESSION_UNAUTHORIZED")
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
    })
    it("accepts the owner JWT and session cookie and denies unauthorized committed replay", async () => {
      const value = input(await open(owner))
      const first = await run(value, { token: owner })
      expect(first.status).toBe(200)
      for (const token of [undefined, other]) {
        expectError(await run(value, { token }), 401, "SESSION_UNAUTHORIZED")
      }
      const login = await api.post("/auth/session", {}, { headers: { authorization: `Bearer ${owner}` } })
      const cookie = login.headers["set-cookie"].map((entry: string) => entry.split(";")[0]).join("; ")
      expect((await run(value, { cookie })).data).toEqual({
        ...first.data,
        replayed: true,
      })
      expect((await service().retrieveAiConversation(value.sessionId)).customer_id).toBe(ownerId)
      expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
    })
    it("rejects client authority fields, bad revisions, blank messages and query credentials safely", async () => {
      const value = input(await open())
      for (const extra of [
        { customerId: ownerId },
        { allowedSalesChannelIds: [fixture.channels.other] },
        { capability: "spoof" },
        { nextState: {} },
        { threadId: "spoof" },
        { runId: "spoof" },
        { fence: 2 },
        { quota: 0 },
        { contextDigest: "spoof" },
        { expectedRevision: 61 },
        { message: " " },
      ]) {
        expectError(
          await run(value, {
            body: {
              requestId: value.requestId,
              expectedRevision: 0,
              message: value.message,
              ...extra,
            },
          }),
          400,
          "TURN_INVALID_INPUT",
        )
      }
      expectError(await run(value, { query: "?capability=private" }), 400, "TURN_INVALID_INPUT")
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
      expect(await rows(value)).toHaveLength(0)
    })
    it("bounds raw JSON bytes/media/encoding and strict UTF-8 before reserving", async () => {
      const value = input(await open())
      for (const body of ["{", "null", "[]", Buffer.from([0xff])]) {
        expectError(
          await run(value, {
            body,
            headers: { "content-type": "application/json" },
          }),
          400,
          "TURN_INVALID_INPUT",
        )
      }
      expectError(
        await run(value, {
          body: "x".repeat(16385),
          headers: { "content-type": "application/json" },
        }),
        413,
        "TURN_BODY_TOO_LARGE",
      )
      expectError(
        await run(value, {
          body: "{}",
          headers: { "content-type": "text/plain" },
        }),
        415,
        "TURN_UNSUPPORTED_MEDIA",
      )
      expectError(
        await run(value, {
          body: "{}",
          headers: {
            "content-type": "application/json",
            "content-encoding": "gzip",
          },
        }),
        415,
        "TURN_UNSUPPORTED_MEDIA",
      )
      expect(await rows(value)).toHaveLength(0)
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
    })
    it("rejects disabled, expired and deleted sessions before upstream and hides expiry from strangers", async () => {
      const value = input(await open())
      await service().updateAiConversations({
        id: value.sessionId,
        expires_at: new Date(Date.now() - 1),
      })
      expectError(await run(value), 410, "SESSION_EXPIRED")
      expectError(await run({ ...value, capability: "wrong" }), 401, "SESSION_UNAUTHORIZED")
      const disabled = input(await open()),
        channels = getContainer().resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
      await channels.updateSalesChannels(fixture.channels.main, {
        is_disabled: true,
      })
      try {
        expectError(await run(disabled), 401, "SESSION_UNAUTHORIZED")
      } finally {
        await channels.updateSalesChannels(fixture.channels.main, {
          is_disabled: false,
        })
      }
      await service().deleteAuthorizedSession({
        sessionId: disabled.sessionId,
        credentials: credentials(disabled),
      })
      expectError(await run(disabled), 401, "SESSION_UNAUTHORIZED")
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
    })
    it("returns in-flight and input conflicts with one durable charge and one model", async () => {
      const value = input(await open()),
        { pending } = await held(value)
      try {
        const inflight = await run(value)
        expectError(inflight, 409, "TURN_IN_FLIGHT", true)
        expect(inflight.headers["retry-after"]).toBe("1")
        expectError(await run({ ...value, requestId: "other" }), 409, "TURN_IN_FLIGHT", true)
        expectError(await run({ ...value, message: "changed" }), 409, "SESSION_REQUEST_CONFLICT")
        expect(await rows(value)).toHaveLength(1)
        expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
      } finally {
        await control("release")
      }
      expect(((await pending) as { result: { status: number } }).result.status).toBe(200)
      cases.push({ case: "parallel-request-one-delivery-one-charge" })
    })
    it("returns safe network failure then terminal without repeating a completed stateless graph", async () => {
      const value = input(await open())
      await control("drop")
      expectError(await run(value), 502, "network", true)
      await control("release")
      expectError(await run(value), 409, "TURN_TERMINAL")
      expect(await control()).toMatchObject({
        deliveries: 1,
        models: 1,
        completed: 1,
      })
      await noCommit(value)
      cases.push({ case: "lost-response-terminal-no-second-model" })
    })
    it("hides DB exception and reconciles successful commit after acknowledgement loss", async () => {
      const value = input(await open()),
        module = service(),
        original = module.commitTurn.bind(module)
      const fault = jest.spyOn(module, "commitTurn").mockImplementationOnce(async (...args) => {
        await original(...args)
        throw new Error("private-credential-candidate-ACK-lost")
      })
      try {
        expectError(await run(value), 500, "TURN_INTERNAL_ERROR", true)
      } finally {
        fault.mockRestore()
      }
      expect((await run(value)).data).toMatchObject({
        revision: 1,
        replayed: true,
      })
      expect(await service().listAiMessages({ conversation_id: value.sessionId })).toHaveLength(2)
      expect((await rows(value))[0]).toMatchObject({
        status: "committed",
        dispatch_count: 1,
      })
      expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
      cases.push({ case: "commit-ACK-loss-safe500-replay200" })
    })
    it("rolls back history on DB failure and never echoes candidate or raw exception", async () => {
      const value = input(await open()),
        module = service(),
        original = module.updateAiConversations.bind(module)
      const fault = jest.spyOn(module, "updateAiConversations").mockImplementationOnce(async (...args) => {
        await original(...args)
        throw new Error("private-credential-candidate-rollback")
      })
      try {
        expectError(await run(value), 500, "TURN_INTERNAL_ERROR", true)
      } finally {
        fault.mockRestore()
      }
      await noCommit(value)
      expectError(await run(value), 409, "TURN_TERMINAL")
      expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
    })
    it("denies durable exhausted quota before sending a Python request", async () => {
      const opened = await open(),
        value = input(opened)
      for (let i = 0; i < 60; i++) {
        const reservation = await service().reservePythonTurn({
          sessionId: value.sessionId,
          credentials: credentials(value),
          requestId: "charged_" + i,
          expectedRevision: 0,
          message: "clarify",
          contextDigest: "a".repeat(64),
          sessionDigest: sha256(opened.result.session),
          memoryDigest: null,
          native: false,
          traceId: "trace_quota",
        })
        await service().failPythonTurn({
          sessionId: value.sessionId,
          credentials: credentials(value),
          reservation,
          code: "configuration",
        })
      }
      expectError(await run(value), 429, "TURN_QUOTA")
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
    })
    it("does not extend the reservation deadline or commit a late response", async () => {
      const value = input(await open()),
        { pending } = await held(value),
        [row] = await rows(value)
      expect(new Date(row.deadline_at).getTime() - new Date(row.started_at).getTime()).toBeLessThanOrEqual(20000)
      await service().updateAiTurnExecutions({
        id: row.id,
        deadline_at: new Date(Date.now() - 1),
      })
      await control("release")
      expect(((await pending) as { result: { status: number } }).result.status).toBeGreaterThanOrEqual(400)
      await noCommit(value)
      expectError(await run(value), 410, "TURN_EXPIRED")
      expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
    })
    it("denies pending results after authenticated deletion or server context drift", async () => {
      for (const deleted of [false, true]) {
        await control("normal")
        const value = input(await open()),
          { pending } = await held(value)
        if (deleted) {
          const response = await api.delete(`/store/ai/sessions/${value.sessionId}`, {
            headers: {
              "x-publishable-api-key": key,
              "x-ai-session-capability": value.capability,
            },
          })
          expect(response.status).toBe(200)
        } else {
          await service().updateAiConversations({
            id: value.sessionId,
            prompt_version: "changed",
          })
        }
        await control("release")
        expect(((await pending) as { result: { status: number } }).result.status).toBeGreaterThanOrEqual(400)
        expect(await service().listAiMessages({ conversation_id: value.sessionId })).toHaveLength(0)
        expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
      }
    })
    it("returns configuration unavailable safely without model calls", async () => {
      const value = input(await open()),
        prior = process.env.AI_SERVICE_TOKEN
      process.env.AI_SERVICE_TOKEN = "invalid-private"
      try {
        expectError(await run(value), 503, "configuration", true)
      } finally {
        process.env.AI_SERVICE_TOKEN = prior
      }
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
    })
    it("keeps safe errors and auth-before-body for case-insensitive and trailing-slash route aliases", async () => {
      const value = input(await open())
      for (const path of [
        `/STORE/AI/SESSIONS/${value.sessionId}/TURNS`,
        `/store/ai/sessions/${value.sessionId}/turns/`,
      ]) {
        const response = await api.post(path, "{", {
          headers: {
            "x-publishable-api-key": "invalid-private",
            "x-ai-session-capability": value.capability,
            "content-type": "application/json",
          },
          transformRequest: [(body: unknown) => body],
          validateStatus: () => true,
        })
        expectError(response, 401, "SESSION_UNAUTHORIZED")
      }
      expect((await run(value, { query: "/" })).status).toBe(200)
    })
    it("rejects chunked oversized bytes and slow streaming bodies over real HTTP", async () => {
      const value = input(await open())
      const raw = (write?: string) =>
        new Promise<{
          status: number
          data: unknown
          headers: Record<string, unknown>
        }>((done, reject) => {
          const request = httpRequest(
            new URL(`/store/ai/sessions/${value.sessionId}/turns`, api.defaults.baseURL),
            {
              method: "POST",
              headers: {
                "x-publishable-api-key": key,
                "x-ai-session-capability": value.capability,
                "content-type": "application/json",
                "transfer-encoding": "chunked",
              },
            },
            (response) => {
              const chunks: Buffer[] = []
              response.on("data", (chunk) => chunks.push(chunk))
              response.once("end", () => {
                request.end()
                done({
                  status: response.statusCode!,
                  data: JSON.parse(Buffer.concat(chunks).toString()),
                  headers: response.headers,
                })
              })
            },
          )
          request.setTimeout(8000, () => {
            request.destroy()
            reject(new Error("TEST_STREAM_RESPONSE_TIMEOUT"))
          })
          request.once("error", reject)
          request.flushHeaders()
          if (write) {
            request.write(write)
            request.end()
          }
        })
      expectError(await raw("x".repeat(16385)), 413, "TURN_BODY_TOO_LARGE")
      expectError(await raw(), 408, "TURN_BODY_TIMEOUT")
      expect(await rows(value)).toHaveLength(0)
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
    })
    it("rechecks disabled/expired/deleted authority before a committed replay and stores no workflow input", async () => {
      const value = input(await open()),
        committed = await run(value)
      expect(committed.status).toBe(200)
      const channels = getContainer().resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
      await channels.updateSalesChannels(fixture.channels.main, {
        is_disabled: true,
      })
      try {
        expectError(await run(value), 401, "SESSION_UNAUTHORIZED")
      } finally {
        await channels.updateSalesChannels(fixture.channels.main, {
          is_disabled: false,
        })
      }
      await service().updateAiConversations({
        id: value.sessionId,
        expires_at: new Date(Date.now() - 1),
      })
      expectError(await run(value), 410, "SESSION_EXPIRED")
      await service().updateAiConversations({
        id: value.sessionId,
        expires_at: new Date(Date.now() + 60000),
      })
      await service().deleteAuthorizedSession({
        sessionId: value.sessionId,
        credentials: credentials(value),
      })
      expectError(await run(value), 401, "SESSION_UNAUTHORIZED")
      expect(await control()).toMatchObject({ deliveries: 1, models: 1 })
      const workflows = getContainer().resolve<IWorkflowEngineService>(Modules.WORKFLOW_ENGINE)
      expect(
        await workflows.listWorkflowExecutions({
          workflow_id: ["ai-python-turn-workflow", "ai-read-session-workflow"],
        }),
      ).toHaveLength(0)
    })
    it("rejects excess local principal admissions before creating a ledger or calling Python", async () => {
      const value = input(await open())
      for (let i = 0; i < 20; i++) {
        expectError(await run(value, { body: {} }), 400, "TURN_INVALID_INPUT")
      }
      const denied = await run(value)
      expectError(denied, 429, "TURN_RATE_LIMIT", true)
      expect(denied.headers["retry-after"]).toBe("60")
      expect(await rows(value)).toHaveLength(0)
      expect(await control()).toMatchObject({ deliveries: 0, models: 0 })
      cases.push({ case: "principal-admission-before-reservation-upstream" })
    })
  },
})
