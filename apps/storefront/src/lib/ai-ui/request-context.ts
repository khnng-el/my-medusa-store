import "server-only"
import { cookies, headers } from "next/headers"

// Next 15.5.21's awaited development cookies/headers IO is sent in Flight debug
// values, which bypass React taint. Use its supported synchronous compatibility
// accessors without awaiting that IO promise. An upgrade must pass privacy E2E.
export function serverCookies(): Awaited<ReturnType<typeof cookies>> {
  const value = cookies() as unknown as Awaited<ReturnType<typeof cookies>>
  if (typeof value.get !== "function" || typeof value.set !== "function") throw new Error("UI_CONFIGURATION")
  return value
}
export function serverHeaders(): Awaited<ReturnType<typeof headers>> {
  const value = headers() as unknown as Awaited<ReturnType<typeof headers>>
  if (typeof value.get !== "function") throw new Error("UI_CONFIGURATION")
  return value
}
