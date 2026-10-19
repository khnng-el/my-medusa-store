import { AiError } from "../errors"

const scope = { salesChannelId: "sc_demo", locale: "vi" }
const model = { id: "fixture-sha256-v1", dimension: 3, maxChars: 1200, kind: "test-double" }
const doc = { sourceId: "policy", documentId: "return", version: "v1", text: "Chính sách demo đổi trả trong 14 ngày.", demo: true }
const manifest = () => require("../knowledge/manifest")
const embeddings = () => require("../embeddings/provider")
const storeModule = () => require("../knowledge/qdrant-store")

describe("versioned knowledge snapshot and embeddings", () => {
  it("keeps IDs/hash stable regardless of document input order", () => {
    const other = { ...doc, documentId: "shipping", text: "Giao hàng demo trong 5 ngày." }
    const first = manifest().buildSnapshot([doc, other], scope, model)
    const next = manifest().buildSnapshot([other, doc], scope, model)
    expect(next).toEqual(first)
    expect(new Set(first.chunks.map((c: any) => c.pointId)).size).toBe(2)
    expect(first.chunks[0].pointId).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/)
  })
  it.each([
    { ...doc, version: "v2" }, { ...doc, text: "Đổi trả demo 30 ngày." }, { ...doc, demo: false },
  ])("changes generation for changed source content/version/demo", (changed) => {
    expect(manifest().buildSnapshot([changed], scope, model).manifest.generation)
      .not.toBe(manifest().buildSnapshot([doc], scope, model).manifest.generation)
  })
  it("includes model and trusted scope in the generation identity", () => {
    const initial = manifest().buildSnapshot([doc], scope, model)
    expect(manifest().buildSnapshot([doc], { ...scope, salesChannelId: "sc_other" }, model).manifest.generation).not.toBe(initial.manifest.generation)
    expect(manifest().buildSnapshot([doc], scope, { ...model, id: "new_model" }).manifest.generation).not.toBe(initial.manifest.generation)
  })
  it("chunks Unicode without breaking surrogate pairs and keeps the passage limit", () => {
    const snapshot = manifest().buildSnapshot([{ ...doc, text: "😀".repeat(601) }], scope, model)
    expect(snapshot.chunks.map((c: any) => Array.from(c.passage.text).length)).toEqual([600, 1])
    expect(snapshot.chunks.map((c: any) => c.passage.text).join("")).toBe("😀".repeat(601))
    expect(snapshot.manifest.passageCount).toBe(2)
  })
  it.each([
    [{ ...doc, version: "bad/version" }], [doc, doc], [{ ...doc, text: "" }],
    [{ ...doc, extraScope: "sc_other" }], Array.from({ length: 51 }, (_, i) => ({ ...doc, documentId: `doc_${i}` })),
  ])("rejects malformed, duplicated or excessive source documents", (docs) => {
    expect(() => manifest().buildSnapshot(docs, scope, model)).toThrow(AiError)
  })
  it("represents an empty scoped snapshot explicitly for logical deletion", () => {
    const snapshot = manifest().buildSnapshot([], scope, model)
    expect(snapshot.chunks).toEqual([])
    expect(snapshot.manifest).toMatchObject({ scope, passageCount: 0, documents: [], embedding: model })
  })
  it.each([
    [[1, 0]], [[1, NaN, 0]], [[0, 0, 0]], [[1, Infinity, 0]], [[1, 0, 0], [1, 0, 0]],
  ])("rejects invalid dimension/count/nonfinite/zero vectors", (vectors) => {
    expect(() => embeddings().validateEmbeddings(vectors, 1, model)).toThrow(AiError)
  })
  it("keeps valid vectors without inventing semantic evidence", () => {
    expect(embeddings().validateEmbeddings([[0.25, -0.5, 1]], 1, model)).toEqual([[0.25, -0.5, 1]])
  })
})

describe("knowledge apply activation boundary", () => {
  function setup() {
    let active = manifest().buildSnapshot([doc], scope, model).manifest
    const writes: string[] = []
    const store = {
      writerKey: () => "unit-ingest-scope", retire: async () => {},
      ensure: async () => { writes.push("ensure") }, active: async () => active,
      upsert: async () => { writes.push("stage") }, count: async () => 1,
      activate: async (_scope: unknown, value: any) => {
        writes.push("activate")
        active = value
      },
    }
    const embedding = { model, embed: async () => [[1, 0, 0]] }
    const makeIndex = () => new (require("../knowledge/ingest").KnowledgeIndex)(store, embedding, scope)
    return { store, embedding, makeIndex, writes, active: () => active }
  }
  it("defaults to dry-run with no store or embedding calls", async () => {
    const test = setup()
    test.embedding.embed = async () => { throw new Error("No embedding on dry run") }
    expect(await test.makeIndex().ingest([doc])).toMatchObject({ mode: "dry-run", manifest: { passageCount: 1 } })
    expect(test.writes).toEqual([])
  })
  it("does not activate a failed embedding batch", async () => {
    const test = setup(), previous = test.active().generation
    test.embedding.embed = async () => [[1, 0]]
    await expect(test.makeIndex().ingest([{ ...doc, version: "v2" }], true)).rejects.toMatchObject({ code: "invalid_output" })
    expect(test.writes).not.toContain("activate")
    expect(test.active().generation).toBe(previous)
  })
  it("does not activate a failed staging write", async () => {
    const test = setup(), previous = test.active().generation
    test.store.upsert = async () => { throw new AiError("upstream") }
    await expect(test.makeIndex().ingest([{ ...doc, version: "v2" }], true)).rejects.toMatchObject({ code: "upstream" })
    expect(test.active().generation).toBe(previous)
    expect(test.writes).not.toContain("activate")
  })
  it("rejects same-version edits instead of changing versioned source silently", async () => {
    const test = setup()
    await expect(test.makeIndex().ingest([{ ...doc, text: "Nội dung khác vẫn v1." }], true)).rejects.toMatchObject({ code: "invalid_input" })
    expect(test.writes).not.toContain("stage")
  })
  it("does not activate when staged count is incomplete", async () => {
    const test = setup()
    test.store.count = async () => 0
    await expect(test.makeIndex().ingest([{ ...doc, version: "v2" }], true)).rejects.toMatchObject({ code: "invalid_output" })
    expect(test.writes).not.toContain("activate")
  })
  it("activates only after valid vectors and complete stage", async () => {
    const test = setup()
    const result = await test.makeIndex().ingest([{ ...doc, version: "v2" }], true)
    expect(result.mode).toBe("apply")
    expect(test.writes).toEqual(["ensure", "stage", "activate"])
    expect(test.active().documents[0].version).toBe("v2")
  })
})

describe("Qdrant local target and sanitized transport", () => {
  const valid = { url: "http://127.0.0.1:16333", collection: "ai_knowledge_test_20261007000000_1234abcd", dimension: 3 }
  it.each([
    { url: "https://remote.example" }, { url: "http://user:private@localhost:6333" },
    { url: "http://127.0.0.1:6333/path" }, { url: "http://127.0.0.1:6333?key=private" },
    { collection: "products" }, { collection: "ai_knowledge_test_existing" }, { dimension: 0 },
  ])("rejects an unsafe target before network activity", (patch) => {
    expect(() => new (storeModule().QdrantStore)({ ...valid, ...patch })).toThrow(AiError)
  })
  it("does not expose raw network exceptions", async () => {
    const store = new (storeModule().QdrantStore)(valid, async () => { throw new Error("synthetic-private-network") })
    const error = await store.ensure().catch((e: unknown) => e)
    expect(error).toMatchObject({ code: "upstream", message: "AI request failed: upstream" })
    expect(error.cause).toBeUndefined()
  })
})
