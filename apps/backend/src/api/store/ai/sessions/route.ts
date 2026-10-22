import { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http"
import { createAiSessionWorkflow } from "../../../../workflows/ai-session"
import { CAPABILITY_HEADER, CreateSessionBody, respondSessionError, trustedRequestContext } from "../session-http"

export async function POST(req: MedusaStoreRequest<CreateSessionBody>, res: MedusaResponse): Promise<void> {
  try {
    const { result } = await createAiSessionWorkflow(req.scope).run({ input: {
      sales: req.validatedBody.sales, ...trustedRequestContext(req),
    } })
    res.setHeader(CAPABILITY_HEADER, result.capability)
    res.status(201).json({ session: result.session })
  } catch (error) { respondSessionError(error, res) }
}
