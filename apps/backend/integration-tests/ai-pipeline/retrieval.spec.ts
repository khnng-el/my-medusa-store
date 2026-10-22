import { QdrantStore } from "../../src/lib/ai/knowledge/qdrant-store"
import { KnowledgeIndex } from "../../src/lib/ai/knowledge/ingest"
import { buildSnapshot } from "../../src/lib/ai/knowledge/manifest"
import { QdrantKnowledge } from "../../src/lib/ai/adapters/qdrant-knowledge"
import { AiError } from "../../src/lib/ai/errors"
import { withWriterLock } from "../../src/lib/ai/knowledge/writer-lock"
import { embeddingDouble } from "./embedding-double"
const fallbackClass = () => require("../../src/lib/ai/adapters/fallback-knowledge").FallbackKnowledge
const { assertKnowledgeEnvironment } = require("../ai-knowledge-safety.cjs")
const target = assertKnowledgeEnvironment(process.env)
const embedding = embeddingDouble
let index = 0
const docs = [{ sourceId: "policy", documentId: "returns", version: "v1", demo: true, text: "đổi trả trong 14 ngày" }]
function context() {
  const scope = { salesChannelId: `sc_retrieval_${index++}`, locale: "vi" as const }
  const store = new QdrantStore(target)
  const queryFault = new QdrantStore(target, async (url, init) => {
    if (String(url).endsWith("/points/query")) { return new Response("unavailable", { status: 503 }) }
    return fetch(url, init)
  })
  return { scope, store, queryFault }
}
function knowledge(store: QdrantStore, scope: any, documents = docs) {
  return new (fallbackClass())(store, embedding, scope, documents, -1)
}

describe("real Qdrant retrieval fallback integrity (test-double vectors)", () => {
  it("returns ranked validated vector scores with exact source provenance", async () => {
    const { scope, store } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    const result = await (new QdrantKnowledge(store, embedding, scope, -1) as any).retrieveRanked(docs[0].text, 3)
    expect(result[0].score).toBeCloseTo(1, 5)
    expect(result[0].passage).toMatchObject({ sourceId: "policy", version: "v1", demo: true, text: docs[0].text })
  })
  it("uses BM25 only after fresh equivalent manifests around query transport failure", async () => {
    const { scope, store, queryFault } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    const result = await knowledge(queryFault, scope).retrieveWithStatus("đổi trả", 3)
    expect(result).toMatchObject({ mode: "bm25-fallback", cause: "upstream", passages: [{ text: docs[0].text, version: "v1", sourceId: "policy" }] })
    expect(result.generation).toBe((await store.active(scope))?.generation)
  })
  it("reports vector success without activating fallback for empty results", async () => {
    const { scope, store } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    expect(await knowledge(store, scope).retrieveWithStatus(docs[0].text, 3)).toMatchObject({ mode: "vector" })
    const strict = new (fallbackClass())(store, embedding, scope, docs, 1)
    const result = await strict.retrieveWithStatus("giao hàng", 3)
    expect(result).toMatchObject({ mode: "vector", passages: [] })
  })
  it("does not use old local documents after update/delete; refreshed fallback preserves v2 citation", async () => {
    const { scope, store, queryFault } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    const updated = [{ ...docs[0], version: "v2", text: "đổi trả trong 30 ngày" }]
    await new KnowledgeIndex(store, embedding, scope).ingest(updated, true)
    await expect(knowledge(queryFault, scope).retrieve("đổi trả", 3)).rejects.toThrow("upstream")
    expect(await knowledge(queryFault, scope, updated).retrieve("đổi trả", 3)).toMatchObject([{ version: "v2", text: updated[0].text }])
    await new KnowledgeIndex(store, embedding, scope).ingest([], true)
    expect(await knowledge(queryFault, scope, updated).retrieve("đổi trả", 3)).toEqual([])
  })
  it("returns no source for an absent scope and rejects different non-empty corpus", async () => {
    const { scope, store, queryFault } = context()
    expect(await knowledge(queryFault, scope).retrieve("đổi trả", 3)).toEqual([])
    await new KnowledgeIndex(store, embedding, scope).ingest([{ ...docs[0], sourceId: "foreign" }], true)
    await expect(knowledge(queryFault, scope).retrieve("đổi trả", 3)).rejects.toThrow("upstream")
  })
  it("does not mask corrupt query payload with fallback", async () => {
    const { scope, store } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    const corrupt = new QdrantStore(target, async (url, init) => {
      if (String(url).endsWith("/points/query")) {
        const result = await (await fetch(url, init)).json() as any
        result.result.points[0].payload.passage.version = "wrong"
        return Response.json(result)
      }
      return fetch(url, init)
    })
    await expect(knowledge(corrupt, scope).retrieve(docs[0].text, 3)).rejects.toThrow("invalid_output")
  })
  it("fails closed on total outage despite a previous successful fallback", async () => {
    const { scope, store, queryFault } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    const unavailable = new QdrantStore(target, async () => { throw new AiError("upstream") })
    expect((await knowledge(queryFault, scope).retrieve("đổi trả", 3)).length).toBe(1)
    await expect(knowledge(unavailable, scope).retrieve("đổi trả", 3)).rejects.toThrow("upstream")
  })
  it("requires a fresh reread even when the first manifest was equivalent", async () => {
    const { scope, store } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    let reads = 0
    const interrupted = new QdrantStore(target, async (url, init) => {
      if (String(url).endsWith("/points/query")) { return new Response("fault", { status: 503 }) }
      if (String(url).endsWith("/points") && ++reads >= 3) { throw new AiError("timeout") }
      return fetch(url, init)
    })
    await expect(knowledge(interrupted, scope).retrieve("đổi trả", 3)).rejects.toThrow("timeout")
  })
  it("fails closed during a concurrent ingest lock then releases the reader lock", async () => {
    const { scope, store, queryFault } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    await withWriterLock(store.writerKey(scope), async () => {
      await expect(knowledge(queryFault, scope).retrieve("đổi trả", 3)).rejects.toThrow("configuration")
    })
    expect((await knowledge(queryFault, scope).retrieve("đổi trả", 3)).length).toBe(1)
  })
  it("rejects invalid input/config before fallback and isolates caller mutation", async () => {
    const { scope, store, queryFault } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    const mutable = structuredClone(docs), provider = knowledge(queryFault, scope, mutable)
    mutable[0].text = "changed"
    await expect(provider.retrieve(" ", 3)).rejects.toThrow("invalid_input")
    await expect(provider.retrieve("đổi trả", 9)).rejects.toThrow("invalid_input")
    expect((await provider.retrieve("đổi trả", 3))[0].text).toBe(docs[0].text)
    expect(() => new (fallbackClass())(store, embedding, scope, docs, NaN)).toThrow("configuration")
  })
  it("keeps vector and lexical scope pinned despite mutation of caller context", async () => {
    const { scope, store } = context()
    await new KnowledgeIndex(store, embedding, scope).ingest(docs, true)
    const provider = knowledge(store, scope)
    scope.salesChannelId = "sc_mutated_foreign"
    expect((await provider.retrieve(docs[0].text, 3))[0]?.text).toBe(docs[0].text)
  })

})
