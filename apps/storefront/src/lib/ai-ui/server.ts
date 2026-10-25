import "server-only"
import { serverCookies, serverHeaders } from "@lib/ai-ui/request-context"
import { assertOrigin, authFingerprint, openSession, sealSession } from "@lib/ai-ui/session"
import type { PrivateSession } from "@lib/ai-ui/session"
import {
  id,
  record,
  revision,
  projectSession,
  projectPreferences,
  preferenceValues,
  projectTurn,
  projectPresentation,
} from "@lib/ai-ui/contracts"
import type { Outcome, Session, Settings, Pending, Sales } from "@lib/ai-ui/contracts"
import { readPending } from "@lib/ai-ui/client-state"
import { guardCredentials } from "@lib/ai-ui/credential-guard"

const COOKIE = "_ai_ui_session"
class UiFault extends Error {
  code: string
  retryable: boolean
  constructor(code: string, retryable = false) {
    super(code)
    this.code = code
    this.retryable = retryable
  }
}
const ERROR_CODES = new Set([
  "SESSION_UNAUTHORIZED",
  "SESSION_EXPIRED",
  "SESSION_REQUEST_CONFLICT",
  "SESSION_REVISION_CONFLICT",
  "SESSION_LIMIT",
  "TURN_IN_FLIGHT",
  "TURN_TERMINAL",
  "TURN_EXPIRED",
  "TURN_QUOTA",
  "TURN_RATE_LIMIT",
  "TURN_INVALID_INPUT",
  "MEMORY_UNAUTHORIZED",
  "MEMORY_CONFLICT",
  "MEMORY_CONSENT_REQUIRED",
  "MEMORY_UNAVAILABLE",
  "configuration",
  "upstream",
  "timeout",
  "invalid_output",
  "auth",
])

async function outcome<T>(run: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, data: await run() }
  } catch (error) {
    return {
      ok: false,
      code: error instanceof UiFault ? error.code : "UI_UNAVAILABLE",
      retryable: error instanceof UiFault && error.retryable,
    }
  }
}
function configuration() {
  const origin = process.env.AI_UI_ORIGIN ?? "",
    key = process.env.AI_UI_COOKIE_KEY ?? ""
  const backend = process.env.AI_UI_BACKEND_URL ?? process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ?? ""
  try {
    assertOrigin(origin, origin, process.env.NODE_ENV === "production")
    const url = new URL(backend)
    if (
      url.origin !== backend ||
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      !/^[a-f0-9]{64}$/.test(key)
    )
      throw new Error()
    return {
      origin,
      key,
      backend,
      channel: id(process.env.AI_UI_SALES_CHANNEL_ID),
      publishable: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? "",
    }
  } catch {
    throw new UiFault("UI_CONFIGURATION")
  }
}
async function guard() {
  const config = configuration()
  const incoming = serverHeaders()
  guardCredentials(incoming, [incoming.get("cookie") ?? undefined, incoming.get("authorization") ?? undefined])
  try {
    assertOrigin(incoming.get("origin"), config.origin, process.env.NODE_ENV === "production")
  } catch {
    throw new UiFault("UI_ORIGIN_DENIED")
  }
}
async function request(
  path: string,
  jwt?: string,
  options: { method?: string; body?: unknown; capability?: string } = {},
) {
  const config = configuration()
  let response: Response
  try {
    response = await fetch(config.backend + path, {
      method: options.method ?? "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(25000),
      headers: {
        "x-publishable-api-key": config.publishable,
        "Content-Type": "application/json",
        ...(jwt ? { authorization: `Bearer ${jwt}` } : {}),
        ...(options.capability ? { "x-ai-session-capability": options.capability } : {}),
      },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    })
  } catch {
    throw new UiFault("UI_NETWORK", true)
  }
  // Never put a raw upstream error/body/URL/headers into client state or console.
  const stream = response.body?.getReader()
  let text = "",
    bytes = 0
  if (stream) {
    const decoder = new TextDecoder("utf-8", { fatal: true })
    try {
      while (true) {
        const chunk = await stream.read()
        if (chunk.done) break
        bytes += chunk.value.byteLength
        if (bytes > 131072) {
          await stream.cancel()
          throw new UiFault("UI_INVALID_RESPONSE")
        }
        text += decoder.decode(chunk.value, { stream: true })
      }
      text += decoder.decode()
    } catch (error) {
      if (error instanceof UiFault) throw error
      throw new UiFault("UI_NETWORK", true)
    }
  }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new UiFault("UI_INVALID_RESPONSE", response.status >= 500)
  }
  if (!response.ok) {
    const r = record(data),
      code = typeof r.code === "string" && ERROR_CODES.has(r.code) ? r.code : "UI_UPSTREAM"
    throw new UiFault(code, r.retryable === true || response.status >= 500)
  }
  return { data, capability: response.headers.get("x-ai-session-capability") }
}
async function context(country: string) {
  if (!/^[a-z]{2}$/.test(country)) throw new UiFault("UI_INVALID_INPUT")
  const config = configuration(),
    jar = serverCookies(),
    jwt = jar.get("_medusa_jwt")?.value
  guardCredentials(jar, [jwt, jwt ? `Bearer ${jwt}` : undefined, jar.get(COOKIE)?.value, config.key])
  const { data } = await request("/store/regions", jwt)
  const regions = record(data).regions
  if (!Array.isArray(regions)) throw new UiFault("UI_INVALID_RESPONSE")
  const region = regions
    .map(record)
    .find((r) => Array.isArray(r.countries) && r.countries.some((c) => record(c).iso_2 === country))
  if (!region || typeof region.currency_code !== "string" || !/^[a-z]{3}$/.test(region.currency_code))
    throw new UiFault("UI_REGION_UNAVAILABLE")
  const sales: Sales = {
    regionId: id(region.id),
    salesChannelId: config.channel,
    currency: region.currency_code.toUpperCase(),
  }
  return { config, jar, jwt, sales, auth: authFingerprint(jwt) }
}
async function privateContext(country: string) {
  const c = await context(country),
    raw = c.jar.get(COOKIE)?.value
  if (!raw) throw new UiFault("UI_SESSION_MISSING")
  const session = openSession(raw, c.config.key, c.auth, c.sales)
  if (!session) throw new UiFault("UI_SESSION_INVALID")
  return { ...c, session }
}
async function readCurrent(c: Awaited<ReturnType<typeof privateContext>>): Promise<Session> {
  const { data } = await request(`/store/ai/sessions/${c.session.id}`, c.jwt, { capability: c.session.capability })
  return projectSession(data)
}
async function settings(c: Awaited<ReturnType<typeof context>>): Promise<Settings> {
  if (!c.jwt) throw new UiFault("MEMORY_UNAUTHORIZED")
  return projectPreferences((await request(`/store/ai/preferences/${c.sales.salesChannelId}`, c.jwt)).data)
}
export async function loadAssistant(country: string) {
  return outcome(async () => {
    const c = await context(country)
    const session = c.jar.has(COOKIE) ? await readCurrent(await privateContext(country)) : null
    return { session, authenticated: Boolean(c.jwt), settings: await outcome(() => settings(c)) }
  })
}
export async function reloadChat(country: string): Promise<Outcome<Session>> {
  return outcome(async () => {
    await guard()
    return readCurrent(await privateContext(country))
  })
}
export async function startChat(country: string): Promise<Outcome<Session>> {
  return outcome(async () => {
    await guard()
    const c = await context(country)
    if (c.jar.has(COOKIE)) throw new UiFault("UI_SESSION_EXISTS")
    const { data, capability } = await request("/store/ai/sessions", c.jwt, {
      method: "POST",
      body: { sales: c.sales },
    })
    const session = projectSession(data)
    if (!capability || !/^[A-Za-z0-9_-]{43}$/.test(capability)) throw new UiFault("UI_INVALID_RESPONSE")
    const privateSession: PrivateSession = {
      id: session.marker,
      capability,
      auth: c.auth,
      sales: c.sales,
      expiresAt: session.expiresAt,
    }
    guardCredentials(c.jar, [capability])
    c.jar.set(COOKIE, sealSession(privateSession, c.config.key), {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.max(1, Math.floor((session.expiresAt - Date.now()) / 1000)),
    })
    return session
  })
}
export async function deleteChat(country: string): Promise<Outcome<null>> {
  return outcome(async () => {
    await guard()
    const c = await privateContext(country)
    await request(`/store/ai/sessions/${c.session.id}`, c.jwt, { method: "DELETE", capability: c.session.capability })
    c.jar.delete(COOKIE)
    return null
  })
}
export async function forgetUnavailableChat(country: string): Promise<Outcome<null>> {
  return outcome(async () => {
    await guard()
    const c = await context(country),
      raw = c.jar.get(COOKIE)?.value
    const session = raw ? openSession(raw, c.config.key, c.auth, c.sales) : null
    if (session) {
      try {
        await readCurrent({ ...c, session })
        throw new UiFault("UI_SESSION_EXISTS")
      } catch (error) {
        if (!(error instanceof UiFault) || !["SESSION_EXPIRED", "SESSION_UNAUTHORIZED"].includes(error.code))
          throw error
      }
    }
    c.jar.delete(COOKIE)
    return null
  })
}
export async function sendChat(country: string, value: Pending) {
  return outcome(async () => {
    await guard()
    const c = await privateContext(country),
      pending = readPending(JSON.stringify(value), c.session.id)
    if (!pending) throw new UiFault("UI_INVALID_INPUT")
    const turn = projectTurn(
      (
        await request(`/store/ai/sessions/${c.session.id}/turns`, c.jwt, {
          method: "POST",
          capability: c.session.capability,
          body: { requestId: pending.requestId, expectedRevision: pending.expectedRevision, message: pending.message },
        })
      ).data,
    )
    const session = await readCurrent(c)
    const presentation = await outcome(async () =>
      projectPresentation(
        (
          await request(`/store/ai/sessions/${c.session.id}/presentation`, c.jwt, {
            method: "POST",
            capability: c.session.capability,
            body: { productIds: turn.productIds, citations: turn.citations },
          })
        ).data,
        turn.productIds,
        turn.citations,
      ),
    )
    return { session, reply: turn.reply, replayed: turn.replayed, presentation, steps: turn.steps, usage: turn.usage }
  })
}
export async function readSettings(country: string): Promise<Outcome<Settings>> {
  return outcome(async () => {
    await guard()
    return settings(await context(country))
  })
}
export async function changeSettings(country: string, value: unknown): Promise<Outcome<Settings>> {
  return outcome(async () => {
    await guard()
    const c = await context(country)
    if (!c.jwt) throw new UiFault("MEMORY_UNAUTHORIZED")
    const v = record(value),
      expectedVersion = revision(v.expectedVersion)
    const operation = v.operation
    if (!["enable", "replace", "disable", "delete"].includes(String(operation))) throw new UiFault("UI_INVALID_INPUT")
    const fields =
      operation === "enable"
        ? ["consent", "expectedVersion", "operation", "preferences", "ttlDays"]
        : operation === "replace"
          ? ["expectedVersion", "operation", "preferences", "ttlDays"]
          : ["expectedVersion", "operation"]
    if (Object.keys(v).sort().join() !== fields.sort().join()) throw new UiFault("UI_INVALID_INPUT")
    let body: unknown = { operation, expectedVersion }
    if (operation === "delete") body = { expectedVersion }
    if (operation === "enable" || operation === "replace") {
      if (
        (operation === "enable" && v.consent !== true) ||
        typeof v.ttlDays !== "number" ||
        !Number.isInteger(v.ttlDays) ||
        v.ttlDays < 1 ||
        v.ttlDays > 30
      )
        throw new UiFault("UI_INVALID_INPUT")
      body = {
        operation,
        expectedVersion,
        preferences: preferenceValues(v.preferences),
        ttlDays: v.ttlDays,
        ...(operation === "enable" ? { consent: true } : {}),
      }
    }
    return projectPreferences(
      (
        await request(`/store/ai/preferences/${c.sales.salesChannelId}`, c.jwt, {
          method: operation === "delete" ? "DELETE" : "POST",
          body,
        })
      ).data,
    )
  })
}
