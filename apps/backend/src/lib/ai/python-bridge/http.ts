import { timingSafeEqual } from "node:crypto"
import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { AiError, AiErrorCodeSchema } from "../errors"

export function validToken(token: string | undefined): token is string {
  return typeof token === "string" && /^[\x21-\x7e]{32,512}$/.test(token)
}
export function authorizeTool(header: string | undefined, token: string | undefined): void {
  if (!validToken(token)) { throw new AiError("configuration") }
  const actual = Buffer.from(header ?? "")
  const expected = Buffer.from(`Bearer ${token}`)
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) { throw new AiError("auth") }
}
export function toolAuthentication(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction): void {
  res.setHeader("Cache-Control", "no-store")
  try {
    authorizeTool(req.headers.authorization, process.env.AI_MEDUSA_TOOL_TOKEN)
    if (Object.keys(req.query).length) { throw new AiError("invalid_input") }
    next()
  } catch (error) { respondToolError(error, res) }
}
export function respondToolError(error: unknown, res: MedusaResponse): void {
  const parsed = z.object({ code: AiErrorCodeSchema }).safeParse(error)
  const code = parsed.success ? parsed.data.code : "upstream"
  const status = code === "auth" ? 401 : code === "configuration" ? 503 : code === "timeout" ? 504 : code === "truncated" ? 413 :
    ["invalid_input", "invalid_tool", "currency_mismatch"].includes(code) ? 422 : code === "budget_exceeded" ? 429 : 502
  res.status(status).json({ errorCode: code })
}

export function readToolBody(req: MedusaRequest): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks: Buffer[] = []
    const cleanup = () => {
      clearTimeout(timer)
      req.off("data", data)
      req.off("end", end)
      req.off("error", failed)
      req.off("aborted", failed)
    }
    const fail = (code: "truncated" | "timeout" | "invalid_input") => {
      cleanup()
      req.resume()
      reject(new AiError(code))
    }
    const failed = () => fail("invalid_input")
    const data = (chunk: Buffer) => {
      size += chunk.length
      if (size > 131072) { fail("truncated"); return }
      chunks.push(chunk)
    }
    const end = () => {
      cleanup()
      try {
        const value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)))
        resolve(value)
      } catch { reject(new AiError("invalid_input")) }
    }
    const timer = setTimeout(() => fail("timeout"), 5000)
    req.on("data", data)
    req.once("end", end)
    req.once("error", failed)
    req.once("aborted", failed)
  })
}
