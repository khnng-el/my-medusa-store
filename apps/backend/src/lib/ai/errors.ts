import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"

export const AiErrorCodeSchema = z.enum(["invalid_input", "currency_mismatch", "budget_exceeded", "timeout",
  "auth", "rate_limit", "network", "upstream", "invalid_response", "truncated", "invalid_tool",
  "invalid_output", "configuration"])
export type AiErrorCode = z.infer<typeof AiErrorCodeSchema>

export class AiError extends MedusaError {
  constructor(public readonly code: AiErrorCode) {
    super(MedusaError.Types.INVALID_DATA, `AI request failed: ${code}`)
  }
}
