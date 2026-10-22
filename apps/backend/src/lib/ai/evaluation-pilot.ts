import type { EvalConfiguration } from "./evaluation-runner"

export type PilotRun = {
  runId: string
  configurationId: EvalConfiguration
  // Hash of the prompts used by the run. Runs of one configuration are only comparable when it is identical.
  promptHash?: string
  records: Array<{
    caseId: string
    family: string
    hardConstraintsPassed: boolean
    turns: Array<{ errorCode: string | null; usage?: { modelCalls: number } | null }>
  }>
}

type Outcome = "pass" | "fail" | `error:${string}`

// Aggregates repeated runs of the same configuration. Pass means "met the automatic hard constraints", not task
// success or answer quality. A case is unstable when its outcome class differs between runs of one configuration.
export function summarizePilot(runs: readonly PilotRun[]) {
  const configurations: Partial<Record<EvalConfiguration, {
    runs: number
    perRun: Array<{ runId: string; cases: number; pass: number; error: number; modelCalls: number }>
    meanPassRate: number
    minPassRate: number
    maxPassRate: number
    outcomes: Record<string, Outcome[]>
    unstableCases: string[]
    instabilityMeasured: boolean
  }>> = {}
  for (const id of ["B0", "B1", "B2"] as const) {
    const group = runs.filter((run) => run.configurationId === id)
    if (!group.length) { continue }
    const caseSet = (run: PilotRun) => run.records.map((r) => r.caseId).sort().join("|")
    if (group.some((run) => caseSet(run) !== caseSet(group[0]))) { throw new Error("case_set_mismatch") }
    if (group.some((run) => run.promptHash !== group[0].promptHash)) { throw new Error("mixed_prompt_versions") }
    const outcomes: Record<string, Outcome[]> = {}
    const perRun = group.map((run) => {
      let pass = 0, error = 0, modelCalls = 0
      for (const record of run.records) {
        const code = record.turns.find((turn) => turn.errorCode)?.errorCode ?? null
        const outcome: Outcome = code ? `error:${code}` : record.hardConstraintsPassed ? "pass" : "fail"
        ;(outcomes[record.caseId] ??= []).push(outcome)
        if (outcome === "pass") { pass += 1 } else if (code) { error += 1 }
        modelCalls += record.turns.reduce((sum, turn) => sum + (turn.usage?.modelCalls ?? 0), 0)
      }
      return { runId: run.runId, cases: run.records.length, pass, error, modelCalls }
    })
    const rates = perRun.map((run) => run.pass / run.cases)
    configurations[id] = {
      runs: group.length, perRun, meanPassRate: rates.reduce((a, b) => a + b, 0) / rates.length,
      minPassRate: Math.min(...rates), maxPassRate: Math.max(...rates), outcomes,
      unstableCases: Object.entries(outcomes).filter(([, list]) => new Set(list.map((o) => (o === "pass" ? "pass" : "not-pass"))).size > 1)
        .map(([caseId]) => caseId).sort(),
      instabilityMeasured: group.length >= 2,
    }
  }
  return { configurations }
}
