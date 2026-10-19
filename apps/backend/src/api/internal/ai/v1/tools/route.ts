import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ToolRequestSchema } from "../../../../../lib/ai/python-bridge/contracts"
import { readToolBody, respondToolError } from "../../../../../lib/ai/python-bridge/http"
import { AiError } from "../../../../../lib/ai/errors"
import { pythonAiToolsWorkflow } from "../../../../../workflows/ai-python-tools"

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  try {
    const parsed = ToolRequestSchema.safeParse(await readToolBody(req))
    if (!parsed.success) { throw new AiError("invalid_input") }
    const { result } = await pythonAiToolsWorkflow(req.scope).run({ input: parsed.data })
    res.json(result)
  } catch (error) { respondToolError(error, res) }
}
