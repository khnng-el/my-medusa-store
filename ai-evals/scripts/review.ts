import fs from "node:fs"
import path from "node:path"
import {
  joinReviews, proposeDevCandidate, sampleForAudit, sampleTurnsForAudit, sha256, validateReviews,
} from "../../apps/backend/src/lib/ai/evaluation-review"
import type { RunManifestView } from "../../apps/backend/src/lib/ai/evaluation-review"
import { EvalCaseSchema } from "../../apps/backend/src/lib/ai/evaluation"
import type { EvalCase } from "../../apps/backend/src/lib/ai/evaluation"

// Read-only tooling: never writes to ai-evals/runs, ai-evals/cases or any oracle file.
const repo = path.resolve(process.cwd(), "../..")
const lines = (file: string) => fs.readFileSync(file, "utf8").split("\n").filter((line) => line.trim())

function flag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}

function loadCases(): { dev: EvalCase[]; held: EvalCase[] } {
  const read = (name: string) => lines(path.join(repo, "ai-evals/cases", name)).map((line) => EvalCaseSchema.parse(JSON.parse(line)))
  return { dev: read("dev.jsonl"), held: read("held-out.jsonl") }
}

function loadRun(runId: string) {
  if (!/^[a-zA-Z0-9._-]+$/.test(runId)) { throw new Error("invalid_run_id") }
  const dir = path.join(repo, "ai-evals/runs", runId)
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8")) as RunManifestView
  const recordsText = fs.readFileSync(path.join(dir, "records.jsonl"), "utf8")
  return { manifest, recordsText, recordsFile: path.join(dir, "records.jsonl") }
}

function loadReviews(runId: string, args: string[]): unknown[] {
  const file = flag(args, "--reviews-file") ?? path.join(repo, "ai-evals/reviews", `${runId}.jsonl`)
  return lines(file).map((line) => JSON.parse(line))
}

function main(argv: string[]): number {
  const args = argv.filter((arg) => arg !== "--")
  const [command, target] = args
  if (!command || !target) { throw new Error("usage: review <validate|join|audit-sample|candidate> <runId|file> [--seed s] [--rate r] [--reviews-file f]") }
  const { dev, held } = loadCases()
  if (command === "candidate") {
    const result = proposeDevCandidate(JSON.parse(fs.readFileSync(target, "utf8")), dev, held)
    console.log(JSON.stringify({ ok: result.ok, errors: result.errors }, null, 2))
    return result.ok ? 0 : 1
  }
  const run = loadRun(target)
  if (command === "audit-sample") {
    const seed = flag(args, "--seed") ?? ""
    const items = lines(run.recordsFile).map((line) => JSON.parse(line) as { caseId: string; family: string })
    const sample = sampleForAudit(items, seed, Number(flag(args, "--rate") ?? "0.2"))
    console.log(JSON.stringify({ runId: target, seed, total: items.length, sampled: sample.length, caseIds: sample }, null, 2))
    return 0
  }
  if (command === "audit-turns") {
    const judged = (loadReviews(target, args) as Array<{ caseId: string; turnIndex?: number; verdict: string; reviewerRole: string }>)
      .filter((review) => review.reviewerRole === "llm-judge")
    const sample = sampleTurnsForAudit(judged, flag(args, "--seed") ?? "", Number(flag(args, "--rate") ?? "0.2"))
    console.log(JSON.stringify({ runId: target, judged: judged.length, sampled: sample.length, turns: sample }, null, 2))
    return 0
  }
  const rawBefore = sha256(run.recordsText)
  const validated = validateReviews({ ...run, cases: [...dev, ...held], reviews: loadReviews(target, args) })
  if (command === "validate") {
    console.log(JSON.stringify({ ok: validated.ok, accepted: validated.accepted.length, errors: validated.errors }, null, 2))
    return validated.ok ? 0 : 1
  }
  if (command === "join") {
    if (!validated.ok) {
      console.log(JSON.stringify({ ok: false, errors: validated.errors }, null, 2))
      return 1
    }
    const summary = joinReviews({ recordsText: run.recordsText, accepted: validated.accepted, runId: target })
    const rawAfter = sha256(fs.readFileSync(run.recordsFile, "utf8"))
    if (rawBefore !== rawAfter) { throw new Error("raw_records_changed_during_join") }
    console.log(JSON.stringify({ ok: true, ...summary }, null, 2))
    return 0
  }
  throw new Error("unknown_command")
}

try { process.exitCode = main(process.argv.slice(2)) }
catch (error) { console.error(`review failed: ${error instanceof Error ? error.message : "unknown"}`); process.exitCode = 2 }
