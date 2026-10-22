import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { performance } from "node:perf_hooks"
import { QdrantStore } from "../../src/lib/ai/knowledge/qdrant-store"
import { QdrantKnowledge } from "../../src/lib/ai/adapters/qdrant-knowledge"
import { loadE5Local } from "../../src/lib/ai/embeddings/e5-local"
import { policyDocuments } from "../../src/lib/ai/knowledge/cli"

const { assertKnowledgeEnvironment } = require("../ai-knowledge-safety.cjs")
const target = assertKnowledgeEnvironment(process.env)
const collection = target.collection.replace("ai_knowledge_test_", "ai_knowledge_demo_test_")
const scope = { salesChannelId: "sc_semantic_pilot", locale: "vi" as const }
const store = new QdrantStore({ ...target, collection })

function command(args: string[]) {
  const result = spawnSync(process.execPath, [require.resolve("ts-node/dist/bin.js"), "--project", "tsconfig.json", "--transpile-only",
    "src/scripts/ai-index-knowledge.ts", "--url", target.url, "--collection", collection, "--channel", scope.salesChannelId, ...args], {
    env: { ...process.env, DEEPSEEK_API_KEY: "", DATABASE_URL: "" }, encoding: "utf8", timeout: 180000,
  })
  assert.equal(result.status, 0, `CLI failed: ${result.stderr}`)
  return JSON.parse(result.stdout)
}

async function main() {
  const phase = process.argv[2], started = performance.now()
  assert.ok(["ingest", "unavailable", "verify"].includes(phase))
  if (phase === "unavailable") {
    await assert.rejects(store.active(scope), (error: any) => ["upstream", "timeout"].includes(error.code))
    console.log("AI_KNOWLEDGE_SEMANTIC " + JSON.stringify({ phase, serviceFaultDetected: true, writes: 0 }))
    return
  }
  if (phase === "ingest") {
    assert.equal(command([]).writes, 0)
    const first = command(["--apply"]), repeated = command(["--apply"])
    assert.equal(first.generation, repeated.generation)
    assert.equal(first.passages, 10)
    assert.equal(first.embedding.kind, "semantic")
    assert.equal(command(["--gc"]).deleted, 0)
    assert.equal(command(["--gc", "--apply"]).deleted, 0)
  }
  await store.verifyOwnedDemo()
  const manifest = await store.active(scope)
  assert.ok(manifest)
  assert.equal(manifest.passageCount, 10)
  assert.equal(manifest.embedding.kind, "semantic")
  if (phase === "verify") { assert.equal(manifest.generation, process.env.AI_KNOWLEDGE_EXPECTED_GENERATION) }
  assert.equal(await store.count(scope, manifest.generation), 10)
  const embedding = await loadE5Local()
  try {
    // Explicit top-k probe; threshold tuning and no-answer acceptance belong to PL-04.
    const knowledge = new QdrantKnowledge(store, embedding, scope, -1)
    const passages = await knowledge.retrieve("Nếu muốn trả lại hàng thì tôi có bao nhiêu ngày và hàng phải còn nguyên nhãn không?", 1)
    assert.equal(passages.length, 1)
    assert.equal(passages[0].sourceId, "fixture-policy")
    assert.equal(passages[0].version, "p01-policies-v1")
    assert.equal(passages[0].text, policyDocuments()[0].text)
    assert.deepEqual(await new QdrantKnowledge(store, embedding, { ...scope, salesChannelId: "sc_semantic_foreign" }, -1)
      .retrieve("đổi trả", 1), [])
    console.log("AI_KNOWLEDGE_SEMANTIC " + JSON.stringify({ phase, evidenceLevel: "real-local-semantic-qdrant-pilot",
      generation: manifest.generation, passages: manifest.passageCount, embedding: manifest.embedding,
      paraphraseSource: { passageId: passages[0].passageId, sourceId: passages[0].sourceId, version: passages[0].version, demo: passages[0].demo },
      scopeIsolation: true, cliIdempotence: phase === "ingest", persistentRead: phase === "verify", probeThreshold: -1,
      elapsedMs: performance.now() - started, benchmark: false, llmCalls: 0 }))
  } finally { await embedding.dispose() }
}
main().catch((error) => {
  console.error(`Semantic knowledge probe failed: ${error.code ?? error.message}`)
  process.exitCode = 1
})
