import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ExecutionSchema } from "../../../../../lib/ai/python-bridge/checkpoint"
import { readToolBody, respondToolError } from "../../../../../lib/ai/python-bridge/http"
import { AiError } from "../../../../../lib/ai/errors"
import { pythonExecutionAuthorityWorkflow } from "../../../../../workflows/ai-python-authority"

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  try {
    const parsed = ExecutionSchema.safeParse(await readToolBody(req))
    if (!parsed.success) { throw new AiError("invalid_input") }
    const { result } = await pythonExecutionAuthorityWorkflow(req.scope).run({ input: parsed.data })
    res.json(result)
  } catch (error) { respondToolError(error, res) }
}
