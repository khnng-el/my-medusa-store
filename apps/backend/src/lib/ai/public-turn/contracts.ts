import { z } from "@medusajs/framework/zod"
import { IdSchema } from "../contracts"
import { AiErrorCodeSchema } from "../errors"
import { TurnErrorCodeSchema } from "../execution/contracts"
import type { PersistedTurn } from "../../../modules/ai-conversation/contracts"

export const PublicTurnBodySchema = z.strictObject({
  requestId: IdSchema,
  expectedRevision: z.number().int().min(0).max(60),
  message: z.string().trim().min(1).max(4000),
  // The product the shopper is asking about ("Hỏi trợ lý về sản phẩm này"); verified by Medusa before use.
  focusProductId: IdSchema.optional(),
})
export type PublicTurnBody = z.infer<typeof PublicTurnBodySchema>
const SessionCode = z.enum([
  "SESSION_UNAUTHORIZED",
  "SESSION_EXPIRED",
  "SESSION_REQUEST_CONFLICT",
  "SESSION_REVISION_CONFLICT",
  "SESSION_LIMIT",
])
const TransportCode = z.enum([
  "TURN_INVALID_INPUT",
  "TURN_BODY_TOO_LARGE",
  "TURN_UNSUPPORTED_MEDIA",
  "TURN_BODY_TIMEOUT",
  "TURN_RATE_LIMIT",
])
export class TurnTransportError extends Error {
  constructor(public readonly code: z.infer<typeof TransportCode>) {
    super(code)
    this.name = "TurnTransportError"
  }
}
type PublicError = { status: number; body: { code: string; retryable: boolean }; retryAfter?: number }
export function publicTurnError(error: unknown): PublicError {
  const session = z.object({ name: z.literal("SessionError"), code: SessionCode }).safeParse(error)
  if (session.success) {
    const code = session.data.code
    return {
      status:
        code === "SESSION_UNAUTHORIZED" ? 401 : code === "SESSION_EXPIRED" ? 410 : code === "SESSION_LIMIT" ? 429 : 409,
      body: { code, retryable: false },
    }
  }
  const turn = z.object({ name: z.literal("TurnError"), code: TurnErrorCodeSchema }).safeParse(error)
  if (turn.success) {
    const code = turn.data.code,
      retryable = code === "TURN_IN_FLIGHT"
    return {
      status: code === "TURN_QUOTA" ? 429 : code === "TURN_EXPIRED" ? 410 : 409,
      body: { code, retryable },
      ...(retryable ? { retryAfter: 1 } : {}),
    }
  }
  const transport = z.object({ name: z.literal("TurnTransportError"), code: TransportCode }).safeParse(error)
  if (transport.success) {
    const code = transport.data.code
    return {
      status:
        code === "TURN_BODY_TOO_LARGE"
          ? 413
          : code === "TURN_UNSUPPORTED_MEDIA"
            ? 415
            : code === "TURN_BODY_TIMEOUT"
              ? 408
              : code === "TURN_RATE_LIMIT"
                ? 429
                : 400,
      body: { code, retryable: code === "TURN_RATE_LIMIT" },
      ...(code === "TURN_RATE_LIMIT" ? { retryAfter: 60 } : {}),
    }
  }
  const ai = z.object({ code: AiErrorCodeSchema }).safeParse(error)
  if (ai.success) {
    const code = ai.data.code
    const client = [
      "auth",
      "invalid_input",
      "currency_mismatch",
      "invalid_tool",
      "budget_exceeded",
      "truncated",
    ].includes(code)
    return {
      status:
        code === "auth"
          ? 401
          : code === "configuration"
            ? 503
            : code === "timeout"
              ? 504
              : code === "budget_exceeded" || code === "rate_limit"
                ? 429
                : client
                  ? 422
                  : 502,
      body: { code, retryable: !client },
    }
  }
  return { status: 500, body: { code: "TURN_INTERNAL_ERROR", retryable: true } }
}
export function publicTurnResult(turn: PersistedTurn) {
  const { reply, productIds, citations, traceId, usage, steps } = turn.result
  return { result: { reply, productIds, citations, traceId, usage, ...(steps ? { steps } : {}) },
    revision: turn.revision, replayed: turn.replayed }
}
