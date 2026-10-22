import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto"
import type { Sales } from "./contracts"

export type PrivateSession = { id: string; capability: string; auth: string; sales: Sales; expiresAt: number }
const keyBytes = (key: string) => {
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Error("UI_CONFIGURATION")
  return new Uint8Array(Buffer.from(key, "hex"))
}
const associated = new Uint8Array(Buffer.from("medusa-ai-ui-session-v1"))
export function sealSession(value: PrivateSession, key: string): string {
  const iv = new Uint8Array(randomBytes(12)),
    cipher = createCipheriv("aes-256-gcm", keyBytes(key), iv)
  cipher.setAAD(associated)
  const data = Buffer.concat([
    new Uint8Array(cipher.update(JSON.stringify(value), "utf8")),
    new Uint8Array(cipher.final()),
  ])
  return Buffer.concat([iv, new Uint8Array(cipher.getAuthTag()), new Uint8Array(data)]).toString("base64url")
}
export function openSession(
  cookie: string,
  key: string,
  auth: string,
  sales: Sales,
  now = Date.now(),
): PrivateSession | null {
  try {
    if (!/^[A-Za-z0-9_-]{80,3000}$/.test(cookie)) return null
    const bytes = new Uint8Array(Buffer.from(cookie, "base64url")),
      decipher = createDecipheriv("aes-256-gcm", keyBytes(key), bytes.subarray(0, 12))
    decipher.setAAD(associated)
    decipher.setAuthTag(bytes.subarray(12, 28))
    const v = JSON.parse(
      Buffer.concat([new Uint8Array(decipher.update(bytes.subarray(28))), new Uint8Array(decipher.final())]).toString(
        "utf8",
      ),
    )
    if (
      !/^[a-zA-Z0-9_-]{1,128}$/.test(v.id) ||
      !/^[A-Za-z0-9_-]{43}$/.test(v.capability) ||
      v.auth !== auth ||
      !Number.isSafeInteger(v.expiresAt) ||
      v.expiresAt <= now ||
      v.expiresAt > now + 7 * 86400000 ||
      JSON.stringify(v.sales) !== JSON.stringify(sales)
    )
      return null
    return { id: v.id, capability: v.capability, auth: v.auth, sales, expiresAt: v.expiresAt }
  } catch {
    return null
  }
}
export function authFingerprint(jwt: string | undefined): string {
  return createHash("sha256")
    .update(jwt ? `customer:${jwt}` : "guest")
    .digest("hex")
}
export function assertOrigin(origin: string | null, configured: string, production: boolean): void {
  const expected = new URL(configured)
  if (
    expected.origin !== configured ||
    expected.username ||
    expected.password ||
    (production && expected.protocol !== "https:") ||
    !["http:", "https:"].includes(expected.protocol) ||
    origin !== configured
  )
    throw new Error("UI_ORIGIN_DENIED")
}
