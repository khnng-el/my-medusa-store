import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import { FixtureKnowledge } from "../../apps/backend/src/lib/ai/adapters/fixture-knowledge"
import { EvalCaseSchema } from "../../apps/backend/src/lib/ai/evaluation"
import { RETRIEVAL_CONFIG } from "../../apps/backend/src/lib/ai/retrieval/bm25"
import { AiError } from "../../apps/backend/src/lib/ai/errors"
import { printSafeRunnerError } from "../../apps/backend/src/lib/ai/evaluation-runner"

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((arg) => arg !== "--")
  if (JSON.parse(fs.readFileSync("package.json", "utf8")).name !== "@dtc/backend") {
    throw new AiError("configuration")
  }
  if (args.length === 1 && args[0] === "--benchmark") {
    return require("./retrieval-benchmark").runRetrievalBenchmark()
  }
  if (args.length) {
    throw new AiError("configuration")
  }
  const repo = path.resolve(process.cwd(), "../..")
  const devFile = path.join(repo, "ai-evals/cases/dev.jsonl")
  const cases = fs.readFileSync(devFile, "utf8").trim().split("\n")
    .map((line) => EvalCaseSchema.parse(JSON.parse(line)))
  if (cases.some((item) => item.split !== "dev")) { throw new AiError("configuration") }
  const knowledge = new FixtureKnowledge()
  const records: Array<{ caseId: string; family: string; turn: number; query: string;
    predicted: string[]; required: string[]; recallAt3: number; reciprocalRank: number }> = []
  for (const item of cases) {
    for (const [index, turn] of item.turns.entries()) {
      const expected = turn.expected ?? item.expected
      if (!expected.mustUseKnowledgeTool || !expected.requiredPassageIds.length) { continue }
      const predicted = (await knowledge.retrieve(turn.message, 3)).map((passage) => passage.passageId)
      const required = expected.requiredPassageIds
      const rank = predicted.findIndex((id) => required.includes(id))
      records.push({ caseId: item.id, family: item.family, turn: index + 1, query: turn.message,
        predicted, required, recallAt3: required.filter((id) => predicted.includes(id)).length / required.length,
        reciprocalRank: rank < 0 ? 0 : 1 / (rank + 1) })
    }
  }
  if (!records.length) { throw new AiError("configuration") }
  const hash = (file: string) => createHash("sha256").update(fs.readFileSync(file)).digest("hex")
  const sourceFiles = ["retrieval/bm25.ts", "retrieval/normalize.ts", "adapters/fixture-knowledge.ts"]
  const runId = `p03-retrieval-${new Date().toISOString().replace(/[^0-9]/g, "")}`
  const dir = path.join(repo, "ai-evals/runs", runId)
  fs.mkdirSync(dir, { recursive: true })
  const report = {
    runId, kind: "retrieval-only-dev", modelCalls: 0, heldOutExecuted: false, configuration: RETRIEVAL_CONFIG,
    hashes: { dev: hash(devFile), policies: hash(path.join(process.cwd(), "src/lib/ai/fixtures/policies.json")),
      sources: Object.fromEntries(sourceFiles.map((file) => [file, hash(path.join(process.cwd(), "src/lib/ai", file))])) },
    turns: records.length, families: [...new Set(records.map((record) => record.family))],
    recallAt3: records.reduce((sum, record) => sum + record.recallAt3, 0) / records.length,
    meanReciprocalRankAt3: records.reduce((sum, record) => sum + record.reciprocalRank, 0) / records.length,
    limitations: "Synthetic dev paraphrases, small policy corpus; lexical retrieval only, no semantic/LLM answer quality conclusion.",
    records,
  }
  fs.writeFileSync(path.join(dir, "retrieval.json"), JSON.stringify(report, null, 2) + "\n")
  console.log(JSON.stringify({ runId, turns: report.turns, families: report.families.length,
    recallAt3: report.recallAt3, mrrAt3: report.meanReciprocalRankAt3, modelCalls: 0, outputDir: dir }))
}

main().catch(printSafeRunnerError)
