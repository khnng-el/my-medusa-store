import type { MedusaNextFunction, MedusaRequest, MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http"
import { PreferenceChangeSchema, PreferenceDeleteSchema } from "./contracts"
import { trustedRequestContext, respondBodyError } from "../../../api/store/ai/session-http"
import { readTurnBody } from "../public-turn/body"

export function preferenceAuthentication(req: MedusaStoreRequest, res: MedusaResponse, next: MedusaNextFunction): void {
  res.setHeader("Cache-Control", "no-store")
  if (!trustedRequestContext(req).customerId) {
    res.status(401).json({ code: "MEMORY_UNAUTHORIZED" })
    return
  }
  if (Object.keys(req.query).length) {
    res.status(400).json({ code: "MEMORY_INVALID_INPUT" })
    return
  }
  next()
}

export function readPreferenceBody(deleting = false) {
  return async (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction): Promise<void> => {
    try {
      req.body = await readTurnBody(req)
      validatePreferenceBody(deleting)(req, res, next)
    } catch (error) {
      respondBodyError(error, res, "MEMORY")
    }
  }
}

export function validatePreferenceBody(deleting = false) {
  return (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction): void => {
    const parsed = (deleting ? PreferenceDeleteSchema : PreferenceChangeSchema).safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ code: "MEMORY_INVALID_INPUT" })
      return
    }
    req.validatedBody = parsed.data
    next()
  }
}
