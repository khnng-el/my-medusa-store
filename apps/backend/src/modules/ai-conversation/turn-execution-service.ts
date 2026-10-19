import { Context } from "@medusajs/framework/types"
import { EntityManager } from "@medusajs/framework/mikro-orm/knex"
import { LockMode } from "@medusajs/framework/mikro-orm/core"
import { AiError, AiErrorCode } from "../../lib/ai/errors"
import { TURN_MAX_DELIVERIES, TURN_MAX_RESERVATIONS, TURN_OWNER_MS, TURN_WINDOW_MS,
  TurnClaim, TurnFence, TurnReserveInput, TurnState, turnId } from "../../lib/ai/execution/contracts"
import { hashValue, SessionError, SessionRecord } from "./contracts"

export type TurnRow = { id: string; conversation_id: string; request_id: string; request_hash: string;
  expected_revision: number; context_digest: string; session_digest: string; memory_digest: string | null;
  native: boolean; status: TurnState; fence: number; dispatch_count: number; trace_id: string;
  started_at: Date; deadline_at: Date; owner_until: Date; expires_at: Date; failure_code: string | null;
  deleted_at?: Date | null }
export interface TurnCrud {
  listAiTurnExecutions(filter: { conversation_id: string }, config: Record<string, unknown>, context: Context<EntityManager>): Promise<TurnRow[]>
  createAiTurnExecutions(value: TurnRow, context: Context<EntityManager>): Promise<TurnRow>
  updateAiTurnExecutions(value: Partial<TurnRow> & { id: string }, context: Context<EntityManager>): Promise<TurnRow>
}
const milliseconds = (value: Date): number => new Date(value).getTime()
export const activeTurn = (row: TurnRow): boolean => ["reserved", "dispatching", "recoverable"].includes(row.status)
export function turnClaim(row: TurnRow): TurnClaim {
  return { id: row.id, fence: row.fence, traceId: row.trace_id,
    startedAt: milliseconds(row.started_at), deadlineAt: milliseconds(row.deadline_at) }
}
export async function lockTurn(id: string, sessionId: string, context: Context<EntityManager>): Promise<TurnRow> {
  const row = await context.transactionManager!.findOne<TurnRow>("AiTurnExecution",
    { id, conversation_id: sessionId, deleted_at: null }, { lockMode: LockMode.PESSIMISTIC_WRITE, refresh: true })
  if (!row) { throw new AiError("auth") }
  return row
}
export function assertTurn(row: TurnRow, fence: TurnFence, sessionDigest: string, memoryDigest: string | null,
  traceId?: string): void {
  if (row.fence !== fence.fence || row.status !== "dispatching" || milliseconds(row.deadline_at) <= Date.now() ||
    row.session_digest !== sessionDigest || row.memory_digest !== memoryDigest ||
    (traceId !== undefined && row.trace_id !== traceId)) { throw new AiError("auth") }
}
export async function reserveTurn(service: TurnCrud, input: TurnReserveInput, session: SessionRecord,
  context: Context<EntityManager>): Promise<TurnClaim | { errorCode: "TURN_IN_FLIGHT" | "TURN_TERMINAL" | "TURN_QUOTA" | "TURN_EXPIRED" }> {
  const now = Date.now()
  const id = turnId(session.id, input.requestId)
  const requestHash = hashValue(JSON.stringify([input.expectedRevision, input.message]))
  const rows = await service.listAiTurnExecutions({ conversation_id: session.id }, { take: TURN_MAX_RESERVATIONS + 1 }, context)
  let existing = rows.find((row) => row.id === id)
  if (existing && existing.request_hash !== requestHash) { throw new SessionError("SESSION_REQUEST_CONFLICT") }
  if (existing && (existing.context_digest !== input.contextDigest || existing.native !== input.native ||
    existing.session_digest !== input.sessionDigest || existing.memory_digest !== input.memoryDigest)) { throw new AiError("auth") }
  for (const candidate of rows) {
    if (activeTurn(candidate) && milliseconds(candidate.deadline_at) <= now) {
      const expired = await service.updateAiTurnExecutions({ id: candidate.id,
        status: candidate.status === "reserved" ? "expired" : "ambiguous", failure_code: "timeout" }, context)
      if (candidate.id === id) { existing = expired }
    }
  }
  if (existing && milliseconds(existing.deadline_at) <= now) { return { errorCode: "TURN_EXPIRED" } }
  if (rows.some((row) => row.id !== id && activeTurn(row) && milliseconds(row.deadline_at) > now)) {
    return { errorCode: "TURN_IN_FLIGHT" }
  }
  if (existing) {
    if ((existing.status === "reserved" && milliseconds(existing.owner_until) > now) || existing.status === "dispatching") {
      return { errorCode: "TURN_IN_FLIGHT" }
    }
    if (!["reserved", "recoverable"].includes(existing.status) ||
      (existing.status === "recoverable" && (!existing.native || existing.dispatch_count >= TURN_MAX_DELIVERIES)) ||
      existing.fence >= 2147483646) { return { errorCode: "TURN_TERMINAL" } }
    return turnClaim(await service.updateAiTurnExecutions({ id, status: "reserved", fence: existing.fence + 1,
      trace_id: input.traceId, owner_until: new Date(Math.min(now + TURN_OWNER_MS, milliseconds(existing.deadline_at))),
      failure_code: null }, context))
  }
  if (rows.length >= TURN_MAX_RESERVATIONS) { return { errorCode: "TURN_QUOTA" } }
  const deadline = Math.min(now + TURN_WINDOW_MS, milliseconds(session.expires_at))
  return turnClaim(await service.createAiTurnExecutions({ id, conversation_id: session.id, request_id: input.requestId,
    request_hash: requestHash, expected_revision: input.expectedRevision, context_digest: input.contextDigest,
    session_digest: input.sessionDigest, memory_digest: input.memoryDigest, native: input.native, status: "reserved",
    fence: 1, dispatch_count: 0, trace_id: input.traceId, started_at: new Date(now), deadline_at: new Date(deadline),
    owner_until: new Date(Math.min(now + TURN_OWNER_MS, deadline)), expires_at: session.expires_at, failure_code: null }, context))
}
export async function dispatchTurn(service: TurnCrud, row: TurnRow, claim: TurnClaim,
  sessionDigest: string, memoryDigest: string | null, context: Context<EntityManager>): Promise<void> {
  if (row.fence !== claim.fence || row.status !== "reserved" || row.trace_id !== claim.traceId ||
    row.session_digest !== sessionDigest || row.memory_digest !== memoryDigest ||
    milliseconds(row.deadline_at) <= Date.now() || milliseconds(row.owner_until) <= Date.now() ||
    row.dispatch_count >= TURN_MAX_DELIVERIES || claim.deadlineAt !== milliseconds(row.deadline_at) ||
    claim.startedAt !== milliseconds(row.started_at)) { throw new AiError("auth") }
  await service.updateAiTurnExecutions({ id: row.id, status: "dispatching", dispatch_count: row.dispatch_count + 1,
    owner_until: row.deadline_at }, context)
}
export async function failTurn(service: TurnCrud, row: TurnRow, claim: TurnClaim, code: AiErrorCode,
  context: Context<EntityManager>): Promise<void> {
  if (row.status === "committed" || row.fence !== claim.fence || row.trace_id !== claim.traceId) { return }
  if (!activeTurn(row)) { return }
  const transport = ["network", "timeout", "upstream"].includes(code)
  const status = row.status === "reserved" ? "failed" :
    row.native && ["network", "timeout"].includes(code) && milliseconds(row.deadline_at) > Date.now() &&
    row.dispatch_count < TURN_MAX_DELIVERIES ? "recoverable" : transport ? "ambiguous" : "failed"
  await service.updateAiTurnExecutions({ id: row.id, status, failure_code: code }, context)
}
