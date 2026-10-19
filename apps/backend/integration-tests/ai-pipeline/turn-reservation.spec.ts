import { writeFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { resolve } from "node:path"
import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { adapterFixtures } from "./adapter-fixtures"
import { createAiSessionWorkflow } from "../../src/workflows/ai-session"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { TurnClaim } from "../../src/lib/ai/execution/contracts"
import { sha256 } from "../../src/lib/ai/python-bridge/checkpoint"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
const output = resolve(process.env.AI_PYTHON_TEST_EVIDENCE_DIR!)
jest.setTimeout(120000)

medusaIntegrationTestRunner({ dbName, inApp: true, testSuite: ({ getContainer }) => {
  let fixture: Awaited<ReturnType<typeof adapterFixtures>>
  const cases: unknown[] = []
  const service = () => getContainer().resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  beforeAll(async () => { fixture = await adapterFixtures(getContainer()) })
  afterAll(() => writeFileSync(resolve(output, `reservation-db-${dbName}.json`), JSON.stringify({
    level: "real-Medusa-PostgreSQL-reservation-transactions", dbName, cases }, null, 2) + "\n"))
  const input = async (native = false) => {
    const opened = await createAiSessionWorkflow(getContainer()).run({ input: {
      sales: { regionId: fixture.regions.vnd, salesChannelId: fixture.channels.main, currency: "VND" },
      allowedSalesChannelIds: [fixture.channels.main],
    } })
    return { sessionId: opened.result.session.id, credentials: { capability: opened.result.capability,
      allowedSalesChannelIds: [fixture.channels.main] }, requestId: "request_one", expectedRevision: 0,
      message: "private-message-canary", contextDigest: "a".repeat(64), sessionDigest: sha256(opened.result.session),
      memoryDigest: null, native, traceId: "trace_one" }
  }
  const action = (value: Awaited<ReturnType<typeof input>>, reservation: TurnClaim) => ({
    sessionId: value.sessionId, credentials: value.credentials, reservation,
  })
  const answer = (traceId: string) => ({ reply: "Xin chào", productIds: [], citations: [], traceId,
    nextState: { conditions: null, history: [] }, usage: { modelCalls: 1, toolCalls: 0, retries: 0,
      totalMs: 1, inputTokens: null, outputTokens: null, costUsd: null } })
  const commit = (value: Awaited<ReturnType<typeof input>>, claim: TurnClaim) => ({ sessionId: value.sessionId,
    credentials: value.credentials, requestId: value.requestId, expectedRevision: value.expectedRevision,
    message: value.message, result: answer(claim.traceId), reservation: { id: claim.id, fence: claim.fence } })

  it("durably reserves without storing message, capability or preference payload", async () => {
    const value = await input(), claim = await service().reservePythonTurn(value)
    const rows = await service().listAiTurnExecutions({ conversation_id: value.sessionId })
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ status: "reserved", fence: 1, dispatch_count: 0, native: false })
    expect(claim.deadlineAt - claim.startedAt).toBe(20000)
    const raw = JSON.stringify(rows)
    expect(raw).not.toContain(value.message)
    expect(raw).not.toContain(value.credentials.capability)
    expect(raw).not.toContain("preferences")
    cases.push({ case: "durable-minimal-ledger" })
  })
  it("refuses concurrent same-input or other-input execution and changed-input reuse", async () => {
    const value = await input()
    const outcomes = await Promise.allSettled([service().reservePythonTurn(value), service().reservePythonTurn(value)])
    expect(outcomes.filter((x) => x.status === "fulfilled")).toHaveLength(1)
    expect(outcomes.find((x) => x.status === "rejected")).toMatchObject({ reason: { code: "TURN_IN_FLIGHT" } })
    await expect(service().reservePythonTurn({ ...value, requestId: "other" })).rejects.toMatchObject({ code: "TURN_IN_FLIGHT" })
    await expect(service().reservePythonTurn({ ...value, message: "changed" })).rejects.toMatchObject({ code: "SESSION_REQUEST_CONFLICT" })
    expect(await service().listAiTurnExecutions({ conversation_id: value.sessionId })).toHaveLength(1)
    cases.push({ case: "concurrency-one-charge-input-conflict" })
  })
  it("reclaims only an undispatched holder with a new fence and original window", async () => {
    const value = await input(), old = await service().reservePythonTurn(value)
    await service().updateAiTurnExecutions({ id: old.id, owner_until: new Date(Date.now() - 1) })
    const fresh = await service().reservePythonTurn({ ...value, traceId: "new_trace" })
    expect(fresh).toMatchObject({ id: old.id, fence: 2, startedAt: old.startedAt, deadlineAt: old.deadlineAt })
    await expect(service().dispatchPythonTurn(action(value, old))).rejects.toMatchObject({ code: "auth" })
    await service().dispatchPythonTurn(action(value, fresh))
    expect((await service().retrieveAiTurnExecution(old.id)).dispatch_count).toBe(1)
    cases.push({ case: "pre-dispatch-crash-reclaim-fence-window" })
  })
  it("records expired undispatched reservations and never renews the same request", async () => {
    const value = await input(), claim = await service().reservePythonTurn(value)
    await service().updateAiTurnExecutions({ id: claim.id, deadline_at: new Date(Date.now() - 1) })
    await expect(service().reservePythonTurn(value)).rejects.toMatchObject({ code: "TURN_EXPIRED" })
    expect((await service().retrieveAiTurnExecution(claim.id)).status).toBe("expired")
    await expect(service().dispatchPythonTurn(action(value, claim))).rejects.toThrow()
    cases.push({ case: "expired-no-renew" })
  })
  it("allows bounded native transport recovery without resetting deadline or quota", async () => {
    const value = await input(true)
    let claim = await service().reservePythonTurn(value)
    const first = claim
    for (let i = 1; i <= 3; i++) {
      await service().dispatchPythonTurn(action(value, claim))
      await service().failPythonTurn({ ...action(value, claim), code: "network" })
      if (i < 3) {
        claim = await service().reservePythonTurn({ ...value, traceId: "trace_" + i })
        expect(claim).toMatchObject({ id: first.id, fence: i + 1, startedAt: first.startedAt, deadlineAt: first.deadlineAt })
      }
    }
    await expect(service().reservePythonTurn(value)).rejects.toMatchObject({ code: "TURN_TERMINAL" })
    expect(await service().listAiTurnExecutions({ conversation_id: value.sessionId })).toHaveLength(1)
    expect((await service().retrieveAiTurnExecution(first.id)).dispatch_count).toBe(3)
    cases.push({ case: "native-three-deliveries-one-charge-no-reset" })
  })
  it("never reclaims an unknown dispatched outcome after its original deadline", async () => {
    const value = await input(true), claim = await service().reservePythonTurn(value)
    await service().dispatchPythonTurn(action(value, claim))
    await service().updateAiTurnExecutions({ id: claim.id, deadline_at: new Date(Date.now() - 1) })
    await expect(service().reservePythonTurn(value)).rejects.toMatchObject({ code: "TURN_EXPIRED" })
    expect((await service().retrieveAiTurnExecution(claim.id)).status).toBe("ambiguous")
    await expect(service().dispatchPythonTurn(action(value, claim))).rejects.toMatchObject({ code: "auth" })
    expect((await service().retrieveAiTurnExecution(claim.id)).dispatch_count).toBe(1)
    cases.push({ case: "backend-crash-dispatched-unknown-deadline-ambiguity-no-reclaim" })
  })
  it("records stateless lost responses as ambiguous and denies automatic redispatch", async () => {
    const value = await input(), claim = await service().reservePythonTurn(value)
    await service().dispatchPythonTurn(action(value, claim))
    await service().failPythonTurn({ ...action(value, claim), code: "network" })
    expect((await service().retrieveAiTurnExecution(claim.id)).status).toBe("ambiguous")
    await expect(service().reservePythonTurn(value)).rejects.toMatchObject({ code: "TURN_TERMINAL" })
    cases.push({ case: "stateless-ambiguity-no-rerun" })
  })
  it("charges failed distinct requests durably and rejects quota before dispatch", async () => {
    const value = await input()
    for (let i = 0; i < 60; i++) {
      const next = { ...value, requestId: "failed_" + i }
      const claim = await service().reservePythonTurn(next)
      await service().failPythonTurn({ ...action(next, claim), code: "configuration" })
    }
    await expect(service().reservePythonTurn({ ...value, requestId: "sixty_one" })).rejects.toMatchObject({ code: "TURN_QUOTA" })
    const rows = await service().listAiTurnExecutions({ conversation_id: value.sessionId }, { take: 100 })
    expect(rows).toHaveLength(60)
    expect(rows.every((row) => row.dispatch_count === 0)).toBe(true)
    cases.push({ case: "durable-sixty-charge-failed-quota-no-dispatch" })
  })
  it("commits ledger, messages and revision together and preserves ACK-loss replay", async () => {
    const value = await input(), claim = await service().reservePythonTurn(value)
    await service().dispatchPythonTurn(action(value, claim))
    const saved = await service().commitTurn(commit(value, claim))
    expect(saved.revision).toBe(1)
    expect((await service().retrieveAiTurnExecution(claim.id)).status).toBe("committed")
    await service().failPythonTurn({ ...action(value, claim), code: "network" })
    expect((await service().retrieveAiTurnExecution(claim.id)).status).toBe("committed")
    const { result: ignored, reservation: ignoredFence, ...replay } = commit(value, claim)
    expect(await service().findCommittedTurn(replay)).toEqual({ ...saved, replayed: true })
    expect(await service().listAiMessages({ conversation_id: value.sessionId })).toHaveLength(2)
    cases.push({ case: "atomic-commit-ACK-loss-replay" })
  })
  it("rolls back messages, revision and ledger when DB work fails after inserting results", async () => {
    const value = await input(), claim = await service().reservePythonTurn(value)
    await service().dispatchPythonTurn(action(value, claim))
    const module = service(), original = module.updateAiConversations.bind(module)
    const failure = jest.spyOn(module, "updateAiConversations").mockImplementationOnce(async (...args) => {
      await original(...args)
      throw new Error("test-only-commit-failure")
    })
    try { await expect(module.commitTurn(commit(value, claim))).rejects.toThrow("test-only-commit-failure") }
    finally { failure.mockRestore() }
    expect(await module.listAiMessages({ conversation_id: value.sessionId })).toHaveLength(0)
    expect((await module.loadSession(value.sessionId, value.credentials)).revision).toBe(0)
    expect((await module.retrieveAiTurnExecution(claim.id)).status).toBe("dispatching")
    cases.push({ case: "real-PG-transaction-rollback-after-result-insert" })
  })
  it("rejects stale holder commits and attempts to bypass an active reservation", async () => {
    const value = await input(true), first = await service().reservePythonTurn(value)
    await service().dispatchPythonTurn(action(value, first))
    await service().failPythonTurn({ ...action(value, first), code: "network" })
    const next = await service().reservePythonTurn({ ...value, traceId: "fresh" })
    await service().dispatchPythonTurn(action(value, next))
    await expect(service().commitTurn(commit(value, first))).rejects.toMatchObject({ code: "auth" })
    const { reservation: omitted, ...bypass } = commit(value, next)
    await expect(service().commitTurn(bypass)).rejects.toMatchObject({ code: "TURN_IN_FLIGHT" })
    expect(await service().listAiMessages({ conversation_id: value.sessionId })).toHaveLength(0)
    cases.push({ case: "stale-fence-and-unreserved-commit-denied" })
  })
  it("authenticates owner/channel and context/mode before reclaiming or recording a charge", async () => {
    const value = await input(true), claim = await service().reservePythonTurn(value)
    await service().updateAiTurnExecutions({ id: claim.id, owner_until: new Date(Date.now() - 1) })
    for (const patch of [{ credentials: { ...value.credentials, capability: "wrong" } },
      { credentials: { ...value.credentials, allowedSalesChannelIds: [fixture.channels.other] } },
      { contextDigest: "b".repeat(64) }, { native: false }]) {
      await expect(service().reservePythonTurn({ ...value, ...patch })).rejects.toThrow()
    }
    expect((await service().retrieveAiTurnExecution(claim.id)).fence).toBe(1)
    cases.push({ case: "auth-context-mode-no-new-charge" })
  })
  it("deletes execution records with authorized conversation deletion", async () => {
    const value = await input(), claim = await service().reservePythonTurn(value)
    await service().deleteAuthorizedSession({ sessionId: value.sessionId, credentials: value.credentials })
    expect(await service().listAiTurnExecutions({ conversation_id: value.sessionId })).toHaveLength(0)
    await expect(service().dispatchPythonTurn(action(value, claim))).rejects.toThrow()
    cases.push({ case: "conversation-delete-ledger-denial" })
  })
  it("cleans execution records with expired session cleanup", async () => {
    const value = await input()
    await service().reservePythonTurn(value)
    await service().updateAiConversations({ id: value.sessionId, expires_at: new Date(Date.now() - 1) })
    expect(await service().cleanupExpiredSessions()).toBeGreaterThanOrEqual(1)
    expect(await service().listAiTurnExecutions({ conversation_id: value.sessionId })).toHaveLength(0)
    cases.push({ case: "expired-session-ledger-cleanup" })
  })
  it("preserves a dispatched turn and denies redispatch after a separate module process reload", async () => {
    const value = await input(), claim = await service().reservePythonTurn(value)
    await service().dispatchPythonTurn(action(value, claim))
    const child = spawnSync(process.execPath, [require.resolve("ts-node/dist/bin"), "--transpile-only", "--project", "tsconfig.json",
      "integration-tests/ai-turn-reload.ts"], { env: process.env, input: JSON.stringify(value), encoding: "utf8", timeout: 15000 })
    expect(child.status).toBe(0)
    const line = child.stdout.split("\n").find((entry) => entry.startsWith("AI_TURN_RELOAD "))
    expect(line).toBeDefined()
    expect(JSON.parse(line!.slice("AI_TURN_RELOAD ".length))).toEqual({ count: 1, status: "dispatching",
      fence: 1, dispatchCount: 1, denial: "TURN_IN_FLIGHT" })
    cases.push({ case: "durable-dispatch-separate-module-reload", ownedRunnerPid: child.pid })
  })
} })
