import { parseKnowledgeArgs, previewKnowledge, policyDocuments, e5Model } from "../lib/ai/knowledge/cli"
import { QdrantStore } from "../lib/ai/knowledge/qdrant-store"
import { KnowledgeIndex } from "../lib/ai/knowledge/ingest"
import { loadE5Local } from "../lib/ai/embeddings/e5-local"
import { AiError } from "../lib/ai/errors"

async function main() {
  const options = parseKnowledgeArgs(process.argv.slice(2))
  if (options.mode === "preview") {
    console.log(JSON.stringify(previewKnowledge(options.salesChannelId), null, 2))
    return
  }
  const scope = { salesChannelId: options.salesChannelId, locale: "vi" as const }
  const store = new QdrantStore({ url: options.url, collection: options.collection, dimension: e5Model.dimension })
  if (options.mode.startsWith("gc")) {
    await store.verifyOwnedDemo()
    console.log(JSON.stringify(await store.gc(scope, options.mode === "gc-apply"), null, 2))
    return
  }
  const embedding = await loadE5Local()
  try {
    await store.ensureOwnedDemo()
    const result = await new KnowledgeIndex(store, embedding, scope).ingest(policyDocuments(), true)
    if (result.mode !== "apply") { throw new AiError("invalid_output") }
    console.log(JSON.stringify({ mode: result.mode, generation: result.manifest.generation, passages: result.manifest.passageCount,
      embedding: result.manifest.embedding, activation: result.activation, cleanupPending: result.cleanupPending,
      evidenceLevel: "real-local-embedding-qdrant", llmCalls: 0 }, null, 2))
  } finally { await embedding.dispose() }
}
main().catch((error) => {
  console.error(`Knowledge index failed: ${error instanceof AiError ? error.code : "configuration"}`)
  process.exitCode = 1
})
