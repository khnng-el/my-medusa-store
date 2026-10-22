import fs from "node:fs"
import path from "node:path"
import { summarizePilot } from "../../apps/backend/src/lib/ai/evaluation-pilot"
import type { PilotRun } from "../../apps/backend/src/lib/ai/evaluation-pilot"

// Read-only: summarizes dev runs `pl12-<config>-dev-*` per configuration. `--latest N` keeps the N newest runs of each
// configuration (default 3) among runs that share the newest run's prompt hash, so different prompt versions are never
// mixed into one "stability" figure; `excluded` counts the older-version runs left out. Held-out runs are never read.
// Pass means "met the automatic hard constraints" only.
const repo = path.resolve(process.cwd(), "../..")
const runsDir = path.join(repo, "ai-evals/runs")
const args = process.argv.slice(2).filter((arg) => arg !== "--")
const latest = args[0] === "--latest" ? Number(args[1]) : 3
if (!Number.isInteger(latest) || latest < 1 || latest > 20) { console.error("pilot-summary failed: invalid --latest"); process.exit(2) }

const runs: PilotRun[] = []
for (const config of ["b0", "b1", "b2"] as const) {
  const ids = fs.readdirSync(runsDir).filter((name) => name.startsWith(`pl12-${config}-dev-`)).sort().slice(-latest)
  for (const runId of ids) {
    const manifest = JSON.parse(fs.readFileSync(path.join(runsDir, runId, "manifest.json"), "utf8")) as { heldOutExecuted?: boolean; hashes?: { prompt?: string } }
    if (manifest.heldOutExecuted) { console.error("pilot-summary failed: held-out run found"); process.exit(2) }
    const records = fs.readFileSync(path.join(runsDir, runId, "records.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line))
    runs.push({ runId, configurationId: config.toUpperCase() as PilotRun["configurationId"], promptHash: manifest.hashes?.prompt, records })
  }
}
// Keep, per configuration, only runs that share the newest run's prompt hash (runs are listed oldest to newest).
const kept = runs.filter((run) => {
  const newest = [...runs].reverse().find((candidate) => candidate.configurationId === run.configurationId)!
  return run.promptHash === newest.promptHash
})
try { console.log(JSON.stringify({ ...summarizePilot(kept), excluded: runs.length - kept.length }, null, 2)) }
catch (error) { console.error(`pilot-summary failed: ${error instanceof Error ? error.message : "unknown"}`); process.exitCode = 1 }
