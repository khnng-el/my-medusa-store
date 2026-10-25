import { randomBytes } from "node:crypto"
import { Context } from "@medusajs/framework/types"
import { EntityManager } from "@medusajs/framework/mikro-orm/knex"
import { LockMode } from "@medusajs/framework/mikro-orm/core"
import { InjectManager, InjectTransactionManager, MedusaContext, MedusaService } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { ChatResultSchema, ConversationStateSchema, IdSchema } from "../../lib/ai/contracts"
import AiConversation from "./models/conversation"
import AiMessage from "./models/message"
import AiPreference from "./models/preference"
import AiTurnExecution from "./models/turn-execution"
import {
  TurnReserveSchema,
  TurnReserveInput,
  TurnClaim,
  TurnActionSchema,
  TurnAction,
  TurnError,
} from "../../lib/ai/execution/contracts"
import { AiErrorCodeSchema, AiErrorCode } from "../../lib/ai/errors"
import { sha256 } from "../../lib/ai/python-bridge/checkpoint"
import { activeTurn, assertTurn, dispatchTurn, failTurn, lockTurn, reserveTurn } from "./turn-execution-service"
import {
  PreferenceChangeSchema,
  PreferenceDeleteSchema,
  MemoryEnvelope,
  MemorySnapshot,
  memoryFromEnv,
  assertMemoryCurrent,
} from "../../lib/ai/memory/contracts"
import { sameWireValue } from "../../lib/ai/python-bridge/contracts"
import { AiError } from "../../lib/ai/errors"
import {
  PreferenceIdentity,
  initializePreference,
  lockedPreference,
  preferenceSnapshot,
  expirePreference,
  changePreference,
  resolvePreferenceIdentity,
} from "./preference-service"
import { LeaseRegistry } from "../../lib/ai/python-bridge/lease"
import { runtimeConfiguration } from "../../lib/ai/runtime-configuration"
import {
  authorizeSession,
  CommitTurnSchema,
  Credentials,
  hashValue,
  OpenSessionSchema,
  PersistedTurn,
  SessionError,
  SESSION_MAX_TURNS,
  SESSION_RETENTION_MS,
  SessionRecord,
  sessionView,
  SessionView,
} from "./contracts"

class AiConversationModuleService extends MedusaService({ AiConversation, AiMessage, AiPreference, AiTurnExecution }) {
  readonly pythonToolLeases = new LeaseRegistry()
  @InjectManager()
  async reservePythonTurn(value: unknown, @MedusaContext() context: Context<EntityManager> = {}): Promise<TurnClaim> {
    const result = await this.reservePythonTurn_(TurnReserveSchema.parse(value), context)
    if ("errorCode" in result) {
      throw new TurnError(result.errorCode)
    }
    return result
  }

  @InjectTransactionManager()
  protected async reservePythonTurn_(input: TurnReserveInput, @MedusaContext() context: Context<EntityManager> = {}) {
    const row = await this.lockTurnSession(input.sessionId, input.credentials, context)
    if (row.revision !== input.expectedRevision) {
      throw new SessionError("SESSION_REVISION_CONFLICT")
    }
    if (row.revision >= SESSION_MAX_TURNS) {
      throw new SessionError("SESSION_LIMIT")
    }
    if (row.configuration_id !== runtimeConfiguration().configurationId) {
      throw new AiError("configuration")
    }
    const memory = await this.loadSessionMemory(row.id, input.credentials, context)
    if (input.sessionDigest !== sha256(sessionView(row)) || input.memoryDigest !== (memory ? sha256(memory) : null)) {
      throw new AiError("auth")
    }
    return reserveTurn(this, input, row, context)
  }

  @InjectTransactionManager()
  protected async lockTurnSession(
    id: string,
    credentials: Credentials,
    @MedusaContext() context: Context<EntityManager> = {},
  ): Promise<SessionRecord> {
    const row = await context.transactionManager!.findOne<SessionRecord>(
      "AiConversation",
      { id, deleted_at: null },
      { lockMode: LockMode.PESSIMISTIC_WRITE, refresh: true },
    )
    authorizeSession(row, credentials)
    return row
  }

  @InjectManager()
  async dispatchPythonTurn(value: unknown, @MedusaContext() context: Context<EntityManager> = {}): Promise<void> {
    return this.dispatchPythonTurn_(TurnActionSchema.parse(value), context)
  }

  @InjectTransactionManager()
  protected async dispatchPythonTurn_(
    input: TurnAction,
    @MedusaContext() context: Context<EntityManager> = {},
  ): Promise<void> {
    const session = await this.lockTurnSession(input.sessionId, input.credentials, context)
    const row = await lockTurn(input.reservation.id, session.id, context)
    const memory = await this.loadSessionMemory(session.id, input.credentials, context)
    await dispatchTurn(
      this,
      row,
      input.reservation,
      sha256(sessionView(session)),
      memory ? sha256(memory) : null,
      context,
    )
  }

  @InjectManager()
  async assertPythonTurn(value: unknown, @MedusaContext() context: Context<EntityManager> = {}): Promise<void> {
    return this.assertPythonTurn_(TurnActionSchema.parse(value), context)
  }

  @InjectTransactionManager()
  protected async assertPythonTurn_(
    input: TurnAction,
    @MedusaContext() context: Context<EntityManager> = {},
  ): Promise<void> {
    const session = await this.lockTurnSession(input.sessionId, input.credentials, context)
    const row = await lockTurn(input.reservation.id, session.id, context)
    const memory = await this.loadSessionMemory(session.id, input.credentials, context)
    assertTurn(
      row,
      input.reservation,
      sha256(sessionView(session)),
      memory ? sha256(memory) : null,
      input.reservation.traceId,
    )
  }

  @InjectManager()
  async failPythonTurn(value: unknown, @MedusaContext() context: Context<EntityManager> = {}): Promise<void> {
    const parsed = TurnActionSchema.extend({ code: AiErrorCodeSchema }).parse(value)
    return this.failPythonTurn_(parsed, context)
  }

  @InjectTransactionManager()
  protected async failPythonTurn_(
    input: TurnAction & { code: AiErrorCode },
    @MedusaContext() context: Context<EntityManager> = {},
  ): Promise<void> {
    const session = await this.lockTurnSession(input.sessionId, input.credentials, context)
    const row = await lockTurn(input.reservation.id, session.id, context)
    await failTurn(this, row, input.reservation, input.code, context)
  }
  @InjectManager()
  async readPreference(
    identity: PreferenceIdentity,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<MemorySnapshot> {
    const { subject, channel } = resolvePreferenceIdentity(identity)
    await initializePreference(this, subject, channel, sharedContext)
    return this.readPreference_(subject, channel, sharedContext)
  }

  @InjectTransactionManager()
  protected async readPreference_(
    subject: string,
    channel: string,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<MemorySnapshot> {
    const row = await lockedPreference(subject, channel, sharedContext)
    return preferenceSnapshot(await expirePreference(this, row, sharedContext))
  }

  @InjectManager()
  async updatePreference(
    identity: PreferenceIdentity,
    value: unknown,
    deleting = false,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<MemorySnapshot> {
    const change = deleting
      ? { operation: "delete" as const, ...PreferenceDeleteSchema.parse(value) }
      : PreferenceChangeSchema.parse(value)
    const { subject, channel } = resolvePreferenceIdentity(identity)
    await initializePreference(this, subject, channel, sharedContext)
    return this.updatePreference_(subject, channel, change, sharedContext)
  }

  @InjectTransactionManager()
  protected async updatePreference_(
    subject: string,
    channel: string,
    change: Parameters<typeof changePreference>[2],
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<MemorySnapshot> {
    const row = await lockedPreference(subject, channel, sharedContext)
    return preferenceSnapshot(await changePreference(this, row, change, sharedContext))
  }

  @InjectManager()
  async cleanupExpiredPreferences(
    batchSize = 100,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<number> {
    return this.cleanupExpiredPreferences_(z.number().int().min(1).max(100).parse(batchSize), sharedContext)
  }

  @InjectTransactionManager()
  protected async cleanupExpiredPreferences_(
    batchSize: number,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<number> {
    const rows = await this.listAiPreferences(
      { enabled: true, expires_at: { $lte: new Date() } },
      { take: batchSize, order: { expires_at: "ASC", id: "ASC" } },
      sharedContext,
    )
    let removed = 0
    for (const candidate of rows) {
      const row = await lockedPreference(candidate.id, candidate.sales_channel_id, sharedContext)
      const revision = row.revision
      const expired = await expirePreference(this, row, sharedContext)
      if (expired.revision !== revision) {
        removed++
      }
    }
    return removed
  }
  @InjectManager()
  async deleteAuthorizedSession(
    input: { sessionId: string; credentials: Credentials },
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<void> {
    return this.deleteAuthorizedSession_(input, sharedContext)
  }

  @InjectTransactionManager()
  protected async deleteAuthorizedSession_(
    input: { sessionId: string; credentials: Credentials },
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<void> {
    if (!IdSchema.safeParse(input.sessionId).success) {
      throw new SessionError("SESSION_UNAUTHORIZED")
    }
    const row = await sharedContext.transactionManager!.findOne<SessionRecord>(
      "AiConversation",
      { id: input.sessionId, deleted_at: null },
      { lockMode: LockMode.PESSIMISTIC_WRITE, refresh: true },
    )
    authorizeSession(row, input.credentials)
    const executions = await this.listAiTurnExecutions({ conversation_id: row.id }, { take: 60 }, sharedContext)
    if (executions.length) {
      await this.deleteAiTurnExecutions(
        executions.map((item) => item.id),
        sharedContext,
      )
    }
    await this.deleteAiConversations(row.id, sharedContext)
  }
  @InjectManager()
  async openSession(
    input: unknown,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<{ session: SessionView; capability: string }> {
    const parsed = OpenSessionSchema.parse(input)
    const capability = randomBytes(32).toString("base64url")
    const row = await this.createAiConversations(
      {
        capability_hash: hashValue(capability),
        customer_id: parsed.customerId ?? null,
        sales: parsed.sales,
        configuration_id: parsed.configurationId,
        prompt_version: parsed.promptVersion,
        state: { conditions: null, history: [] },
        revision: 0,
        expires_at: new Date(Date.now() + SESSION_RETENTION_MS),
      },
      sharedContext,
    )
    return { session: sessionView(row), capability }
  }

  @InjectManager()
  async loadSession(
    id: string,
    credentials: Credentials,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<SessionView> {
    if (!IdSchema.safeParse(id).success) {
      throw new SessionError("SESSION_UNAUTHORIZED")
    }
    const [row] = await this.listAiConversations({ id }, {}, sharedContext)
    authorizeSession(row, credentials)
    return sessionView(row)
  }

  @InjectManager()
  async loadSessionMemory(
    id: string,
    credentials: Credentials,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<MemoryEnvelope | undefined> {
    if (!IdSchema.safeParse(id).success) {
      throw new SessionError("SESSION_UNAUTHORIZED")
    }
    const [row] = await this.listAiConversations({ id }, {}, sharedContext)
    authorizeSession(row, credentials)
    if (!memoryFromEnv()) {
      return undefined
    }
    const session = sessionView(row)
    const snapshot = row.customer_id
      ? await this.readPreference(
          {
            customerId: row.customer_id,
            salesChannelId: session.sales.salesChannelId,
            allowedSalesChannelIds: credentials.allowedSalesChannelIds ?? [],
          },
          sharedContext,
        )
      : null
    const memory = { version: "shopping-memory-v1" as const, snapshot }
    assertMemoryCurrent(memory)
    return memory
  }

  @InjectManager()
  async assertSessionMemory(
    id: string,
    credentials: Credentials,
    memory: MemoryEnvelope | undefined,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<void> {
    const current = await this.loadSessionMemory(id, credentials, sharedContext)
    if ((current === undefined) !== (memory === undefined) || (current && !sameWireValue(current, memory))) {
      throw new AiError("auth")
    }
    if (memory) {
      assertMemoryCurrent(memory)
    }
  }

  @InjectManager()
  async commitTurn(
    input: unknown,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<PersistedTurn> {
    return this.commitTurn_(input, sharedContext)
  }

  @InjectManager()
  async findCommittedTurn(
    input: unknown,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<PersistedTurn | null> {
    const parsed = CommitTurnSchema.omit({ result: true }).parse(input)
    await this.loadSession(parsed.sessionId, parsed.credentials, sharedContext)
    const [prior] = await this.listAiMessages(
      { conversation_id: parsed.sessionId, request_id: parsed.requestId, role: "assistant" },
      {},
      sharedContext,
    )
    if (!prior) {
      return null
    }
    if (prior.request_hash !== hashValue(JSON.stringify([parsed.expectedRevision, parsed.message]))) {
      throw new SessionError("SESSION_REQUEST_CONFLICT")
    }
    return { result: ChatResultSchema.parse(prior.result), revision: prior.sequence / 2, replayed: true }
  }

  @InjectTransactionManager()
  protected async commitTurn_(
    input: unknown,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<PersistedTurn> {
    const parsed = CommitTurnSchema.parse(input)
    const row = await sharedContext.transactionManager!.findOne<SessionRecord>(
      "AiConversation",
      { id: parsed.sessionId, deleted_at: null },
      { lockMode: LockMode.PESSIMISTIC_WRITE, refresh: true },
    )
    authorizeSession(row, parsed.credentials)
    const requestHash = hashValue(JSON.stringify([parsed.expectedRevision, parsed.message]))
    const [prior] = await this.listAiMessages(
      { conversation_id: row.id, request_id: parsed.requestId, role: "assistant" },
      {},
      sharedContext,
    )
    if (prior) {
      if (prior.request_hash !== requestHash) {
        throw new SessionError("SESSION_REQUEST_CONFLICT")
      }
      return { result: ChatResultSchema.parse(prior.result), revision: prior.sequence / 2, replayed: true }
    }
    if (row.revision !== parsed.expectedRevision) {
      throw new SessionError("SESSION_REVISION_CONFLICT")
    }
    if (row.revision >= SESSION_MAX_TURNS) {
      throw new SessionError("SESSION_LIMIT")
    }
    let execution
    if (parsed.reservation) {
      execution = await lockTurn(parsed.reservation.id, row.id, sharedContext)
      if (execution.request_hash !== requestHash || execution.expected_revision !== row.revision) {
        throw new AiError("auth")
      }
      const memory = await this.loadSessionMemory(row.id, parsed.credentials, sharedContext)
      assertTurn(
        execution,
        parsed.reservation,
        sha256(sessionView(row)),
        memory ? sha256(memory) : null,
        ChatResultSchema.parse(parsed.result).traceId,
      )
    } else {
      const executions = await this.listAiTurnExecutions({ conversation_id: row.id }, { take: 60 }, sharedContext)
      if (executions.some((item) => activeTurn(item) && new Date(item.deadline_at).getTime() > Date.now())) {
        throw new TurnError("TURN_IN_FLIGHT")
      }
    }
    if (parsed.memory) {
      if (!memoryFromEnv()) {
        throw new AiError("auth")
      }
      assertMemoryCurrent(parsed.memory)
      const sales = sessionView(row).sales
      const owner = row.customer_id
        ? resolvePreferenceIdentity({
            customerId: row.customer_id,
            salesChannelId: sales.salesChannelId,
            allowedSalesChannelIds: parsed.credentials.allowedSalesChannelIds ?? [],
          })
        : null
      const snapshot = owner
        ? preferenceSnapshot(await lockedPreference(owner.subject, owner.channel, sharedContext))
        : null
      const current = { version: "shopping-memory-v1" as const, snapshot }
      assertMemoryCurrent(current)
      if (!sameWireValue(current, parsed.memory)) {
        throw new AiError("auth")
      }
    }
    const answer = ChatResultSchema.parse(parsed.result)
    const savedState = ConversationStateSchema.parse(row.state)
    const shown = answer.nextState.shown ?? savedState.shown
    const nextState = ConversationStateSchema.parse({
      conditions: answer.nextState.conditions,
      history: [
        ...savedState.history,
        { role: "user", content: parsed.message },
        { role: "assistant", content: answer.reply },
      ].slice(-12),
      ...(shown ? { shown } : {}),
    })
    const result = { ...answer, nextState }
    const revision = row.revision + 1
    const base = { conversation_id: row.id, request_id: parsed.requestId, request_hash: requestHash }
    await this.createAiMessages(
      [
        { ...base, role: "user", sequence: revision * 2 - 1, content: parsed.message, result: null },
        { ...base, role: "assistant", sequence: revision * 2, content: answer.reply, result },
      ],
      sharedContext,
    )
    // Generated Medusa CRUD deep-merges JSON. State is a complete validated snapshot:
    // replace it on the locked managed entity so removed conditions stay removed.
    sharedContext.transactionManager!.assign(row, { state: nextState }, { mergeObjectProperties: false })
    await this.updateAiConversations({ id: row.id, revision }, sharedContext)
    if (execution) {
      await this.updateAiTurnExecutions({ id: execution.id, status: "committed", failure_code: null }, sharedContext)
    }
    return { result, revision, replayed: false }
  }

  @InjectManager()
  async cleanupExpiredSessions(
    batchSize = 100,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<number> {
    return this.cleanupExpiredSessions_(z.number().int().min(1).max(100).parse(batchSize), sharedContext)
  }

  @InjectTransactionManager()
  protected async cleanupExpiredSessions_(
    batchSize: number,
    @MedusaContext() sharedContext: Context<EntityManager> = {},
  ): Promise<number> {
    const rows = await this.listAiConversations(
      { expires_at: { $lte: new Date() } },
      { take: batchSize, order: { expires_at: "ASC", id: "ASC" } },
      sharedContext,
    )
    let removed = 0
    for (const row of rows) {
      const locked = await sharedContext.transactionManager!.findOne<SessionRecord>(
        "AiConversation",
        { id: row.id, deleted_at: null },
        { lockMode: LockMode.PESSIMISTIC_WRITE, refresh: true },
      )
      if (!locked || new Date(locked.expires_at).getTime() > Date.now()) {
        continue
      }
      const executions = await this.listAiTurnExecutions({ conversation_id: locked.id }, { take: 60 }, sharedContext)
      if (executions.length) {
        await this.deleteAiTurnExecutions(
          executions.map((item) => item.id),
          sharedContext,
        )
      }
      await this.deleteAiConversations(locked.id, sharedContext)
      removed++
    }
    return removed
  }
}

export default AiConversationModuleService
