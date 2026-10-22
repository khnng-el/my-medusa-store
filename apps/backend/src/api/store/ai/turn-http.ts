import { errorHandler } from "@medusajs/framework/http"
import type { MedusaStoreRequest, MedusaRequest, MedusaResponse, MedusaNextFunction } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { IdSchema } from "../../../lib/ai/contracts"
import { PublicTurnBodySchema, publicTurnError, TurnTransportError } from "../../../lib/ai/public-turn/contracts"
import { readTurnBody } from "../../../lib/ai/public-turn/body"
import { admissionGate } from "../../../lib/ai/public-turn/admission-gate"
import { SessionError } from "../../../modules/ai-conversation/contracts"
import { readAiSessionWorkflow } from "../../../workflows/ai-session"
import { CAPABILITY_HEADER, trustedRequestContext, respondSessionError } from "./session-http"

export function respondPublicTurnError(error: unknown, res: MedusaResponse): void {
  const mapped = publicTurnError(error)
  res.setHeader("Cache-Control", "no-store")
  if (mapped.retryAfter) {
    res.setHeader("Retry-After", String(mapped.retryAfter))
  }
  res.status(mapped.status).json(mapped.body)
}
export async function authorizeTurn(
  req: MedusaStoreRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
): Promise<void> {
  res.setHeader("Cache-Control", "no-store")
  try {
    const trusted = trustedRequestContext(req),
      capability = req.get(CAPABILITY_HEADER) ?? ""
    if (
      !IdSchema.safeParse(req.params.id).success ||
      !/^[A-Za-z0-9_-]{43}$/.test(capability) ||
      (req.headers.authorization && !trusted.customerId)
    ) {
      throw new SessionError("SESSION_UNAUTHORIZED")
    }
    const {
      result: { session },
    } = await readAiSessionWorkflow(req.scope).run({
      input: {
        sessionId: req.params.id,
        capability,
        ...trusted,
      },
    })
    if (Object.keys(req.query).length) {
      throw new TurnTransportError("TURN_INVALID_INPUT")
    }
    const principal = trusted.customerId ? `customer:${trusted.customerId}` : `guest:${session.id}`
    const lease = await admissionGate().admitTurn(principal)
    // Close fires on completion, error and client abort alike; the lease TTL covers a lost process.
    res.once("close", () => void lease.release())
    next()
  } catch (error) {
    respondPublicTurnError(error, res)
  }
}
export async function validateTurnBody(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
): Promise<void> {
  try {
    const parsed = PublicTurnBodySchema.safeParse(await readTurnBody(req))
    if (!parsed.success) {
      throw new TurnTransportError("TURN_INVALID_INPUT")
    }
    req.validatedBody = parsed.data
    next()
  } catch (error) {
    respondPublicTurnError(error, res)
  }
}
const frameworkErrors = errorHandler()
export const publicTurnFrameworkErrorHandler: typeof frameworkErrors = (error, req, res, next) => {
  const turn = req.method === "POST" && /^\/store\/ai\/sessions\/[^/]+\/turns\/?$/i.test(req.path)
  const presentation = req.method === "POST" && /^\/store\/ai\/sessions\/[^/]+\/presentation\/?$/i.test(req.path)
  const session = /^\/store\/ai\/sessions(?:\/[^/]+)?\/?$/i.test(req.path)
  const memory = /^\/store\/ai\/preferences\/[^/]+\/?$/i.test(req.path)
  if (!turn && !presentation && !session && !memory) {
    return frameworkErrors(error, req, res, next)
  }
  // Store publishable-key validation runs before application middleware.
  if (
    !(req as MedusaStoreRequest).publishable_key_context &&
    [MedusaError.Types.NOT_ALLOWED, MedusaError.Types.INVALID_DATA, MedusaError.Types.UNAUTHORIZED].includes(
      error?.type,
    )
  ) {
    if (turn || presentation) {
      respondPublicTurnError(new SessionError("SESSION_UNAUTHORIZED"), res)
    } else {
      res.setHeader("Cache-Control", "no-store")
      res.status(401).json({ code: memory ? "MEMORY_UNAUTHORIZED" : "SESSION_UNAUTHORIZED" })
    }
  } else {
    if (turn || presentation) {
      respondPublicTurnError(error, res)
    } else if (session) {
      respondSessionError(error, res)
    } else {
      res.setHeader("Cache-Control", "no-store")
      res.status(500).json({ code: "MEMORY_INTERNAL_ERROR" })
    }
  }
}
