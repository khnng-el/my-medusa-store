import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MemoryAuthoritySchema } from "../../../../../lib/ai/memory/contracts"
import { readToolBody, respondToolError } from "../../../../../lib/ai/python-bridge/http"
import { AiError } from "../../../../../lib/ai/errors"
import { pythonMemoryAuthorityWorkflow } from "../../../../../workflows/ai-memory-authority"

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  try {
    const parsed = MemoryAuthoritySchema.safeParse(await readToolBody(req))
    if (!parsed.success) { throw new AiError("invalid_input") }
    const { result } = await pythonMemoryAuthorityWorkflow(req.scope).run({ input: parsed.data })
    res.json(result)
  } catch (error) { respondToolError(error, res) }
}
