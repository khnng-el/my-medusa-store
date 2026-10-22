import type { EvalCase } from "../evaluation"
import type { PreferenceValues } from "../memory/contracts"
import type { MemoryCase } from "./schema"

export type MemorySimError = { code: "invalid_step" | "unknown_base_case"; stepIndex: number; message: string }
type Row = { enabled: boolean; preferences: PreferenceValues | null; expiresAtDay: number }

// Independent reference of what the Advisor may see, derived from the documented rules of
// modules/ai-conversation/preference-service.ts: enable always (re)writes and restarts the TTL (default 7
// days), replace needs an active opt-in and swaps the whole value, disable/delete clear, expiry is exclusive
// (expired at the TTL boundary), guests never get memory, rows are per customer AND sales channel.
export function simulateMemory(item: MemoryCase, baseCases: readonly Pick<EvalCase, "id" | "context">[]) {
  const asks: Array<{ stepIndex: number; preferences: PreferenceValues | null }> = []
  const errors: MemorySimError[] = []
  const rows = new Map<string, Row>()
  const actors = new Map(item.actors.map((actor) => [actor.id, actor.kind]))
  let day = 0
  const active = (row: Row | undefined): row is Row => !!row && row.enabled && day < row.expiresAtDay
  item.steps.forEach((step, stepIndex) => {
    const fail = (message: string) => errors.push({ code: "invalid_step", stepIndex, message })
    if (step.op === "advance-time") { day += step.days; return }
    const kind = actors.get(step.actor)
    if (!kind) { fail(`unknown actor ${step.actor}`); return }
    if (step.op === "ask") {
      const base = baseCases.find((candidate) => candidate.id === step.baseCaseId)
      if (!base) { errors.push({ code: "unknown_base_case", stepIndex, message: step.baseCaseId }); return }
      const row = rows.get(`${step.actor}|${base.context.salesChannelId}`)
      asks.push({ stepIndex, preferences: kind === "customer" && active(row) ? structuredClone(row.preferences) : null })
      return
    }
    if (kind !== "customer") { fail("only authenticated customers can change preferences"); return }
    const key = `${step.actor}|${step.salesChannelId}`
    if (step.op === "disable" || step.op === "delete") {
      rows.set(key, { enabled: false, preferences: null, expiresAtDay: 0 })
      return
    }
    if (Object.keys(step.preferences).length === 0) { fail("preferences must not be empty"); return }
    if (step.operation === "replace" && !active(rows.get(key))) { fail("replace requires an active opt-in"); return }
    rows.set(key, { enabled: true, preferences: structuredClone(step.preferences), expiresAtDay: day + (step.ttlDays ?? 7) })
  })
  return { asks, errors }
}
