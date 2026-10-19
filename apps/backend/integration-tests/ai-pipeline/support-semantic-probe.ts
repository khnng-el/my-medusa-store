import fs from "node:fs"
import path from "node:path"
import assert from "node:assert/strict"
import { createHash, randomBytes } from "node:crypto"
import { performance } from "node:perf_hooks"
import { answerPolicy } from "../../src/lib/ai/agents/support"
import { runMultiAgent } from "../../src/lib/ai/orchestrator"
import { QdrantStore } from "../../src/lib/ai/knowledge/qdrant-store"
import { KnowledgeIndex } from "../../src/lib/ai/knowledge/ingest"
import { policyDocuments } from "../../src/lib/ai/knowledge/cli"
import { loadE5Local } from "../../src/lib/ai/embeddings/e5-local"
import { QdrantKnowledge } from "../../src/lib/ai/adapters/qdrant-knowledge"
import { FallbackKnowledge } from "../../src/lib/ai/adapters/fallback-knowledge"
import { AiError } from "../../src/lib/ai/errors"
import { sourceHashes } from "../../src/lib/ai/evaluation-runner"
import { grounded, json, tools, sequence, policyScript, supportContext } from "./support-test-utils"

const { assertKnowledgeEnvironment } = require("../ai-knowledge-safety.cjs")
async function main() {
  const target = assertKnowledgeEnvironment(process.env)
  const repo = path.resolve(process.cwd(), "../..")
  const runId = `ag02-support-${new Date().toISOString().replace(/\D/g, "")}-${randomBytes(4).toString("hex")}`
  const output = path.join(repo, "ai-evals/runs", runId)
  fs.mkdirSync(output)
  const write = (name: string, data: unknown) => fs.writeFileSync(path.join(output, name), JSON.stringify(data, null, 2) + "\n")
  const scope = { salesChannelId: "sc_support_real", locale: "vi" as const }, threshold = .86
  const documents = policyDocuments(), store = new QdrantStore(target)
  const data = JSON.parse(fs.readFileSync(path.join(repo, "ai-evals/cases/retrieval-dev.json"), "utf8"))
  const hash = (file: string) => createHash("sha256").update(fs.readFileSync(file)).digest("hex")
  write("manifest.json", { runId, providerKind: "scripted-offline", embeddingKind: "real-local-semantic", threshold,
    scope, target, supportPrompt: "support-v2", supportEvidenceVersion: "support-evidence-v1", node: process.version,
    sourceHashes: sourceHashes(path.join(process.cwd(), "src/lib/ai")),
    testSources: Object.fromEntries(["support-semantic-probe.ts", "support-test-utils.ts"].map((file) => [file, hash(path.join(__dirname, file))])),
    dataHash: hash(path.join(repo, "ai-evals/cases/retrieval-dev.json")),
    heldOutRead: false, llmApiCalls: 0, modelQuality: "not-measured", generation: "see-index.json" })
  const records: Array<Record<string, unknown>> = []
  let embedding: Awaited<ReturnType<typeof loadE5Local>> | undefined
  try {
    const loadStart = performance.now()
    embedding = await loadE5Local()
    const modelLoadMs = performance.now() - loadStart
    const applied = await new KnowledgeIndex(store, embedding, scope).ingest(documents, true)
    write("index.json", applied.manifest)
    const provider = new QdrantKnowledge(store, embedding, scope, threshold)
    async function check(id: string, ctx: ReturnType<typeof supportContext>, work: () => Promise<unknown>, verify: (result: any) => void,
      expectedError?: string) {
      let result: unknown, errorCode: string | null = null, contractPassed = false
      try {
        result = await work()
        assert.equal(expectedError, undefined)
        verify(result)
        contractPassed = true
      } catch (error) {
        errorCode = error instanceof AiError ? error.code : "assertion-failed"
        contractPassed = expectedError !== undefined && errorCode === expectedError
      }
      const record = { id, result: result ?? null, errorCode, expectedError: expectedError ?? null, contractPassed,
        trace: ctx.telemetry.events, usage: ctx.budget.summary(),
        evidenceLevel: "scripted-support-real-local-e5-qdrant", llmApiCalls: 0, semanticAnswerQuality: "not-measured" }
      records.push(record)
      fs.appendFileSync(path.join(output, "records.jsonl"), JSON.stringify(record) + "\n")
    }
    for (const i of [0, 2, 4, 6, 8, 10, 12, 14, 16, 18]) {
      const item = data.cases[i]
      const expectedDoc = documents.find((doc) => doc.documentId === item.requiredDocumentIds[0])!
      const expectedRef = applied.manifest.passages.find((ref) => ref.documentId === expectedDoc.documentId)!
      // Oracle selection tests rendering from retrieved evidence, not model relevance or top-1 ranking.
      const ctx = supportContext(scope.salesChannelId, policyScript(item.query,
        (passages) => grounded(passages.filter((passage) => passage.passageId === expectedRef.passageId))))
      ctx.knowledge = provider
      await check(item.id, ctx, () => answerPolicy(item.query, ctx), (result) => {
        assert.equal(result.answer.citations[0]?.passageId, expectedRef.passageId)
        assert.equal(result.answer.citations[0]?.version, expectedDoc.version)
        assert.ok(result.answer.reply.includes(expectedDoc.text))
      })
    }
    const missing = supportContext(scope.salesChannelId, policyScript("hạt nhân lượng tử"))
    missing.knowledge = provider
    await check("unknown-no-source", missing, () => answerPolicy("hạt nhân lượng tử?", missing), (result) => {
      assert.deepEqual(result.answer.citations, [])
      assert.equal(missing.budget.summary().modelCalls, 1)
    })
    const near = supportContext(scope.salesChannelId, sequence([
      json({ branch: "policy", conditionsUpdate: {}, resetConditions: false, quantity: 1, policyQuery: "thời gian giao hàng", clarification: null }),
      tools([{ id: "near", name: "knowledge_retrieve", arguments: { query: "thời gian giao hàng", limit: 3 } }]),
      json(grounded([], "insufficient")),
    ]))
    near.knowledge = provider
    await check("near-domain-coordinator-abstention", near, () => runMultiAgent("Tên hãng vận tải nhận kiện hàng?", near), (result) => {
      assert.deepEqual(result.citations, [])
      assert.equal(near.budget.summary().modelCalls, 3)
      assert.ok(near.telemetry.events.some((event) => event.supportStatus === "insufficient"))
    })
    const partial = supportContext(scope.salesChannelId, policyScript("Điều kiện đổi trả và sau đó bao lâu hoàn tiền?",
      (passages) => grounded(passages, "partial")))
    partial.knowledge = provider
    await check("multi-source-partial", partial, () => answerPolicy("Điều kiện đổi trả và sau đó bao lâu hoàn tiền?", partial), (result) => {
      assert.ok(result.answer.reply.includes("một phần"))
      assert.equal(result.answer.citations.length, 1)
    })
    let faults = 0
    const queryFault = new QdrantStore(target, async (url, init) => {
      if (String(url).endsWith("/points/query")) { faults++; return new Response("injected", { status: 503 }) }
      return fetch(url, init)
    })
    const fallback = supportContext(scope.salesChannelId, policyScript("đổi trả", (passages) => grounded(passages.slice(0, 1))))
    fallback.knowledge = new FallbackKnowledge(queryFault, embedding, scope, documents, threshold)
    await check("semantic-to-bm25-query-fault", fallback, () => answerPolicy("Đổi trả?", fallback), (result) => {
      assert.equal(faults, 1)
      assert.equal(result.answer.citations[0]?.sourceId, "fixture-policy")
      assert.ok(result.answer.reply.includes("14 ngày"))
    })
    const foreignScope = { ...scope, salesChannelId: "sc_support_no_index" }
    const foreign = supportContext(foreignScope.salesChannelId, policyScript("đổi trả"))
    foreign.knowledge = new QdrantKnowledge(store, embedding, foreignScope, threshold)
    await check("foreign-empty-scope", foreign, () => answerPolicy("Đổi trả?", foreign), (result) => assert.deepEqual(result.answer.citations, []))
    const mismatch = supportContext("sc_support_wrong", policyScript("đổi trả"))
    mismatch.knowledge = provider
    await check("scope-mismatch-before-model", mismatch, () => answerPolicy("Đổi trả?", mismatch), () => {}, "configuration")
    const summary = { runId, cases: records.length, contractPassed: records.filter((row) => row.contractPassed).length,
      contractFailures: records.filter((row) => !row.contractPassed).length, embedding: embedding.model, modelLoadMs,
      providerKind: "scripted-offline", llmApiCalls: 0, heldOutRead: false, outputDir: output,
      modelQuality: "not-measured", selectionPolicy: "oracle expected passage within actual retrieved top-3 for topic cases",
      limits: "Scripted decisions/coverage; real local embeddings/Qdrant. Not live Support reasoning, retrieval benchmark or answer-quality acceptance." }
    write("summary.json", summary)
    fs.writeFileSync(path.join(output, "review.md"), `# AG-02-S1 review\n\n${summary.cases} contracts, ${summary.contractPassed} passed/${summary.contractFailures} failed. Scripted Support + real local E5/Qdrant.\n\nInspect records.jsonl for reply/citations, source qualifiers, partial/insufficient cases and trace budgets. Choices are scripted, not quality judgments of an LLM. No held-out or API key.\n\nLive gate: 10–20 dev cases, independently judge relevance, completeness, qualifiers and injection handling using docs/implementation/support-runbook.md.\n`)
    console.log("AI_SUPPORT_SEMANTIC " + JSON.stringify(summary))
    if (summary.contractFailures) { process.exitCode = 1 }
  } catch (error) {
    write("failure.json", { runId, attempted: records.length, errorCode: error instanceof AiError ? error.code : "upstream" })
    throw error
  } finally { await embedding?.dispose() }
}
main().catch((error) => {
  console.error(`Support semantic probe failed: ${error instanceof AiError ? error.code : "configuration"}`)
  process.exitCode = 1
})
