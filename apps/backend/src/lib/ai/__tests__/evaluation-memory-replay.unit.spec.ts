import fs from "node:fs"
import path from "node:path"
import { PreferenceChangeSchema, assertMemoryCurrent } from "../memory/contracts"
import { MemoryCaseSchema, sameValue } from "../evaluation-memory"
import type { MemoryCase } from "../evaluation-memory"
import type { EvalCase } from "../evaluation"
import {
  changePreference, expirePreference, initializePreference, preferenceSnapshot, resolvePreferenceIdentity,
} from "../../../modules/ai-conversation/preference-service"
import type { PreferenceCrud, PreferenceRow } from "../../../modules/ai-conversation/preference-service"

// Replays every memory-dev case through the real preference business logic (enable/replace/disable/delete,
// expiry, snapshot) with an in-memory CRUD and a fake clock. This checks the hand-written oracles and the
// reference semantics against the actual service rules. It does not exercise Postgres locking or HTTP.
const repo = path.resolve(process.cwd(), "../..")
const lines = (rel: string) => fs.readFileSync(path.join(repo, rel), "utf8").trim().split("\n").map((l) => JSON.parse(l))
const dev: EvalCase[] = lines("ai-evals/cases/dev.jsonl")
const cases: MemoryCase[] = lines("ai-evals/cases/memory-dev.jsonl").map((c) => MemoryCaseSchema.parse(c))
const DAY = 86400000

function memoryCrud(): PreferenceCrud & { rows: Map<string, PreferenceRow> } {
  const rows = new Map<string, PreferenceRow>()
  return {
    rows,
    listAiPreferences: async (filter) => (filter.id && rows.has(filter.id) ? [rows.get(filter.id)!] : []),
    createAiPreferences: async (value) => { rows.set(value.id, { ...value }); return rows.get(value.id)! },
    updateAiPreferences: async (value) => {
      const next = { ...rows.get(value.id)!, ...value }
      rows.set(value.id, next)
      return next
    },
  }
}

async function replay(item: MemoryCase) {
  const crud = memoryCrud()
  const ctx = {} as never
  const kinds = new Map(item.actors.map((a) => [a.id, a.kind]))
  const identity = (actor: string, channel: string) => resolvePreferenceIdentity({
    customerId: `customer-${actor}`, salesChannelId: channel, allowedSalesChannelIds: [channel] })
  const live = async (actor: string, channel: string) => {
    const { subject, channel: ch } = identity(actor, channel)
    await initializePreference(crud, subject, ch, ctx)
    const original = (await crud.listAiPreferences({ id: subject }, {}, ctx))[0]
    return { subject, original, row: await expirePreference(crud, original, ctx) }
  }
  const observed: unknown[] = []
  let now = Date.UTC(2026, 9, 20, 8, 0, 0)
  jest.setSystemTime(now)
  for (const step of item.steps) {
    if (step.op === "advance-time") { now += step.days * DAY; jest.setSystemTime(now); continue }
    if (step.op === "ask") {
      const base = dev.find((c) => c.id === step.baseCaseId)!
      if (kinds.get(step.actor) === "guest") { observed.push(null); continue }
      const { row } = await live(step.actor, base.context.salesChannelId)
      const snapshot = preferenceSnapshot(row)
      assertMemoryCurrent({ version: "shopping-memory-v1", snapshot })
      observed.push(snapshot.enabled ? snapshot.preferences : null)
      continue
    }
    const { original, row } = await live(step.actor, step.salesChannelId)
    const revision = preferenceSnapshot(row).revision
    if (step.op === "disable" || step.op === "delete") {
      await changePreference(crud, original, { operation: step.op, expectedVersion: revision }, ctx)
    } else {
      const raw = step.operation === "enable"
        ? { operation: "enable", expectedVersion: revision, consent: true, preferences: step.preferences, ttlDays: step.ttlDays }
        : { operation: "replace", expectedVersion: revision, preferences: step.preferences, ttlDays: step.ttlDays }
      await changePreference(crud, original, PreferenceChangeSchema.parse(raw), ctx)
    }
  }
  return observed
}

describe("memory-dev cases replayed through the real preference service logic", () => {
  beforeAll(() => {
    jest.useFakeTimers()
    process.env.AI_PYTHON_MEMORY_MODE = "medusa"
    process.env.AI_MEMORY_SUBJECT_KEY = "k".repeat(40) + "-test-only-subject-key"
  })
  afterAll(() => {
    jest.useRealTimers()
    delete process.env.AI_PYTHON_MEMORY_MODE
    delete process.env.AI_MEMORY_SUBJECT_KEY
  })

  it.each(cases.map((c) => [c.id, c] as const))("%s matches its oracle", async (_id, item) => {
    const observed = await replay(item)
    const expected = item.steps.flatMap((step) => (step.op === "ask" ? [step.expect.preferences] : []))
    expect(observed.length).toBe(expected.length)
    observed.forEach((value, index) => { expect(sameValue(value, expected[index])).toBe(true) })
  })

  it("is not vacuous: a wrong oracle (expiry boundary or stale value) disagrees with the real logic", async () => {
    const expiry = structuredClone(cases.find((c) => c.family === "mem-expiry")!)
    const firstAsk = expiry.steps.find((step) => step.op === "ask")!
    if (firstAsk.op === "ask") { firstAsk.expect.preferences = { sizes: ["M"] } }
    const observed = await replay(expiry)
    expect(sameValue(observed[0], { sizes: ["M"] })).toBe(false)
    const guest = structuredClone(cases.find((c) => c.family === "mem-owner-isolation")!)
    const leaky = guest.steps.find((step) => step.op === "ask" && step.actor === "B")!
    if (leaky.op === "ask") { leaky.expect.preferences = { colors: ["white"] } }
    const result = await replay(guest)
    expect(sameValue(result[0], { colors: ["white"] })).toBe(false)
  })
})
