import { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http"
import { readAiSessionWorkflow } from "../../../../../workflows/ai-session"
import { CAPABILITY_HEADER, respondSessionError, trustedRequestContext } from "../../session-http"
import { deleteAiSessionWorkflow } from "../../../../../workflows/ai-session-delete"

export async function GET(req: MedusaStoreRequest, res: MedusaResponse): Promise<void> {
  try {
    const { result } = await readAiSessionWorkflow(req.scope).run({ input: {
      sessionId: req.params.id, capability: req.get(CAPABILITY_HEADER) ?? "", ...trustedRequestContext(req),
    } })
    res.json(result)
  } catch (error) { respondSessionError(error, res) }
}

export async function DELETE(req: MedusaStoreRequest, res: MedusaResponse): Promise<void> {
  try {
    const { result } = await deleteAiSessionWorkflow(req.scope).run({ input: {
      sessionId: req.params.id, capability: req.get(CAPABILITY_HEADER) ?? "", ...trustedRequestContext(req),
    } })
    res.json(result)
  } catch (error) { respondSessionError(error, res) }
}
