import { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { shoppingPreferenceWorkflow } from "../../../../../workflows/ai-preference"
import { trustedRequestContext } from "../../session-http"

async function execute(req: MedusaStoreRequest, res: MedusaResponse, operation: "read" | "change" | "delete"): Promise<void> {
  try {
    const { result } = await shoppingPreferenceWorkflow(req.scope).run({ input: {
      ...trustedRequestContext(req), salesChannelId: req.params.salesChannelId, operation,
      ...(operation !== "read" ? { change: req.validatedBody } : {}),
    } })
    res.json(result)
  } catch (error) {
    if (z.object({ code: z.literal("configuration") }).safeParse(error).success) {
      res.status(503).json({ code: "MEMORY_UNAVAILABLE" }); return
    }
    const parsed = z.object({ code: z.enum(["MEMORY_UNAUTHORIZED", "MEMORY_CONFLICT", "MEMORY_CONSENT_REQUIRED", "MEMORY_UNAVAILABLE"]) }).safeParse(error)
    if (!parsed.success) { throw error }
    const code = parsed.data.code
    res.status(code === "MEMORY_UNAUTHORIZED" ? 401 : code === "MEMORY_UNAVAILABLE" ? 503 : 409).json({ code })
  }
}
export async function GET(req: MedusaStoreRequest, res: MedusaResponse): Promise<void> { return execute(req, res, "read") }
export async function POST(req: MedusaStoreRequest, res: MedusaResponse): Promise<void> { return execute(req, res, "change") }
export async function DELETE(req: MedusaStoreRequest, res: MedusaResponse): Promise<void> { return execute(req, res, "delete") }
