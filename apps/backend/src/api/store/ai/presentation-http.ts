import type { MedusaStoreRequest, MedusaResponse, MedusaNextFunction } from "@medusajs/framework/http"
import { AssistantAnswerSchema } from "../../../lib/ai/contracts"
import { readTurnBody } from "../../../lib/ai/public-turn/body"
import { TurnTransportError } from "../../../lib/ai/public-turn/contracts"
import { readAiSessionWorkflow } from "../../../workflows/ai-session"
import { CAPABILITY_HEADER, trustedRequestContext } from "./session-http"
import { respondPublicTurnError } from "./turn-http"

export const PresentationBodySchema = AssistantAnswerSchema.pick({ productIds: true, citations: true })
export async function authorizePresentation(
  req: MedusaStoreRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
): Promise<void> {
  res.setHeader("Cache-Control", "no-store")
  try {
    await readAiSessionWorkflow(req.scope).run({
      input: { sessionId: req.params.id, capability: req.get(CAPABILITY_HEADER) ?? "", ...trustedRequestContext(req) },
    })
    next()
  } catch (error) {
    respondPublicTurnError(error, res)
  }
}
export async function validatePresentation(
  req: MedusaStoreRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
): Promise<void> {
  try {
    const value = PresentationBodySchema.safeParse(await readTurnBody(req))
    if (!value.success) throw new TurnTransportError("TURN_INVALID_INPUT")
    req.validatedBody = value.data
    next()
  } catch (error) {
    respondPublicTurnError(error, res)
  }
}
