export type Sales = { regionId: string; salesChannelId: string; currency: string }
export type History = { role: "user" | "assistant"; content: string }[]
export type Session = { marker: string; revision: number; expiresAt: number; history: History }
export type Preferences = {
  sizes?: string[]
  colors?: string[]
  categories?: string[]
  budget?: { amount: string; currency: string }
}
export type Settings = { revision: number; enabled: boolean; expiresAt: number | null; preferences: Preferences | null }
/** A sent turn kept for an exact retry; `focusProductId` is the product asked about from its page (optional). */
export type Pending = { marker: string; requestId: string; expectedRevision: number; message: string; focusProductId?: string }
export type Presentation = {
  cards: {
    productId: string
    title: string
    demo: boolean
    /** Product page slug, image URL and per-variant size label; null when Medusa has none or it is not safe. */
    handle: string | null
    thumbnail: string | null
    /** Why the card fits, as confirmed by Medusa data ("nam", "áo sơ mi", "size M"); empty when unknown. */
    matches: string[]
    quotes: {
      variantId: string
      label: string | null
      amount: string | null
      currency: string
      quantity: number
      availability: "available" | "unavailable" | "unknown"
      observedAt: string
    }[]
  }[]
  sources: { sourceId: string; version: string; passageId: string; text: string; demo: boolean }[]
  missingProducts: number
  missingSources: number
  truncated: boolean
}
/** One step of the last turn for the "Hành trình xử lý" panel (fixed vocabulary from Medusa, display only). */
export type TurnStep = {
  agent: "coordinator" | "product" | "support" | "advisor" | "compose" | "medusa"
  kind: "model" | "tool" | "rule" | "route" | "compose" | "verify"
  name: string | null
  ms: number
  status: "ok" | "error"
}
export type TurnUsage = { modelCalls: number; toolCalls: number; totalMs: number }
export type UiError = { ok: false; code: string; retryable: boolean }
export type Outcome<T> = { ok: true; data: T } | UiError
export const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"]
export const COLOR_OPTIONS = [
  "black",
  "white",
  "blue",
  "red",
  "green",
  "yellow",
  "pink",
  "purple",
  "brown",
  "gray",
  "beige",
]
export const CATEGORY_OPTIONS = [
  "shirt",
  "t-shirt",
  "trousers",
  "jeans",
  "dress",
  "skirt",
  "jacket",
  "shoes",
  "accessories",
]

export const record = (v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("UI_INVALID_RESPONSE")
  return v as Record<string, unknown>
}
export const id = (v: unknown): string => {
  if (typeof v !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(v)) throw new Error("UI_INVALID_RESPONSE")
  return v
}
export const revision = (v: unknown, max = 2147483646): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > max) throw new Error("UI_INVALID_RESPONSE")
  return v
}
export function preferenceValues(value: unknown): Preferences {
  const v = record(value),
    result: Preferences = {}
  if (Object.keys(v).some((k) => !["sizes", "colors", "categories", "budget"].includes(k)))
    throw new Error("UI_INVALID_INPUT")
  for (const [field, allowed] of [
    ["sizes", SIZE_OPTIONS],
    ["colors", COLOR_OPTIONS],
    ["categories", CATEGORY_OPTIONS],
  ] as const) {
    const a = v[field]
    if (a === undefined) continue
    if (
      !Array.isArray(a) ||
      a.length < 1 ||
      a.length > 6 ||
      new Set(a).size !== a.length ||
      a.some((x) => typeof x !== "string" || !allowed.includes(x))
    )
      throw new Error("UI_INVALID_INPUT")
    result[field] = [...a]
  }
  if (v.budget !== undefined) {
    const b = record(v.budget)
    if (
      Object.keys(b).sort().join() !== "amount,currency" ||
      typeof b.amount !== "string" ||
      !/^(0|[1-9]\d{0,11})(\.\d{1,4})?$/.test(b.amount) ||
      !/[1-9]/.test(b.amount) ||
      typeof b.currency !== "string" ||
      !["VND", "USD", "EUR", "GBP"].includes(b.currency)
    )
      throw new Error("UI_INVALID_INPUT")
    result.budget = { amount: b.amount, currency: b.currency }
  }
  return result
}
export function projectSession(value: unknown): Session {
  const v = record(record(value).session),
    state = record(v.state)
  if (!Array.isArray(state.history) || state.history.length > 12) throw new Error("UI_INVALID_RESPONSE")
  const history: History = state.history.map((row) => {
    const r = record(row)
    if (
      !["user", "assistant"].includes(String(r.role)) ||
      typeof r.content !== "string" ||
      r.content.length < 1 ||
      r.content.length > 4000
    )
      throw new Error("UI_INVALID_RESPONSE")
    return { role: r.role as "user" | "assistant", content: r.content }
  })
  const expiresAt = typeof v.expiresAt === "string" ? Date.parse(v.expiresAt) : NaN
  if (!Number.isFinite(expiresAt)) throw new Error("UI_INVALID_RESPONSE")
  return { marker: id(v.id), revision: revision(v.revision, 60), expiresAt, history }
}
export function projectPreferences(value: unknown): Settings {
  const v = record(record(record(value).memory).snapshot)
  if (
    typeof v.enabled !== "boolean" ||
    (v.expiresAt !== null &&
      (typeof v.expiresAt !== "number" || !Number.isSafeInteger(v.expiresAt) || v.expiresAt <= 0))
  )
    throw new Error("UI_INVALID_RESPONSE")
  if (
    (v.enabled && (v.expiresAt === null || v.preferences === null)) ||
    (!v.enabled && (v.expiresAt !== null || v.preferences !== null))
  )
    throw new Error("UI_INVALID_RESPONSE")
  return {
    revision: revision(v.revision),
    enabled: v.enabled,
    expiresAt: v.expiresAt as number | null,
    preferences: v.preferences === null ? null : preferenceValues(v.preferences),
  }
}
export function projectTurn(value: unknown) {
  const v = record(value),
    r = record(v.result)
  if (
    typeof r.reply !== "string" ||
    !r.reply ||
    r.reply.length > 4000 ||
    typeof v.replayed !== "boolean" ||
    !Array.isArray(r.productIds) ||
    r.productIds.length > 10 ||
    !Array.isArray(r.citations) ||
    r.citations.length > 8
  )
    throw new Error("UI_INVALID_RESPONSE")
  const productIds = r.productIds.map(id)
  const citations = r.citations.map((c) => {
    const p = record(c)
    return { sourceId: id(p.sourceId), version: id(p.version), passageId: id(p.passageId) }
  })
  if (
    new Set(productIds).size !== productIds.length ||
    new Set(citations.map((c) => c.passageId)).size !== citations.length
  )
    throw new Error("UI_INVALID_RESPONSE")
  return { revision: revision(v.revision, 60), replayed: v.replayed, reply: r.reply, productIds, citations,
    steps: projectSteps(r.steps), usage: projectUsage(r.usage) }
}
const AGENTS = ["coordinator", "product", "support", "advisor", "compose", "medusa"]
const KINDS = ["model", "tool", "rule", "route", "compose", "verify"]
/** Steps are optional (older turns have none); anything outside the fixed vocabulary fails closed. */
export function projectSteps(value: unknown): TurnStep[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > 24) throw new Error("UI_INVALID_RESPONSE")
  return value.map((item) => {
    const s = record(item)
    if (
      !AGENTS.includes(String(s.agent)) ||
      !KINDS.includes(String(s.kind)) ||
      !["ok", "error"].includes(String(s.status)) ||
      !Number.isInteger(s.ms) ||
      (s.ms as number) < 0 ||
      (s.ms as number) > 60000
    )
      throw new Error("UI_INVALID_RESPONSE")
    return {
      agent: s.agent as TurnStep["agent"],
      kind: s.kind as TurnStep["kind"],
      name: s.name === null || s.name === undefined ? null : id(s.name),
      ms: s.ms as number,
      status: s.status as TurnStep["status"],
    }
  })
}
function projectUsage(value: unknown): TurnUsage | null {
  if (value === undefined || value === null) return null
  const u = record(value)
  const count = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100 ? (v as number) : null)
  const modelCalls = count(u.modelCalls), toolCalls = count(u.toolCalls)
  const totalMs = typeof u.totalMs === "number" && Number.isFinite(u.totalMs) && u.totalMs >= 0 ? Math.round(u.totalMs) : null
  return modelCalls === null || toolCalls === null || totalMs === null ? null : { modelCalls, toolCalls, totalMs }
}
const HANDLE = /^[a-z0-9][a-z0-9-]{0,199}$/
function optionalHandle(value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== "string" || !HANDLE.test(value)) throw new Error("UI_INVALID_RESPONSE")
  return value
}
function optionalImage(value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== "string" || value.length > 500) throw new Error("UI_INVALID_RESPONSE")
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error("UI_INVALID_RESPONSE")
  }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("UI_INVALID_RESPONSE")
  return value
}
function optionalMatches(value: unknown): string[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > 6) throw new Error("UI_INVALID_RESPONSE")
  return value.map((item) => {
    if (typeof item !== "string" || !item.trim() || item.length > 40) throw new Error("UI_INVALID_RESPONSE")
    return item
  })
}
function optionalLabel(value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== "string" || !value.trim() || value.length > 40) throw new Error("UI_INVALID_RESPONSE")
  return value
}
export function projectPresentation(
  value: unknown,
  ids: string[],
  citations: { sourceId: string; version: string; passageId: string }[],
): Presentation {
  const v = record(value)
  if (
    !Array.isArray(v.cards) ||
    v.cards.length > 10 ||
    !Array.isArray(v.sources) ||
    v.sources.length > 8 ||
    typeof v.truncated !== "boolean"
  )
    throw new Error("UI_INVALID_RESPONSE")
  let quoteCount = 0
  const cards: Presentation["cards"] = v.cards.map((item) => {
    const c = record(item),
      productId = id(c.productId)
    if (
      !ids.includes(productId) ||
      typeof c.title !== "string" ||
      !c.title ||
      c.title.length > 200 ||
      typeof c.demo !== "boolean" ||
      !Array.isArray(c.quotes)
    )
      throw new Error("UI_INVALID_RESPONSE")
    const quotes: Presentation["cards"][number]["quotes"] = c.quotes.map((item) => {
      const q = record(item)
      if (
        (q.amount !== null && (typeof q.amount !== "string" || !/^(0|[1-9]\d{0,11})(\.\d{1,4})?$/.test(q.amount))) ||
        typeof q.currency !== "string" ||
        !/^[A-Z]{3}$/.test(q.currency) ||
        !["available", "unavailable", "unknown"].includes(String(q.availability)) ||
        typeof q.observedAt !== "string" ||
        !Number.isFinite(Date.parse(q.observedAt))
      )
        throw new Error("UI_INVALID_RESPONSE")
      const quantity = revision(q.quantity, 100)
      if (!quantity || ++quoteCount > 20) throw new Error("UI_INVALID_RESPONSE")
      return {
        variantId: id(q.variantId),
        label: optionalLabel(q.label),
        amount: q.amount as string | null,
        currency: q.currency,
        quantity,
        availability: q.availability as "available" | "unavailable" | "unknown",
        observedAt: q.observedAt,
      }
    })
    return { productId, title: c.title, demo: c.demo, handle: optionalHandle(c.handle), thumbnail: optionalImage(c.thumbnail), matches: optionalMatches(c.matches), quotes }
  })
  const sources = v.sources.map((item) => {
    const s = record(item),
      sourceId = id(s.sourceId),
      version = id(s.version),
      passageId = id(s.passageId)
    if (
      !citations.some((c) => c.sourceId === sourceId && c.version === version && c.passageId === passageId) ||
      typeof s.text !== "string" ||
      !s.text ||
      s.text.length > 1500 ||
      typeof s.demo !== "boolean"
    )
      throw new Error("UI_INVALID_RESPONSE")
    return { sourceId, version, passageId, text: s.text, demo: s.demo }
  })
  if (
    new Set(cards.map((c) => c.productId)).size !== cards.length ||
    new Set(sources.map((s) => s.passageId)).size !== sources.length
  )
    throw new Error("UI_INVALID_RESPONSE")
  return {
    cards,
    sources,
    missingProducts: revision(v.missingProducts, 10),
    missingSources: revision(v.missingSources, 8),
    truncated: v.truncated,
  }
}
