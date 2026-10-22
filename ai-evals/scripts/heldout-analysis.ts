import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"

// Read-only analysis of held-out runs under the frozen protocol: Wilson intervals, paired cluster bootstrap by family.
const repo = path.resolve(process.cwd(), "../..")
const runsDir = path.join(repo, "ai-evals/runs")
const protocol = JSON.parse(fs.readFileSync(path.join(repo, "ai-evals/manifests/protocol/evaluation-protocol-v1.frozen.json"), "utf8"))
const CONFIGS = ["B0", "B1", "B2"] as const
const aborted: string[] = []

type Rec = { caseId: string; family: string; hardConstraintsPassed: boolean; turns: Array<{ errorCode?: string | null; usage?: { modelCalls: number; inputTokens: number | null; outputTokens: number | null; totalMs: number } }> }
const runs: Record<string, Array<{ runId: string; records: Rec[] }>> = { B0: [], B1: [], B2: [] }
for (const name of fs.readdirSync(runsDir).sort()) {
  const file = path.join(runsDir, name, "manifest.json")
  if (!fs.existsSync(file)) { continue }
  const m = JSON.parse(fs.readFileSync(file, "utf8"))
  if (m.heldOutExecuted !== true || m.protocolSha256 !== protocol.protocolSha256) { continue }
  const summaryFile = path.join(runsDir, name, "summary.json")
  // A run without a summary was aborted before it finished: kept as evidence, excluded from the analysis.
  if (!fs.existsSync(summaryFile)) { aborted.push(name); continue }
  const summary = JSON.parse(fs.readFileSync(summaryFile, "utf8"))
  if (summary.incomplete) { aborted.push(name); continue }
  const records = fs.readFileSync(path.join(runsDir, name, "records.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Rec)
  runs[m.configurationId].push({ runId: name, records })
}

function wilson(k: number, n: number, z = 1.959964): [number, number] {
  const p = k / n, d = 1 + z * z / n
  const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d
  return [Math.max(0, c - h), Math.min(1, c + h)]
}
function rng(seed: string) {
  let a = parseInt(createHash("sha256").update(seed).digest("hex").slice(0, 8), 16)
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const pct = (x: number) => `${(100 * x).toFixed(1)}%`
const quantile = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0 }

// Per-scenario score = mean pass over the runs of a configuration; family is the cluster.
const score: Record<string, Map<string, { family: string; value: number }>> = {}
const completed = Object.fromEntries(CONFIGS.map((id) => [id, runs[id].length]))
const out: Record<string, unknown> = { protocolSha256: protocol.protocolSha256, completedRuns: completed, abortedRuns: aborted,
  protocolDeviation: CONFIGS.some((id) => runs[id].length < protocol.runs.heldOutRunsPerConfiguration)
    ? `protocol requires ${protocol.runs.heldOutRunsPerConfiguration} runs per configuration; fewer were completed` : null, configurations: {} }
for (const id of CONFIGS) {
  const rs = runs[id]
  if (rs.length < 1) { throw new Error(`${id}: no completed held-out run`) }
  const perRun = rs.map((r) => {
    const n = r.records.length, k = r.records.filter((x) => x.hardConstraintsPassed).length
    const errors: Record<string, number> = {}
    for (const rec of r.records) { for (const t of rec.turns) { if (t.errorCode) { errors[t.errorCode] = (errors[t.errorCode] ?? 0) + 1 } } }
    return { runId: r.runId, scenarios: n, passed: k, rate: k / n, wilson95: wilson(k, n), errorTurns: errors }
  })
  const all = rs.flatMap((r) => r.records)
  const k = all.filter((x) => x.hardConstraintsPassed).length
  const turns = all.flatMap((x) => x.turns), ms = turns.map((t) => t.usage?.totalMs ?? 0).filter((v) => v > 0)
  const sum = (f: (t: Rec["turns"][number]) => number) => turns.reduce((a, t) => a + f(t), 0)
  out.configurations = { ...(out.configurations as object), [id]: { perRun, pooled: { scenarioRuns: all.length, passed: k, rate: k / all.length, wilson95: wilson(k, all.length) },
    betweenRunRange: [Math.min(...perRun.map((r) => r.rate)), Math.max(...perRun.map((r) => r.rate))],
    latencyMs: { p50: quantile(ms, 0.5), p95: quantile(ms, 0.95) }, modelCalls: sum((t) => t.usage?.modelCalls ?? 0),
    inputTokens: sum((t) => t.usage?.inputTokens ?? 0), outputTokens: sum((t) => t.usage?.outputTokens ?? 0) } }
  const byCase = new Map<string, { family: string; value: number }>()
  for (const caseId of new Set(all.map((x) => x.caseId))) {
    const rows = all.filter((x) => x.caseId === caseId)
    byCase.set(caseId, { family: rows[0].family, value: rows.filter((x) => x.hardConstraintsPassed).length / rows.length })
  }
  score[id] = byCase
}

const families = [...new Set([...score.B0.values()].map((v) => v.family))].sort()
const comparisons: Record<string, unknown> = {}
for (const [a, b] of [["B1", "B0"], ["B2", "B0"], ["B2", "B1"]] as const) {
  const caseIds = [...score[a].keys()]
  const diffByFamily = families.map((f) => {
    const ids = caseIds.filter((c) => score[a].get(c)!.family === f)
    return { n: ids.length, d: ids.reduce((s, c) => s + score[a].get(c)!.value - score[b].get(c)!.value, 0) }
  })
  const total = diffByFamily.reduce((s, x) => s + x.n, 0)
  const point = diffByFamily.reduce((s, x) => s + x.d, 0) / total
  const rand = rng(protocol.statistics.seed), samples: number[] = []
  for (let i = 0; i < protocol.statistics.resamples; i++) {
    let n = 0, d = 0
    for (let j = 0; j < families.length; j++) { const f = diffByFamily[Math.floor(rand() * families.length)]; n += f.n; d += f.d }
    samples.push(d / n)
  }
  comparisons[`${a}-${b}`] = { difference: point, interval95: [quantile(samples, 0.025), quantile(samples, 0.975)], clusters: families.length, resamples: protocol.statistics.resamples }
}
out.comparisons = comparisons
fs.writeFileSync(path.join(repo, "ai-evals/runs/heldout-analysis.json"), JSON.stringify(out, null, 2) + "\n")
const cfg = out.configurations as Record<string, any>
console.log(JSON.stringify({ completedRuns: completed, abortedRuns: aborted }))
console.log("| Cấu hình | Lần chạy | Đạt/60 | Tỷ lệ (Wilson 95%) |\n|---|---|---|---|")
for (const id of CONFIGS) {
  cfg[id].perRun.forEach((r: any, i: number) => console.log(`| ${id} | ${i + 1} | ${r.passed}/${r.scenarios} | ${pct(r.rate)} (${pct(r.wilson95[0])}-${pct(r.wilson95[1])}) |`))
  const p = cfg[id].pooled; console.log(`| ${id} | gộp | ${p.passed}/${p.scenarioRuns} | ${pct(p.rate)} (${pct(p.wilson95[0])}-${pct(p.wilson95[1])}) |`)
}
for (const [k, v] of Object.entries(comparisons) as Array<[string, any]>) {
  console.log(`${k}: ${(100 * v.difference).toFixed(1)} điểm %, khoảng 95% [${(100 * v.interval95[0]).toFixed(1)}, ${(100 * v.interval95[1]).toFixed(1)}] (bootstrap ${v.resamples} lần, ${v.clusters} family)`)
}
