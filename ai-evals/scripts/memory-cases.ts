import fs from "node:fs"
import path from "node:path"
import { validateMemoryCases } from "../../apps/backend/src/lib/ai/evaluation-memory"
import { EvalCaseSchema } from "../../apps/backend/src/lib/ai/evaluation"

// Read-only: validates ai-evals/cases/memory-dev.jsonl against the dev/held-out case files and the reference semantics.
const repo = path.resolve(process.cwd(), "../..")
const lines = (rel: string) => fs.readFileSync(path.join(repo, rel), "utf8").split("\n").filter((line) => line.trim())
const cases = (rel: string) => lines(rel).map((line) => EvalCaseSchema.parse(JSON.parse(line)))

try {
  const result = validateMemoryCases(lines("ai-evals/cases/memory-dev.jsonl").map((line) => JSON.parse(line)),
    cases("ai-evals/cases/dev.jsonl"), cases("ai-evals/cases/held-out.jsonl"))
  console.log(JSON.stringify({ ok: result.ok, validCases: result.cases.length, errors: result.errors }, null, 2))
  process.exitCode = result.ok ? 0 : 1
} catch (error) {
  console.error(`memory-cases failed: ${error instanceof Error ? error.message : "unknown"}`)
  process.exitCode = 2
}
