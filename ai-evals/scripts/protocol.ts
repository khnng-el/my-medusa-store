import fs from "node:fs"
import path from "node:path"
import { checkProtocol, freezeProtocol } from "../../apps/backend/src/lib/ai/evaluation-protocol"

// Read-only unless `freeze --write` succeeds; the draft manifest is never modified.
const repo = path.resolve(process.cwd(), "../..")
const manifestFile = path.join(repo, "ai-evals/manifests/protocol/evaluation-protocol-v1.json")
const frozenFile = path.join(repo, "ai-evals/manifests/protocol/evaluation-protocol-v1.frozen.json")

function context() {
  const runsDir = path.join(repo, "ai-evals/runs")
  const runs = fs.readdirSync(runsDir).flatMap((runId) => {
    const file = path.join(runsDir, runId, "manifest.json")
    if (!fs.existsSync(file)) { return [] }
    const m = JSON.parse(fs.readFileSync(file, "utf8")) as { configurationId: string; heldOutExecuted?: boolean }
    return [{ runId, configurationId: m.configurationId, heldOutExecuted: m.heldOutExecuted === true }]
  })
  return {
    devText: fs.readFileSync(path.join(repo, "ai-evals/cases/dev.jsonl"), "utf8"),
    heldText: fs.readFileSync(path.join(repo, "ai-evals/cases/held-out.jsonl"), "utf8"),
    memoryText: fs.existsSync(path.join(repo, "ai-evals/cases/memory-dev.jsonl"))
      ? fs.readFileSync(path.join(repo, "ai-evals/cases/memory-dev.jsonl"), "utf8") : undefined,
    runs,
  }
}

function main(argv: string[]): number {
  const [command, ...rest] = argv.filter((arg) => arg !== "--")
  // After the freeze, `check` verifies the frozen file (the draft would flag held-out runs as executed before the freeze).
  const input = JSON.parse(fs.readFileSync(command === "check" && fs.existsSync(frozenFile) ? frozenFile : manifestFile, "utf8"))
  const ctx = context()
  if (command === "check") {
    const result = checkProtocol(input, ctx)
    console.log(JSON.stringify({ ok: result.errors.length === 0, freezable: result.freezable, errors: result.errors,
      pending: result.pending, runsInspected: ctx.runs.length }, null, 2))
    return result.errors.length === 0 ? 0 : 1
  }
  if (command === "freeze") {
    const frozen = freezeProtocol(input, ctx, new Date())
    if (rest.includes("--write")) {
      if (fs.existsSync(frozenFile)) { throw new Error("frozen_file_exists") }
      fs.writeFileSync(frozenFile, `${JSON.stringify(frozen, null, 2)}\n`, { flag: "wx" })
    }
    console.log(JSON.stringify({ frozen: true, protocolSha256: frozen.protocolSha256, written: rest.includes("--write") }, null, 2))
    return 0
  }
  throw new Error("usage: protocol <check|freeze [--write]>")
}

try { process.exitCode = main(process.argv.slice(2)) }
catch (error) { console.error(`protocol failed: ${error instanceof Error ? error.message : "unknown"}`); process.exitCode = 1 }
