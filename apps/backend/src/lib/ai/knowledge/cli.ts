import { FixturePoliciesSchema, IdSchema } from "../contracts"
import policies from "../fixtures/policies.json"
import artifact from "../embeddings/e5-artifact.json"
import { buildSnapshot } from "./manifest"
import { QdrantStore } from "./qdrant-store"
import { AiError } from "../errors"

export const e5Model = { id: artifact.id, dimension: 384, maxChars: 1200, kind: "semantic" as const }
export const policyDocuments = () => FixturePoliciesSchema.parse(policies).passages.map((p) => ({
  sourceId: p.sourceId, documentId: p.passageId, version: p.version, text: p.text, demo: p.demo,
}))

export function parseKnowledgeArgs(raw: string[]) {
  const args = raw[0] === "--" ? raw.slice(1) : raw
  let apply = false, gc = false
  const values = { url: "http://127.0.0.1:6333", collection: "ai_knowledge_demo_policies", salesChannelId: "sc_demo" }
  const seen = new Set<string>()
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (seen.has(arg)) { throw new AiError("configuration") }
    seen.add(arg)
    if (arg === "--apply") { apply = true }
    else if (arg === "--gc") { gc = true }
    else if (["--url", "--collection", "--channel"].includes(arg)) {
      const value = args[++i]
      if (!value || value.startsWith("--")) { throw new AiError("configuration") }
      values[arg === "--url" ? "url" : arg === "--collection" ? "collection" : "salesChannelId"] = value
    } else { throw new AiError("configuration") }
  }
  if (!/^ai_knowledge_demo_[a-z][a-z0-9_]{0,40}$/.test(values.collection) || !IdSchema.safeParse(values.salesChannelId).success) {
    throw new AiError("configuration")
  }
  new QdrantStore({ url: values.url, collection: values.collection, dimension: e5Model.dimension })
  return { mode: gc ? apply ? "gc-apply" : "gc-preview" : apply ? "apply" : "preview", ...values }
}

export function previewKnowledge(salesChannelId = "sc_demo") {
  const { manifest } = buildSnapshot(policyDocuments(), { salesChannelId, locale: "vi" }, e5Model)
  return { mode: "dry-run", writes: 0, modelCalls: 0, documents: manifest.documents.length,
    passages: manifest.passageCount, generation: manifest.generation, scope: manifest.scope,
    embedding: manifest.embedding, semanticEvidence: false }
}
