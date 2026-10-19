import type { MedusaRequest } from "@medusajs/framework/http"
import { TurnTransportError } from "./contracts"

export function readTurnBody(req: MedusaRequest): Promise<unknown> {
  const media = req.headers["content-type"] ?? ""
  if (
    !/^application\/json(?:\s*;\s*charset=utf-8)?\s*$/i.test(media) ||
    (req.headers["content-encoding"] && req.headers["content-encoding"] !== "identity")
  ) {
    return Promise.reject(new TurnTransportError("TURN_UNSUPPORTED_MEDIA"))
  }
  if (Number(req.headers["content-length"] ?? 0) > 16384) {
    return Promise.reject(new TurnTransportError("TURN_BODY_TOO_LARGE"))
  }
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
    const fail = (code: "TURN_BODY_TOO_LARGE" | "TURN_BODY_TIMEOUT" | "TURN_INVALID_INPUT") => {
      cleanup()
      req.resume()
      reject(new TurnTransportError(code))
    }
    const failed = () => fail("TURN_INVALID_INPUT")
    const data = (chunk: Buffer) => {
      size += chunk.length
      if (size > 16384) {
        fail("TURN_BODY_TOO_LARGE")
        return
      }
      chunks.push(chunk)
    }
    const end = () => {
      cleanup()
      try {
        resolve(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks))))
      } catch {
        reject(new TurnTransportError("TURN_INVALID_INPUT"))
      }
    }
    const timer = setTimeout(() => fail("TURN_BODY_TIMEOUT"), 5000)
    req.on("data", data)
    req.once("end", end)
    req.once("error", failed)
    req.once("aborted", failed)
  })
}
