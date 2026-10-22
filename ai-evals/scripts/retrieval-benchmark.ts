import fs from "node:fs"
import path from "node:path"
import { createHash, randomBytes } from "node:crypto"
import assert from "node:assert/strict"
import { performance } from "node:perf_hooks"
import { AiError } from "../../apps/backend/src/lib/ai/errors"
import type { AiErrorCode } from "../../apps/backend/src/lib/ai/errors"
import { EvalCaseSchema } from "../../apps/backend/src/lib/ai/evaluation"
import { policyDocuments, e5Model } from "../../apps/backend/src/lib/ai/knowledge/cli"
import { buildSnapshot } from "../../apps/backend/src/lib/ai/knowledge/manifest"
import { QdrantStore } from "../../apps/backend/src/lib/ai/knowledge/qdrant-store"
import { KnowledgeIndex } from "../../apps/backend/src/lib/ai/knowledge/ingest"
import { loadE5Local } from "../../apps/backend/src/lib/ai/embeddings/e5-local"
import { Bm25Index, RETRIEVAL_CONFIG } from "../../apps/backend/src/lib/ai/retrieval/bm25"
import { summarizeRetrieval, selectThreshold, resolveDevCases, scoreRanking } from "../../apps/backend/src/lib/ai/retrieval/benchmark"
import { QdrantKnowledge } from "../../apps/backend/src/lib/ai/adapters/qdrant-knowledge"
import { FallbackKnowledge } from "../../apps/backend/src/lib/ai/adapters/fallback-knowledge"
import type { PolicyPassage } from "../../apps/backend/src/lib/ai/contracts"

export async function runRetrievalBenchmark() {
  const { assertKnowledgeEnvironment } = require("../../apps/backend/integration-tests/ai-knowledge-safety.cjs")
  const target = assertKnowledgeEnvironment(process.env)
  const repo = path.resolve(process.cwd(), "../..")
  const protocolPath = path.join(repo, "ai-evals/manifests/retrieval/protocol-v1.json")
  const protocol = JSON.parse(fs.readFileSync(protocolPath, "utf8"))
  if (protocol.version !== "pl04-dev-v1" || protocol.split !== "dev" || protocol.k !== 3 ||
    JSON.stringify(protocol.thresholds) !== JSON.stringify([-1, .8, .82, .84, .86, .88, .9, .92, .94, .96, .99]) ||
    protocol.selection.noAnswerAccuracy !== 1 || protocol.selection.minRecallAtK !== .8 || protocol.selection.failures !== 0) {
    throw new AiError("configuration")
  }
  const scope = { salesChannelId: "sc_retrieval_dev", locale: "vi" as const }
  const documents = policyDocuments(), snapshot = buildSnapshot(documents, scope, e5Model)
  const devPath = path.join(repo, "ai-evals/cases/dev.jsonl")
  const extraPath = path.join(repo, "ai-evals/cases/retrieval-dev.json")
  const extra = JSON.parse(fs.readFileSync(extraPath, "utf8"))
  if (extra.version !== "retrieval-dev-v1" || extra.demo !== true) { throw new AiError("configuration") }
  const legacy = fs.readFileSync(devPath, "utf8").trim().split("\n").map((line) => EvalCaseSchema.parse(JSON.parse(line)))
  if (legacy.some((item) => item.split !== "dev")) { throw new AiError("configuration") }
  const legacyTurns = legacy.flatMap((item) => item.turns.flatMap((turn, i) => {
    const expected = turn.expected ?? item.expected
    return expected.mustUseKnowledgeTool && expected.requiredPassageIds.length ? [{ id: `${item.id}_turn_${i + 1}`,
      split: "dev", family: item.family, query: turn.message, requiredDocumentIds: expected.requiredPassageIds }] : []
  }))
  const cases = resolveDevCases([...extra.cases, ...legacyTurns], snapshot)
  const runId = `pl04-retrieval-${new Date().toISOString().replace(/\D/g, "")}-${randomBytes(4).toString("hex")}`
  const output = path.join(repo, "ai-evals/runs", runId)
  fs.mkdirSync(output, { recursive: false })
  const write = (name: string, value: unknown) => fs.writeFileSync(path.join(output, name), JSON.stringify(value, null, 2) + "\n")
  const hashFile = (file: string) => createHash("sha256").update(fs.readFileSync(file)).digest("hex")
  const sourcePaths = ["ai-evals/scripts/retrieval.ts", "ai-evals/scripts/retrieval-benchmark.ts", "pnpm-lock.yaml",
    "apps/backend/package.json", "apps/backend/integration-tests/ai-knowledge-runner.cjs",
    "apps/backend/integration-tests/ai-knowledge-safety.cjs", "apps/backend/integration-tests/ai-pipeline-runner.cjs",
    "apps/backend/integration-tests/ai-pipeline-safety.cjs"]
  for (const dir of ["retrieval", "knowledge", "embeddings", "adapters"]) {
    const base = `apps/backend/src/lib/ai/${dir}`
    for (const file of fs.readdirSync(path.join(repo, base))) {
      if (/\.(ts|json)$/.test(file)) { sourcePaths.push(`${base}/${file}`) }
    }
  }
  sourcePaths.push("apps/backend/src/lib/ai/contracts.ts", "apps/backend/src/lib/ai/errors.ts", "apps/backend/src/lib/ai/evaluation.ts")
  const manifest = { runId, kind: "retrieval-only-dev-real-local-e5-qdrant", demo: true,
    target, scope, protocol, model: e5Model, snapshot: snapshot.manifest,
    bm25: RETRIEVAL_CONFIG, oracleMapping: "document IDs to all snapshot chunk IDs; current demo documents each have one chunk",
    sources: Object.fromEntries(sourcePaths.map((file) => [file, hashFile(path.join(repo, file))])),
    hashes: { dev: hashFile(devPath), retrievalDev: hashFile(extraPath), protocol: hashFile(protocolPath),
      policies: hashFile(path.join(process.cwd(), "src/lib/ai/fixtures/policies.json")) },
    runtime: { node: process.version, platform: process.platform, architecture: process.arch, threads: "E5 local CPU/default ONNX runtime" },
    cases: cases.map(({ id, family, required, requiredDocumentIds }) => ({ id, family, required, requiredDocumentIds })),
    heldOutRead: false, llmCalls: 0, limits: protocol.limits }
  write("manifest.json", manifest)
  write("chunks.json", snapshot.chunks)
  const timings: Record<string, number> = {}
  let embedding: Awaited<ReturnType<typeof loadE5Local>> | undefined
  type Ranked = Array<{ passage: PolicyPassage; score: number }>
  const records: Array<typeof cases[number] & { bm25: Ranked; vector: Ranked; bm25Ms: number; vectorMs: number;
    bm25Error?: "upstream"; vectorError?: AiErrorCode }> = []
  try {
    const started = performance.now()
    embedding = await loadE5Local()
    timings.modelLoadMs = performance.now() - started
    const store = new QdrantStore({ ...target, dimension: embedding.model.dimension })
    const ingestStart = performance.now()
    const applied = await new KnowledgeIndex(store, embedding, scope).ingest(documents, true)
    assert.deepEqual(applied.manifest, snapshot.manifest)
    assert.equal(await store.count(scope, snapshot.manifest.generation), snapshot.chunks.length)
    timings.ingestMs = performance.now() - ingestStart
    const lexical = new Bm25Index(snapshot.chunks.map((chunk) => chunk.passage))
    const vector = new QdrantKnowledge(store, embedding, scope, -1)
    const warmStart = performance.now()
    await vector.retrieveRanked("đổi trả", protocol.k)
    timings.warmupMs = performance.now() - warmStart
    for (const item of cases) {
      let bm25: Ranked = [], vectorRows: Ranked = [], bm25Error: "upstream" | undefined, vectorError: AiErrorCode | undefined
      let t = performance.now()
      try { bm25 = lexical.rank(item.query).slice(0, protocol.k) } catch { bm25Error = "upstream" }
      const bm25Ms = performance.now() - t
      t = performance.now()
      try { vectorRows = await vector.retrieveRanked(item.query, protocol.k) }
      catch (error) { vectorError = error instanceof AiError ? error.code : "upstream" }
      const row = { ...item, bm25, vector: vectorRows, bm25Ms, vectorMs: performance.now() - t, bm25Error, vectorError }
      records.push(row)
      fs.appendFileSync(path.join(output, "records.jsonl"), JSON.stringify(row) + "\n")
    }
    const lexicalSummary = summarizeRetrieval(records.map((r) => ({ required: r.required,
      predicted: r.bm25.map((p) => p.passage.passageId), elapsedMs: r.bm25Ms, errorCode: r.bm25Error })), protocol.k)
    const configurations = protocol.thresholds.map((threshold: number) => {
      const observations = records.map((r) => ({ required: r.required,
        predicted: r.vector.filter((p) => p.score >= threshold).map((p) => p.passage.passageId),
        elapsedMs: r.vectorMs, errorCode: r.vectorError }))
      return { threshold, summary: summarizeRetrieval(observations, protocol.k),
        records: records.map((r, i) => ({ id: r.id, ...observations[i], metric: scoreRanking(r.required, observations[i].predicted, protocol.k) })) }
    })
    const selectedThreshold = selectThreshold(configurations)
    const queryFault = new QdrantStore({ ...target, dimension: embedding.model.dimension }, async (url, init) => {
      if (String(url).endsWith("/points/query")) { return new Response("test query fault", { status: 503 }) }
      return fetch(url, init)
    })
    const fallback = new FallbackKnowledge(queryFault, embedding, scope, documents, selectedThreshold ?? -1)
    const fallbackProof = await fallback.retrieveWithStatus("đổi trả", 3)
    assert.equal(fallbackProof.mode, "bm25-fallback")
    assert.equal(fallbackProof.generation, snapshot.manifest.generation)
    assert.equal(fallbackProof.passages[0]?.version, "p01-policies-v1")
    const noSource = await new FallbackKnowledge(queryFault, embedding, { ...scope, salesChannelId: "sc_retrieval_foreign" }, documents,
      selectedThreshold ?? -1).retrieveWithStatus("đổi trả", 3)
    assert.deepEqual(noSource.passages, [])
    const selectedVerification = selectedThreshold === null ? null :
      await new QdrantKnowledge(store, embedding, scope, selectedThreshold).retrieve("đổi trả trong bao nhiêu ngày?", protocol.k)
    const report = { runId, evidenceLevel: "real-local-semantic-retrieval-dev", k: protocol.k,
      cases: records.length, families: [...new Set(cases.map((item) => item.family))], bm25: lexicalSummary,
      configurations, selectedThreshold, selectionStatus: selectedThreshold === null ? "quality-gate-pending" : "dev-gate-only-passed",
      timings, latency: "vector measured once without threshold; reused for replay, not per-configuration request timings; BM25 rank only without manifest/network/lock",
      fallbackProof, noSource, selectedVerification, llmCalls: 0, heldOutRead: false,
      errors: records.filter((r) => r.bm25Error || r.vectorError).map((r) => ({ id: r.id, bm25: r.bm25Error, vector: r.vectorError })),
      limitations: [protocol.limits, "Dev calibration is not held-out quality. Raw top3 replay; no repeated/stress latency.",
        "Fallback uses exact active snapshot and lexical gate; it cannot guarantee semantic answerability for unsupported near-domain questions.",
        "Total Qdrant outage fails closed. Shared single-host writer lock serializes reads; not multi-host deployment."] }
    write("retrieval.json", report)
    fs.writeFileSync(path.join(output, "review.md"), `# PL-04 dev retrieval\n\n${records.length} cases, ${lexicalSummary.positiveCases} positive/${lexicalSummary.negativeCases} negative. BM25 Recall@3=${lexicalSummary.recallAtK}, MRR@3=${lexicalSummary.mrrAtK}, no-answer=${lexicalSummary.noAnswerAccuracy}. Selected cosine=${selectedThreshold ?? "none"}; ${report.selectionStatus}.\n\nReview records.jsonl, every threshold in retrieval.json, especially false positives/empty positives and multi-source misses. Do not interpret threshold replay time as threshold-specific request latency. No held-out/LLM/catalog data. Next: AG-02 needs an explicit retrieval choice and claim validation, plus live rubric when key exists.\n`)
    console.log(JSON.stringify({ runId, cases: report.cases, bm25: lexicalSummary, selectedThreshold,
      selectionStatus: report.selectionStatus, failures: report.errors.length, outputDir: output }))
    if (report.errors.length) { throw new AiError("upstream") }
  } catch (error) {
    write("failure.json", { runId, attempted: records.length, scheduled: cases.length,
      errorCode: error instanceof AiError ? error.code : "upstream", timings, llmCalls: 0, heldOutRead: false })
    throw error
  } finally { await embedding?.dispose() }
}
