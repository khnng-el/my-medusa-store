import { mkdtemp, rm, readdir, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { KnowledgeIndex } from "../knowledge/ingest"
import { QdrantStore } from "../knowledge/qdrant-store"
import { QdrantKnowledge } from "../adapters/qdrant-knowledge"
import { buildSnapshot } from "../knowledge/manifest"
import { AiError } from "../errors"

const scope = { salesChannelId: "sc_lifecycle", locale: "vi" as const }
const model = { id: "lifecycle_test_double", dimension: 3, maxChars: 1200, kind: "test-double" as const }
const doc = { sourceId: "policy", documentId: "returns", version: "v1", text: "Đổi trả demo 14 ngày.", demo: true }

describe("exclusive host writer lock", () => {
  let root: string
  beforeEach(async () => { root = await mkdtemp(join(tmpdir(), "knowledge-lock-unit-")) })
  afterEach(async () => { await rm(root, { recursive: true, force: true }) })
  const lock = () => require("../knowledge/writer-lock").withWriterLock
  it("rejects a second writer before its action and allows different scopes", async () => {
    let release!: () => void, started!: () => void
    const entered = new Promise<void>((r) => { started = r })
    const done = new Promise<void>((r) => { release = r })
    const first = lock()("same-scope", async () => {
      started()
      await done
    }, root)
    await entered
    await expect(lock()("same-scope", async () => { throw new Error("Must not execute") }, root))
      .rejects.toMatchObject({ code: "configuration" })
    expect(await lock()("another-scope", async () => 42, root)).toBe(42)
    release()
    await first
    expect(await lock()("same-scope", async () => 7, root)).toBe(7)
  })
  it("releases its owned lock when the action fails", async () => {
    await expect(lock()("fault", async () => { throw new AiError("upstream") }, root)).rejects.toMatchObject({ code: "upstream" })
    expect(await lock()("fault", async () => "retry", root)).toBe("retry")
  })
  it("leaves a changed owner lock intact instead of deleting another writer's state", async () => {
    await expect(lock()("changed-owner", async () => {
      const entries = await readdir(root)
      await writeFile(join(root, entries[0], "owner.json"), "foreign-owner")
    }, root)).rejects.toMatchObject({ code: "configuration" })
    expect(await readdir(root)).toHaveLength(1)
    await expect(lock()("changed-owner", async () => "must not run", root)).rejects.toMatchObject({ code: "configuration" })
  })
})

describe("index activation reconciliation and staging", () => {
  function setup() {
    let active = buildSnapshot([doc], scope, model).manifest
    const staged: any[] = [], retired: any[] = []
    const store = {
      writerKey: () => "unit-lifecycle-scope",
      ensure: async () => {}, active: async () => active,
      upsert: async (points: any[]) => { staged.push(...points) }, count: async () => 1,
      activate: async (_scope: unknown, next: any) => { active = next },
      retire: async (_scope: unknown, generation: string) => { retired.push(generation) },
    }
    const embedding = { model, embed: async (texts: string[]) => texts.map(() => [1, 0, 0]) }
    return { store, embedding, staged, retired, index: new KnowledgeIndex(store as any, embedding, scope) }
  }
  it("treats a lost activation acknowledgment as applied only after matching readback", async () => {
    const test = setup(), activate = test.store.activate
    test.store.activate = async (s, value) => {
      await activate(s, value)
      throw new AiError("network")
    }
    const result = await test.index.ingest([{ ...doc, version: "v2" }], true)
    expect(result).toMatchObject({ mode: "apply", activation: "reconciled", cleanupPending: false })
    expect(test.retired).toHaveLength(1)
    expect(test.staged[0].payload.stagedAt).toEqual(expect.any(String))
  })
  it("does not retire the active version when activation never commits", async () => {
    const test = setup()
    test.store.activate = async () => { throw new AiError("network") }
    await expect(test.index.ingest([{ ...doc, version: "v2" }], true)).rejects.toMatchObject({ code: "network" })
    expect(test.retired).toEqual([])
  })
  it("reports retirement cleanup pending without undoing a verified activation", async () => {
    const test = setup()
    test.store.retire = async () => { throw new AiError("upstream") }
    expect(await test.index.ingest([{ ...doc, version: "v2" }], true)).toMatchObject({ mode: "apply", cleanupPending: true })
  })
  it("batches passage embeddings within the provider limit before staging", async () => {
    const test = setup()
    test.store.count = async () => 60
    test.embedding.embed = async (texts) => {
      if (texts.length > 32) { throw new Error("Oversized embedding batch") }
      return texts.map(() => [1, 0, 0])
    }
    const docs = Array.from({ length: 30 }, (_, i) => ({ ...doc, documentId: `doc_${i}`, text: "x".repeat(601) }))
    expect((await test.index.ingest(docs, true)).manifest.passageCount).toBe(60)
    expect(test.staged).toHaveLength(60)
  })
})

describe("retirement GC and reader bounds", () => {
  const input = { url: "http://127.0.0.1:16333", collection: "ai_knowledge_demo_unit", dimension: 3 }
  it("shares the same lock identity between localhost and 127.0.0.1", () => {
    const left = new QdrantStore(input), right = new QdrantStore({ ...input, url: "http://localhost:16333" })
    expect((left as any).writerKey(scope)).toBe((right as any).writerKey(scope))
    expect((left as any).writerKey(scope)).not.toBe((left as any).writerKey({ ...scope, salesChannelId: "sc_other" }))
  })
  it("previews scoped retired-point GC and never deletes on dry-run", async () => {
    const manifest = buildSnapshot([doc], scope, model).manifest, requests: any[] = []
    const fetcher = async (url: string, init: any) => {
      requests.push({ url, body: JSON.parse(init.body) })
      const result = url.endsWith("/count") ? { count: 2 } : [{ payload: { kind: "manifest", manifest } }]
      return new Response(JSON.stringify({ status: "ok", result }))
    }
    const result = await (new QdrantStore(input, fetcher as any) as any).gc(scope)
    expect(result).toMatchObject({ mode: "dry-run", eligible: 2, deleted: 0 })
    expect(requests.every((r) => !r.url.includes("/delete"))).toBe(true)
    const filter = requests.find((r) => r.url.endsWith("/count")).body.filter
    expect(filter.must).toContainEqual({ key: "scope.salesChannelId", match: { value: "sc_lifecycle" } })
    expect(filter.must_not).toContainEqual({ key: "generation", match: { value: manifest.generation } })
    expect(filter.must.find((c: any) => c.key === "retiredAt")).toBeDefined()
  })
  it("rejects an unsafe GC grace period before network", async () => {
    const store = new QdrantStore(input, async () => { throw new Error("Must not fetch") })
    await expect((store as any).gc(scope, true, 1000)).rejects.toMatchObject({ code: "invalid_input" })
  })
  it("bounds a stalled embedding read and never queries after deadline", async () => {
    jest.useFakeTimers()
    try {
      const manifest = buildSnapshot([doc], scope, model).manifest
      let resolve!: (v: number[][]) => void
      let queries = 0
      const embedding = { model, embed: async () => new Promise<number[][]>((r) => { resolve = r }) }
      const store = { active: async () => manifest, query: async () => {
        queries++
        return []
      } }
      const request = new QdrantKnowledge(store as any, embedding, scope).retrieve("đổi trả", 1)
      const assertion = expect(request).rejects.toMatchObject({ code: "timeout" })
      await jest.advanceTimersByTimeAsync(60001)
      await assertion
      resolve([[1, 0, 0]])
      await Promise.resolve()
      await Promise.resolve()
      expect(queries).toBe(0)
    } finally { jest.useRealTimers() }
  })
})
