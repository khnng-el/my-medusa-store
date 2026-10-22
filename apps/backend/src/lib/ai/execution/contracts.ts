import { z } from "@medusajs/framework/zod"
import { ConversationStateSchema, IdSchema, SalesContextSchema } from "../contracts"
import { MemoryEnvelopeSchema } from "../memory/contracts"
import { sha256 } from "../python-bridge/checkpoint"
import { VectorAuthoritySchema } from "../python-bridge/contracts"

export const TURN_WINDOW_MS = 20000
export const TURN_OWNER_MS = 5000
export const TURN_MAX_RESERVATIONS = 60
export const TURN_MAX_DELIVERIES = 3
const epoch = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
export const TurnFenceSchema = z.strictObject({ id: z.string().regex(/^aiexec_[a-f0-9]{64}$/),
  fence: z.number().int().min(1).max(2147483646) })
export const TurnClaimSchema = TurnFenceSchema.extend({ traceId: IdSchema, startedAt: epoch, deadlineAt: epoch })
export type TurnClaim = z.infer<typeof TurnClaimSchema>
export type TurnFence = z.infer<typeof TurnFenceSchema>
export const TurnReserveSchema = z.strictObject({ sessionId: IdSchema,
  credentials: z.strictObject({ capability: z.string().max(128), customerId: IdSchema.optional(),
    allowedSalesChannelIds: z.array(IdSchema).max(100).optional() }),
  requestId: IdSchema, expectedRevision: z.number().int().min(0).max(60), message: z.string().trim().min(1).max(4000),
  contextDigest: z.string().regex(/^[a-f0-9]{64}$/), sessionDigest: z.string().regex(/^[a-f0-9]{64}$/),
  memoryDigest: z.string().regex(/^[a-f0-9]{64}$/).nullable(), native: z.boolean(), traceId: IdSchema })
export type TurnReserveInput = z.infer<typeof TurnReserveSchema>
export const TurnActionSchema = z.strictObject({ sessionId: IdSchema,
  credentials: TurnReserveSchema.shape.credentials, reservation: TurnClaimSchema })
export type TurnAction = z.infer<typeof TurnActionSchema>
export const TurnStateSchema = z.enum(["reserved", "dispatching", "recoverable", "committed", "failed", "ambiguous", "expired"])
export type TurnState = z.infer<typeof TurnStateSchema>
export const TurnErrorCodeSchema = z.enum(["TURN_IN_FLIGHT", "TURN_TERMINAL", "TURN_QUOTA", "TURN_EXPIRED"])
export class TurnError extends Error {
  constructor(public readonly code: z.infer<typeof TurnErrorCodeSchema>) {
    super(code)
    this.name = "TurnError"
  }
}
const ContextSchema = z.strictObject({ sessionId: IdSchema, sales: SalesContextSchema,
  configurationId: z.enum(["B0", "B1", "B2"]), promptVersion: IdSchema, state: ConversationStateSchema,
  policyGeneration: z.string().regex(/^pysnap_[a-f0-9]{64}$/).nullable(),
  vectorAuthority: VectorAuthoritySchema.nullable(), memory: MemoryEnvelopeSchema.nullable(),
  checkpointRuntime: z.string().regex(/^py_rt_[a-f0-9]{64}$/).nullable() })
export function turnContextDigest(value: unknown): string {
  return sha256({ version: "medusa-turn-context-v1", ...ContextSchema.parse(value) })
}
export function turnId(sessionId: string, requestId: string): string {
  return "aiexec_" + sha256(["medusa-turn-v1", IdSchema.parse(sessionId), IdSchema.parse(requestId)])
}
