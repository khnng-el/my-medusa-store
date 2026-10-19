import { KnowledgeIndex } from "../../src/lib/ai/knowledge/ingest"
import { QdrantStore } from "../../src/lib/ai/knowledge/qdrant-store"
import { buildSnapshot } from "../../src/lib/ai/knowledge/manifest"
import { QdrantKnowledge } from "../../src/lib/ai/adapters/qdrant-knowledge"
import { AiError } from "../../src/lib/ai/errors"
import { embeddingDouble } from "./embedding-double"
import fixtures from "../../src/lib/ai/fixtures/policies.json"
import { FixturePoliciesSchema } from "../../src/lib/ai/contracts"

const { assertKnowledgeEnvironment } = require("../ai-knowledge-safety.cjs")
const target = assertKnowledgeEnvironment(process.env)
jest.setTimeout(30000)
const baseDoc = { sourceId: "fixture-policy", documentId: "returns", version: "v1", text: "Chính sách demo đổi trả trong 14 ngày.", demo: true }
const scopeFor = (name: string) => ({ salesChannelId: `sc_${name}`, locale: "vi" as const })
const setup = (name: string) => {
  const scope = scopeFor(name), store = new QdrantStore(target)
  return { scope, store, index: new KnowledgeIndex(store, embeddingDouble, scope), knowledge: new QdrantKnowledge(store, embeddingDouble, scope) }
}
describe("real Qdrant ingestion with nonsemantic embedding double", () => {
  it("indexes all ten existing marked policy fixtures and returns their source version", async () => {
    const test = setup("policy_corpus")
    const passages = FixturePoliciesSchema.parse(fixtures).passages
    const docs = passages.map((p) => ({ sourceId: p.sourceId, documentId: p.passageId, version: p.version, text: p.text, demo: p.demo }))
    const { manifest } = await test.index.ingest(docs, true)
    expect(manifest).toMatchObject({ passageCount: 10, embedding: { kind: "test-double" } })
    expect(await test.store.count(test.scope, manifest.generation)).toBe(10)
    expect((await test.knowledge.retrieve(passages[0].text, 1))[0]).toMatchObject({ text: passages[0].text, version: "p01-policies-v1", demo: true })
    expect(await test.knowledge.retrieve("zz_unrelated_contract_probe_91723", 1)).toEqual([])
    console.log("AI_KNOWLEDGE_ACCEPTANCE " + JSON.stringify({ caseId: "policy_corpus", level: "real-qdrant-test-double-embedding", documents: docs.length, passageCount: manifest.passageCount }))
  })
  it("ingests, verifies count and reads active manifest/passages from a new adapter", async () => {
    const test = setup("ingest")
    const { manifest } = await test.index.ingest([baseDoc], true)
    expect(manifest.passageCount).toBe(1)
    expect(await test.store.count(test.scope, manifest.generation)).toBe(1)
    expect((await new QdrantStore(target).active(test.scope))?.generation).toBe(manifest.generation)
    expect(await new QdrantKnowledge(new QdrantStore(target), embeddingDouble, test.scope).retrieve(baseDoc.text, 2))
      .toEqual([expect.objectContaining({ text: baseDoc.text, sourceId: "fixture-policy", version: "v1", demo: true })])
    console.log("AI_KNOWLEDGE_ACCEPTANCE " + JSON.stringify({ caseId: "ingest_read", level: "real-qdrant-test-double-embedding", manifest }))
  })
  it("applies the same snapshot idempotently", async () => {
    const test = setup("idempotent")
    const first = await test.index.ingest([baseDoc], true)
    const next = await test.index.ingest([baseDoc], true)
    expect(next.manifest.generation).toBe(first.manifest.generation)
    expect(await test.store.count(test.scope, first.manifest.generation)).toBe(1)
  })
  it("replaces versions and hides old generation documents after activation", async () => {
    const test = setup("update")
    await test.index.ingest([baseDoc], true)
    const updated = { ...baseDoc, version: "v2", text: "Chính sách demo đổi trả trong 30 ngày." }
    await test.index.ingest([updated], true)
    expect(await test.knowledge.retrieve(baseDoc.text, 2)).toEqual([])
    expect((await test.knowledge.retrieve(updated.text, 2))[0]).toMatchObject({ version: "v2", text: updated.text })
  })
  it("isolates channel scopes even when content and source IDs coincide", async () => {
    const left = setup("left"), right = setup("right")
    await left.index.ingest([baseDoc], true)
    expect(await right.knowledge.retrieve(baseDoc.text, 2)).toEqual([])
    await right.index.ingest([{ ...baseDoc, version: "right_v1" }], true)
    expect((await left.knowledge.retrieve(baseDoc.text, 2))[0].version).toBe("v1")
    expect((await right.knowledge.retrieve(baseDoc.text, 2))[0].version).toBe("right_v1")
  })
  it("logically deletes removed documents and supports empty active snapshots", async () => {
    const test = setup("delete"), second = { ...baseDoc, documentId: "shipping", text: "Giao hàng demo trong 5 ngày." }
    await test.index.ingest([baseDoc, second], true)
    await test.index.ingest([second], true)
    expect(await test.knowledge.retrieve(baseDoc.text, 2)).toEqual([])
    expect((await test.knowledge.retrieve(second.text, 2))[0].text).toBe(second.text)
    await test.index.ingest([], true)
    expect(await test.knowledge.retrieve(second.text, 2)).toEqual([])
    expect((await test.store.active(test.scope))?.passageCount).toBe(0)
  })
  it("leaves active snapshot intact when embeddings have the wrong dimension", async () => {
    const test = setup("dimension")
    const old = await test.index.ingest([baseDoc], true)
    const bad = { ...embeddingDouble, embed: async () => [[1, 0]] }
    await expect(new KnowledgeIndex(test.store, bad, test.scope).ingest([{ ...baseDoc, version: "v2" }], true))
      .rejects.toMatchObject({ code: "invalid_output" })
    expect((await test.store.active(test.scope))?.generation).toBe(old.manifest.generation)
    expect((await test.knowledge.retrieve(baseDoc.text, 1))[0].version).toBe("v1")
  })
  it("does not activate after an injected stage transport failure", async () => {
    const test = setup("stage_fault")
    const old = await test.index.ingest([baseDoc], true)
    const original = test.store.upsert.bind(test.store)
    test.store.upsert = async () => { throw new AiError("upstream") }
    await expect(test.index.ingest([{ ...baseDoc, version: "v2" }], true)).rejects.toMatchObject({ code: "upstream" })
    test.store.upsert = original
    expect((await test.store.active(test.scope))?.generation).toBe(old.manifest.generation)
  })
  it("rejects payload text changed without matching active manifest content", async () => {
    const test = setup("corrupt_text")
    await test.index.ingest([baseDoc], true)
    const snapshot = buildSnapshot([baseDoc], test.scope, embeddingDouble.model), chunk = snapshot.chunks[0]
    const vectors = await embeddingDouble.embed([baseDoc.text], "document")
    await test.store.upsert([{ id: chunk.pointId, vector: vectors[0], payload: {
      ...chunk.payload, passage: { ...chunk.passage, text: "Nội dung bị sửa ngoài version." },
    } }])
    await expect(test.knowledge.retrieve(baseDoc.text, 1)).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("rejects source versions changed outside the active manifest", async () => {
    const test = setup("corrupt_version")
    await test.index.ingest([baseDoc], true)
    const snapshot = buildSnapshot([baseDoc], test.scope, embeddingDouble.model), chunk = snapshot.chunks[0]
    const vectors = await embeddingDouble.embed([baseDoc.text], "document")
    await test.store.upsert([{ id: chunk.pointId, vector: vectors[0], payload: {
      ...chunk.payload, passage: { ...chunk.passage, version: "forged_v2" },
    } }])
    await expect(test.knowledge.retrieve(baseDoc.text, 1)).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("rejects mismatched model metadata on retrieval", async () => {
    const test = setup("wrong_model")
    await test.index.ingest([baseDoc], true)
    const changed = { ...embeddingDouble, model: { ...embeddingDouble.model, id: "another_model" } }
    await expect(new QdrantKnowledge(test.store, changed, test.scope).retrieve(baseDoc.text, 1)).rejects.toMatchObject({ code: "configuration" })
  })
  it("rejects collection vector dimension mismatch before staging", async () => {
    const test = setup("bad_collection")
    await test.index.ingest([baseDoc], true)
    await expect(new QdrantStore({ ...target, dimension: 3 }).ensure()).rejects.toMatchObject({ code: "configuration" })
  })
  it("bounds query and limit before network access", async () => {
    const test = setup("invalid_query")
    await expect(test.knowledge.retrieve("", 1)).rejects.toMatchObject({ code: "invalid_input" })
    await expect(test.knowledge.retrieve(baseDoc.text, 9)).rejects.toMatchObject({ code: "invalid_input" })
  })
  it("reconciles a lost response after a real activation commit", async () => {
    const test = setup("lost_ack")
    await test.index.ingest([baseDoc], true)
    const original = test.store.activate.bind(test.store)
    test.store.activate = async (scope, manifest) => {
      await original(scope, manifest)
      throw new AiError("network")
    }
    expect(await test.index.ingest([{ ...baseDoc, version: "v2" }], true))
      .toMatchObject({ activation: "reconciled", cleanupPending: false })
    expect((await test.knowledge.retrieve(baseDoc.text, 1))[0].version).toBe("v2")
  })
  it("physically collects expired retired passages but preserves active, recent and foreign scope", async () => {
    const test = setup("gc"), foreign = setup("gc_foreign")
    const first = await test.index.ingest([baseDoc], true)
    const agedStage = await fetch(`${target.url}/collections/${target.collection}/points/payload?wait=true`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        points: buildSnapshot([baseDoc], test.scope, embeddingDouble.model).chunks.map((c) => c.pointId),
        payload: { stagedAt: new Date(Date.now() - 86400000).toISOString() },
      }),
    })
    expect(agedStage.ok).toBe(true)
    await agedStage.arrayBuffer()
    await foreign.index.ingest([baseDoc], true)
    const v2 = await test.index.ingest([{ ...baseDoc, version: "v2" }], true)
    expect((await test.store.gc(test.scope, true)).deleted).toBe(0)
    // Only test data is backdated; production retirement always uses current time.
    const response = await fetch(`${target.url}/collections/${target.collection}/points/payload?wait=true`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        points: buildSnapshot([baseDoc], test.scope, embeddingDouble.model).chunks.map((c) => c.pointId),
        payload: { retiredAt: new Date(Date.now() - 301000).toISOString() },
      }),
    })
    expect(response.ok).toBe(true)
    await response.arrayBuffer()
    expect(await test.store.gc(test.scope)).toMatchObject({ eligible: 1, deleted: 0 })
    expect(await test.store.count(test.scope, first.manifest.generation)).toBe(1)
    expect(await test.store.gc(test.scope, true)).toMatchObject({ eligible: 1, deleted: 1 })
    expect(await test.store.count(test.scope, first.manifest.generation)).toBe(0)
    expect(await test.store.count(test.scope, v2.manifest.generation)).toBe(1)
    expect((await foreign.knowledge.retrieve(baseDoc.text, 1))[0].version).toBe("v1")
    await test.index.ingest([{ ...baseDoc, version: "v3" }], true)
    expect((await test.store.gc(test.scope, true)).deleted).toBe(0)
    expect(await test.store.count(test.scope, v2.manifest.generation)).toBe(1)
  })
  it("retains unretired staging orphans and the last active snapshot after partial write failure", async () => {
    const test = setup("partial_fault")
    const first = await test.index.ingest([baseDoc], true), write = test.store.upsert.bind(test.store)
    test.store.upsert = async (points) => {
      await write(points)
      throw new AiError("network")
    }
    await expect(test.index.ingest([{ ...baseDoc, version: "v2" }], true)).rejects.toMatchObject({ code: "network" })
    test.store.upsert = write
    expect((await test.store.active(test.scope))?.generation).toBe(first.manifest.generation)
    expect((await test.store.gc(test.scope, true)).deleted).toBe(0)
    expect((await test.knowledge.retrieve(baseDoc.text, 1))[0].version).toBe("v1")
  })
  it("rejects concurrent same-scope writers before a second index can stage", async () => {
    const test = setup("writer")
    let release!: () => void, entered!: () => void
    const start = new Promise<void>((r) => { entered = r }), done = new Promise<void>((r) => { release = r })
    const slow = { ...embeddingDouble, embed: async (texts: string[], kind: "document" | "query") => {
      entered()
      await done
      return embeddingDouble.embed(texts, kind)
    } }
    const first = new KnowledgeIndex(test.store, slow, test.scope).ingest([baseDoc], true)
    await start
    try {
      await expect(test.index.ingest([{ ...baseDoc, version: "v2" }], true)).rejects.toMatchObject({ code: "configuration" })
      await expect(test.store.gc(test.scope, true)).rejects.toMatchObject({ code: "configuration" })
    } finally { release() }
    await first
    expect((await test.store.active(test.scope))?.documents[0].version).toBe("v1")
  })
  it("collects an expired removed document after activating an empty snapshot", async () => {
    const test = setup("empty_gc"), first = await test.index.ingest([baseDoc], true)
    await test.index.ingest([], true)
    const response = await fetch(`${target.url}/collections/${target.collection}/points/payload?wait=true`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        points: buildSnapshot([baseDoc], test.scope, embeddingDouble.model).chunks.map((c) => c.pointId),
        payload: { retiredAt: new Date(Date.now() - 301000).toISOString() },
      }),
    })
    expect(response.ok).toBe(true)
    await response.arrayBuffer()
    expect((await test.store.gc(test.scope, true)).deleted).toBe(1)
    expect(await test.store.count(test.scope, first.manifest.generation)).toBe(0)
    expect((await test.store.active(test.scope))?.passageCount).toBe(0)
    expect(await test.knowledge.retrieve(baseDoc.text, 1)).toEqual([])
  })
  it("rejects a passage reassigned to another existing source with the same text and document ID", async () => {
    const test = setup("source_swap")
    const other = { ...baseDoc, sourceId: "another-policy", version: "other_v1" }
    await test.index.ingest([baseDoc, other], true)
    const chunk = buildSnapshot([baseDoc, other], test.scope, embeddingDouble.model).chunks.find((c) => c.passage.sourceId === baseDoc.sourceId)!
    await test.store.upsert([{ id: chunk.pointId, vector: (await embeddingDouble.embed([baseDoc.text], "document"))[0],
      payload: { ...chunk.payload, passage: { ...chunk.passage, sourceId: other.sourceId, version: other.version } } }])
    await expect(test.knowledge.retrieve(baseDoc.text, 8)).rejects.toMatchObject({ code: "invalid_output" })
  })
})
