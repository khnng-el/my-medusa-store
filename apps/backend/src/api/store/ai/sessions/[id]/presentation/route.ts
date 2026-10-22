import type { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AssistantAnswer } from "../../../../../../lib/ai/contracts"
import { aiPresentationWorkflow } from "../../../../../../workflows/ai-presentation"
import { CAPABILITY_HEADER, trustedRequestContext } from "../../../session-http"
import { respondPublicTurnError } from "../../../turn-http"

export async function POST(
  req: MedusaStoreRequest<Pick<AssistantAnswer, "productIds" | "citations">>,
  res: MedusaResponse,
): Promise<void> {
  try {
    const { result } = await aiPresentationWorkflow(req.scope).run({
      input: {
        ...req.validatedBody,
        sessionId: req.params.id,
        capability: req.get(CAPABILITY_HEADER) ?? "",
        ...trustedRequestContext(req),
      },
    })
    res.json(result)
  } catch (error) {
    respondPublicTurnError(error, res)
  }
}
