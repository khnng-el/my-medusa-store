import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import type { EmbeddingProvider } from "../../ai/embeddings/provider"
import { catalogRagConfig, resetSharedRetriever, sharedRetriever } from "../runtime"

describe("real-catalog RAG switch for the agent tools", () => {
  afterEach(() => resetSharedRetriever())

  it("is off by default and needs absolute data paths when on", () => {
    expect(catalogRagConfig({})).toBeNull()
    expect(catalogRagConfig({ AI_CATALOG_RAG: "off" })).toBeNull()
    expect(catalogRagConfig({ AI_CATALOG_RAG: "on", AI_CATALOG_FILE: "/data/c.jsonl", AI_CATALOG_TRANSLATIONS: "/data/t.jsonl" }))
      .toEqual({ file: "/data/c.jsonl", translations: "/data/t.jsonl", qdrantUrl: "http://127.0.0.1:56333" })
    for (const env of [{ AI_CATALOG_RAG: "yes", AI_CATALOG_FILE: "/data/c.jsonl" }, { AI_CATALOG_RAG: "on" },
      { AI_CATALOG_RAG: "on", AI_CATALOG_FILE: "data/c.jsonl" }, { AI_CATALOG_RAG: "on", AI_CATALOG_FILE: "/x/.env.local" },
      { AI_CATALOG_RAG: "on", AI_CATALOG_FILE: "/data/c.jsonl", AI_CATALOG_TRANSLATIONS: "t.jsonl" }]) {
      expect(() => catalogRagConfig(env)).toThrow("configuration")
    }
  })

  it("loads the embedding model once per process and retries after a failure", async () => {
    let loads = 0
    const failing = async (): Promise<EmbeddingProvider> => { loads++; throw new Error("model missing") }
    const config = { file: "/nonexistent/c.jsonl", translations: null, qdrantUrl: "http://127.0.0.1:56333" }
    await expect(sharedRetriever(config, failing)).rejects.toMatchObject({ code: "configuration" })
    await expect(sharedRetriever(config, failing)).rejects.toMatchObject({ code: "configuration" })
    expect(loads).toBe(2)
    const model = { id: "test-double", dimension: 3, maxChars: 100, kind: "test-double" as const }
    let ok = 0
    const working = async (): Promise<EmbeddingProvider> => { ok++; return { model, embed: async (t) => t.map(() => [1, 0, 0]) } }
    // The catalog file does not exist, so building fails after the model loaded; a valid build is covered by the CLI runs.
    await expect(sharedRetriever(config, working)).rejects.toMatchObject({ code: "configuration" })
    expect(ok).toBe(1)
  })

  it("builds the retriever once from a valid catalog file and reuses it", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "catalog-rt-"))
    const file = path.join(dir, "c.jsonl")
    fs.writeFileSync(file, JSON.stringify({ sourceId: "AAAAAA1", title: "Slim leather wallet", description: "A slim leather wallet with card slots.",
      features: ["Leather"], priceUsd: 20, store: "Acme", image: "https://m.media-amazon.com/images/I/a.jpg", details: {}, category: "bags",
      sizeKind: "onesize", inventory: { kind: "onesize", synthetic: true, variants: [{ size: "one-size", stock: 1 }] } }) + "\n")
    let loads = 0, embeds = 0
    const model = { id: "test-double", dimension: 3, maxChars: 100, kind: "test-double" as const }
    const load = async (): Promise<EmbeddingProvider> => { loads++; return { model, embed: async (t) => { embeds++; return t.map(() => [1, 0, 0]) } } }
    const config = { file, translations: null, qdrantUrl: "http://127.0.0.1:56333" }
    const [a, b] = await Promise.all([sharedRetriever(config, load), sharedRetriever(config, load)])
    expect(a).toBe(b)
    expect(loads).toBe(1)
    expect(embeds).toBe(1)
    fs.rmSync(dir, { recursive: true, force: true })
  })
})
