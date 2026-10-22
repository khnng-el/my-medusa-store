import { createHash, timingSafeEqual } from "node:crypto"
import { z } from "@medusajs/framework/zod"
import {
  ChatResult, ConversationState, ConversationStateSchema, IdSchema, SalesContext,
  SalesContextSchema,
} from "../../lib/ai/contracts"
import { MemoryEnvelopeSchema } from "../../lib/ai/memory/contracts"
import { TurnFenceSchema } from "../../lib/ai/execution/contracts"

export const SESSION_RETENTION_MS = 7 * 86400000
export const SESSION_MAX_TURNS = 60

export const OpenSessionSchema = z.strictObject({
  sales: SalesContextSchema,
  configurationId: z.enum(["B0", "B1", "B2"]),
  promptVersion: IdSchema,
  customerId: IdSchema.optional(),
})
export const CommitTurnSchema = z.strictObject({
  sessionId: IdSchema,
  credentials: z.strictObject({ capability: z.string().max(128), customerId: IdSchema.optional(),
    allowedSalesChannelIds: z.array(IdSchema).max(100).optional() }),
  requestId: IdSchema,
  expectedRevision: z.number().int().min(0).max(SESSION_MAX_TURNS),
  message: z.string().trim().min(1).max(4000),
  result: z.unknown(),
  memory: MemoryEnvelopeSchema.optional(),
  reservation: TurnFenceSchema.optional(),
})
export type Credentials = { capability: string; customerId?: string; allowedSalesChannelIds?: string[] }
export type SessionView = {
  id: string
  sales: SalesContext
  configurationId: "B0" | "B1" | "B2"
  promptVersion: string
  state: ConversationState
  revision: number
  expiresAt: Date
}
export type PersistedTurn = { result: ChatResult; revision: number; replayed: boolean }
export type SessionRecord = {
  id: string
  capability_hash: string
  customer_id: string | null
  sales: unknown
  configuration_id: "B0" | "B1" | "B2"
  prompt_version: string
  state: unknown
  revision: number
  expires_at: Date
  deleted_at?: Date | null
}
export class SessionError extends Error {
  constructor(public readonly code: "SESSION_UNAUTHORIZED" | "SESSION_EXPIRED" |
    "SESSION_REQUEST_CONFLICT" | "SESSION_REVISION_CONFLICT" | "SESSION_LIMIT") {
    super(code)
    this.name = "SessionError"
  }
}
export function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex")
}
export function authorizeSession(row: SessionRecord | null | undefined, credentials: Credentials): asserts row is SessionRecord {
  const hash = hashValue(typeof credentials?.capability === "string" ? credentials.capability : "")
  const expected = row?.capability_hash ?? "0".repeat(64)
  const matches = /^[a-f0-9]{64}$/.test(expected) &&
    timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(hash, "hex"))
  if (!row || !matches || (row.customer_id && row.customer_id !== credentials?.customerId) ||
    (credentials.allowedSalesChannelIds && !credentials.allowedSalesChannelIds.includes(SalesContextSchema.parse(row.sales).salesChannelId))) {
    throw new SessionError("SESSION_UNAUTHORIZED")
  }
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    throw new SessionError("SESSION_EXPIRED")
  }
}
export function sessionView(row: SessionRecord): SessionView {
  return {
    id: row.id, sales: SalesContextSchema.parse(row.sales),
    configurationId: row.configuration_id, promptVersion: row.prompt_version,
    state: ConversationStateSchema.parse(row.state), revision: row.revision,
    expiresAt: new Date(row.expires_at),
  }
}
