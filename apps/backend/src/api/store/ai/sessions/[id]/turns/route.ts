import type { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http"
import { pythonAiTurnWorkflow } from "../../../../../../workflows/ai-python-turn"
import { publicTurnResult, PublicTurnBody } from "../../../../../../lib/ai/public-turn/contracts"
import { CAPABILITY_HEADER, trustedRequestContext } from "../../../session-http"
import { respondPublicTurnError } from "../../../turn-http"

export async function POST(req: MedusaStoreRequest<PublicTurnBody>, res: MedusaResponse): Promise<void> {
  try {
    const { result } = await pythonAiTurnWorkflow(req.scope).run({
      input: {
        ...req.validatedBody,
        sessionId: req.params.id,
        capability: req.get(CAPABILITY_HEADER) ?? "",
        ...trustedRequestContext(req),
      },
    })
    res.json(publicTurnResult(result))
  } catch (error) {
    respondPublicTurnError(error, res)
  }
}
