import { MedusaRequest, MedusaStoreRequest, MedusaResponse, MedusaNextFunction } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { SalesContextSchema } from "../../../lib/ai/contracts"
import { readTurnBody } from "../../../lib/ai/public-turn/body"
import { publicTurnError, TurnTransportError } from "../../../lib/ai/public-turn/contracts"
import { admissionGate } from "../../../lib/ai/public-turn/admission-gate"
import { clientIp, loadTrustedProxies } from "../../../lib/ai/public-turn/client-ip"

export const CreateSessionBodySchema = z.strictObject({
  sales: SalesContextSchema,
})
export type CreateSessionBody = z.infer<typeof CreateSessionBodySchema>
export const CAPABILITY_HEADER = "x-ai-session-capability"

export function sessionTransport(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction): void {
  res.setHeader("Cache-Control", "no-store")
  if (req.headers.authorization && !trustedRequestContext(req as MedusaStoreRequest).customerId) {
    res.status(401).json({ code: "SESSION_UNAUTHORIZED" })
    return
  }
  if (Object.keys(req.query).length) {
    res.status(400).json({ code: "SESSION_INVALID_INPUT" })
    return
  }
  next()
}

// Runs before body parsing so a limited caller costs no DB or workflow work.
export async function admitSessionCreation(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction): Promise<void> {
  try {
    await admissionGate().admitSession({
      customerId: trustedRequestContext(req as MedusaStoreRequest).customerId,
      ip: clientIp(req, loadTrustedProxies(process.env)),
    })
    next()
  } catch (error) {
    res.setHeader("Cache-Control", "no-store")
    const mapped = publicTurnError(error)
    if (mapped.retryAfter) { res.setHeader("Retry-After", String(mapped.retryAfter)) }
    res.status(mapped.status).json({ code: mapped.body.code, retryable: mapped.body.retryable })
  }
}

export function respondBodyError(error: unknown, res: MedusaResponse, namespace: "SESSION" | "MEMORY"): void {
  res.setHeader("Cache-Control", "no-store")
  const mapped = error instanceof TurnTransportError ? publicTurnError(error) : null
  res.status(mapped?.status ?? 500).json({
    code: mapped ? mapped.body.code.replace(/^TURN_/, `${namespace}_`) : `${namespace}_INTERNAL_ERROR`,
  })
}

export async function validateSessionBody(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
): Promise<void> {
  try {
    const parsed = CreateSessionBodySchema.safeParse(await readTurnBody(req))
    if (!parsed.success) {
      throw new TurnTransportError("TURN_INVALID_INPUT")
    }
    req.validatedBody = parsed.data
    next()
  } catch (error) {
    respondBodyError(error, res, "SESSION")
  }
}

export function trustedRequestContext(req: MedusaStoreRequest): {
  allowedSalesChannelIds: string[]
  customerId?: string
} {
  return {
    allowedSalesChannelIds: req.publishable_key_context?.sales_channel_ids ?? [],
    customerId: req.auth_context?.actor_type === "customer" ? req.auth_context.actor_id : undefined,
  }
}

export function respondSessionError(error: unknown, res: MedusaResponse): void {
  res.setHeader("Cache-Control", "no-store")
  // Workflow errors can cross module/serialization boundaries and lose their prototype.
  const parsed = z
    .object({
      name: z.literal("SessionError"),
      code: z.enum([
        "SESSION_UNAUTHORIZED",
        "SESSION_EXPIRED",
        "SESSION_REQUEST_CONFLICT",
        "SESSION_REVISION_CONFLICT",
        "SESSION_LIMIT",
      ]),
    })
    .safeParse(error)
  if (parsed.success) {
    const { code } = parsed.data
    const status =
      code === "SESSION_EXPIRED" ? 410 : code === "SESSION_UNAUTHORIZED" ? 401 : code === "SESSION_LIMIT" ? 429 : 409
    res.status(status).json({ code })
    return
  }
  res.status(500).json({ code: "SESSION_INTERNAL_ERROR" })
}
