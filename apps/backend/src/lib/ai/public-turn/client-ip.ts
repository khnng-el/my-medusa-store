import { isIP } from "node:net"
import type { IncomingMessage } from "node:http"

function toV4(value: string): number | null {
  const plain = value.startsWith("::ffff:") ? value.slice(7) : value
  if (isIP(plain) !== 4) {
    return null
  }
  return plain.split(".").reduce((acc, part) => acc * 256 + Number(part), 0)
}

function inside(peer: string, entry: string): boolean {
  const [base, bits] = entry.split("/")
  const peerV4 = toV4(peer)
  const baseV4 = toV4(base)
  if (peerV4 === null || baseV4 === null) {
    return peer === base && bits === undefined
  }
  const prefix = bits === undefined ? 32 : Number(bits)
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    return false
  }
  const size = 2 ** (32 - prefix)
  return Math.floor(peerV4 / size) === Math.floor(baseV4 / size)
}

// The forwarded header is honoured only from a verified edge peer and only its last hop, which the
// gateway overwrites; a client-supplied prefix is never used.
export function clientIp(req: Pick<IncomingMessage, "socket" | "headers">, trustedProxies: string[]): string {
  const peer = req.socket?.remoteAddress ?? "unknown"
  const forwarded = req.headers["x-forwarded-for"]
  if (!trustedProxies.some((entry) => inside(peer, entry)) || typeof forwarded !== "string") {
    return peer.startsWith("::ffff:") ? peer.slice(7) : peer
  }
  const last = forwarded.split(",").pop()?.trim() ?? ""
  return isIP(last) ? last : peer.startsWith("::ffff:") ? peer.slice(7) : peer
}

export function loadTrustedProxies(env: Record<string, string | undefined>): string[] {
  return (env.AI_TRUSTED_PROXIES ?? "").split(",").map((entry) => entry.trim()).filter(Boolean)
}
