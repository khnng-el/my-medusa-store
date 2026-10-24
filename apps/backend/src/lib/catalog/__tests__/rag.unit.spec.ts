import { AiError } from "../../ai/errors"
import type { EmbeddingProvider } from "../../ai/embeddings/provider"
import { ChunkBm25, tokens } from "../rag/bm25"
import { chunkProduct, packUnits, splitSentences } from "../rag/chunk"
import { hitAtK, ndcgAtK, reciprocalRank, relevantSet, summarize } from "../rag/eval"
import { groupByProduct, rrf } from "../rag/fusion"
import { buildIndex, CatalogRetriever, chunkCatalog, generationId, embedFitting } from "../rag/pipeline"
import { ChunkStore } from "../rag/store"
import { CatalogRecordSchema } from "../schema"

const make = (sourceId: string, title: string, description: string, category: "bags" | "shoes" = "bags", features = ["Soft leather", "Zip closure"]) =>
  CatalogRecordSchema.parse({ sourceId, title, description, features, priceUsd: 20, store: "Acme", image: "https://m.media-amazon.com/images/I/a.jpg",
    details: { Material: "Leather", Color: "Black" }, category, sizeKind: "onesize",
    inventory: { kind: "onesize", synthetic: true, variants: [{ size: "one-size", stock: 3 }] } })
const long = Array.from({ length: 12 }, (_, i) => `Sentence number ${i} describes the leather wallet in some detail.`).join(" ")
const records = [make("AAAAAA1", "Slim leather wallet", long), make("AAAAAA2", "Canvas tote bag", "A large canvas tote for books and groceries."),
  make("AAAAAA3", "Running shoe", "Light running shoe with a foam sole.", "shoes", ["Mesh upper"])]

describe("chunking", () => {
  it("splits sentences, cuts overlong ones at word boundaries and never exceeds the hard limit", () => {
    expect(splitSentences("One. Two! Three?")).toEqual(["One.", "Two!", "Three?"])
    const parts = splitSentences("word ".repeat(400))
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.every((p) => p.length <= 600)).toBe(true)
  })

  it("packs units to about 450 characters with a one-sentence overlap", () => {
    const units = Array.from({ length: 10 }, (_, i) => `Short sentence ${i} here.`.padEnd(100, "x"))
    const chunks = packUnits(units)
    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks[1].startsWith(units[3]) || chunks[1].includes(units[3])).toBe(true)
    expect(packUnits(units, false).join(" ")).toBe(units.join(" "))
  })

  it("creates summary, description and feature chunks with a context header and stable ids", () => {
    const chunks = chunkProduct(records[0])
    expect(chunks.map((c) => c.kind)).toEqual(expect.arrayContaining(["summary", "description", "features"]))
    expect(chunks.filter((c) => c.kind === "description").length).toBeGreaterThan(1)
    for (const c of chunks.filter((x) => x.kind !== "summary")) { expect(c.indexText.startsWith("Slim leather wallet (túi): ")).toBe(true) }
    expect(chunks.every((c) => c.indexText.length <= 800)).toBe(true)
    expect(new Set(chunks.map((c) => c.chunkId)).size).toBe(chunks.length)
    expect(chunkProduct(records[0]).map((c) => c.chunkId)).toEqual(chunks.map((c) => c.chunkId))
    expect(chunks[0].payload).toMatchObject({ handle: "p-aaaaaa1", category: "túi", translated: false })
  })

  it("uses the Vietnamese translation when present", () => {
    const vi = { title: "Ví da mỏng", description: "Ví da mỏng, nhiều ngăn đựng thẻ.", features: ["Da mềm"] }
    expect(chunkProduct({ ...records[1], vi }).every((c) => c.payload.translated)).toBe(true)
    expect(chunkProduct({ ...records[1], vi })[1].indexText).toContain("Ví da mỏng")
  })
})

describe("BM25 and fusion", () => {
  it("folds diacritics and ranks the matching chunk first, honouring the allow filter", () => {
    expect(tokens("Ví da, ĐỒNG hồ")).toEqual(["vi", "da", "dong", "ho"])
    const index = new ChunkBm25([{ chunkId: "a", indexText: "leather wallet slim" }, { chunkId: "b", indexText: "canvas tote bag" }])
    expect(index.search("leather wallet", 5).map((h) => h.chunkId)).toEqual(["a"])
    expect(index.search("leather wallet", 5, (id) => id !== "a")).toEqual([])
  })

  it("fuses rankings with RRF and groups chunks to products", () => {
    const fused = rrf([[{ chunkId: "c1", sourceId: "P1" }, { chunkId: "c2", sourceId: "P2" }], [{ chunkId: "c2", sourceId: "P2" }, { chunkId: "c3", sourceId: "P1" }]])
    expect(fused[0].chunkId).toBe("c2")
    const products = groupByProduct(fused, 5)
    expect(products.map((p) => p.sourceId)).toEqual(["P2", "P1"])
    expect(groupByProduct(fused, 1)).toHaveLength(1)
    expect(products.find((p) => p.sourceId === "P1")!.chunkIds).toHaveLength(2)
  })
})

describe("retrieval metrics", () => {
  const rel = new Set(["x", "y"])
  it("computes hit@k, MRR and binary nDCG", () => {
    expect(hitAtK(["a", "x"], rel, 1)).toBe(0)
    expect(hitAtK(["a", "x"], rel, 2)).toBe(1)
    expect(reciprocalRank(["a", "b", "x"], rel, 10)).toBeCloseTo(1 / 3)
    expect(ndcgAtK(["x", "y"], rel, 10)).toBeCloseTo(1)
    expect(ndcgAtK(["a", "b"], rel, 10)).toBe(0)
    expect(summarize([{ ranked: ["x"], relevant: rel }, { ranked: ["a"], relevant: rel }])).toMatchObject({ queries: 2, hitAt5: 0.5 })
  })
  it("defines relevance by category and lexical predicates", () => {
    const spec = { id: "w", en: "", vi: "", category: "túi", all: ["wallet"] }
    expect([...relevantSet(records, spec)]).toEqual(["AAAAAA1"])
    expect(relevantSet(records, { ...spec, all: ["shoe"] }).size).toBe(0)
  })
})

describe("index build and hybrid retrieval over a fake Qdrant", () => {
  const embedding: EmbeddingProvider = { model: { id: "test-double", dimension: 3, maxChars: 1200, kind: "test-double" },
    embed: async (texts) => texts.map((t) => (/wallet|ví/i.test(t) ? [1, 0, 0] : /tote/i.test(t) ? [0, 1, 0] : [0, 0, 1])) }

  function fakeQdrant(initialAlias: string | null = null) {
    const calls: string[] = []
    const points = new Map<string, Array<{ id: string; vector: number[]; payload: any }>>()
    let alias = initialAlias
    const fetcher = (async (url: string, init: RequestInit) => {
      const path = new URL(url).pathname, body = init.body ? JSON.parse(String(init.body)) : undefined
      calls.push(`${init.method} ${path}`)
      const coll = path.split("/")[2]
      if (init.method === "DELETE") { points.delete(coll); return new Response("{}", { status: 404 }) }
      if (path === "/aliases") { return new Response(JSON.stringify({ result: { aliases: alias ? [{ alias_name: "catalog_chunks_active", collection_name: alias }] : [] } })) }
      if (path === "/collections/aliases") { alias = body.actions.find((a: any) => a.create_alias).create_alias.collection_name; return new Response(JSON.stringify({ result: true })) }
      if (init.method === "PUT" && path.endsWith("/points")) { points.set(coll, [...(points.get(coll) ?? []), ...body.points]); return new Response(JSON.stringify({ result: true })) }
      if (path.endsWith("/points/count")) { return new Response(JSON.stringify({ result: { count: points.get(coll)?.length ?? 0 } })) }
      if (path.endsWith("/points/search")) {
        const rows = (points.get(alias ?? "") ?? []).map((p) => ({ score: p.vector.reduce((s, v, i) => s + v * body.vector[i], 0), payload: p.payload }))
          .filter((r) => !body.filter || body.filter.must.every((m: any) => m.key === "category" ? r.payload.category === m.match.value : r.payload.priceUsd <= m.range.lte))
        return new Response(JSON.stringify({ result: rows.sort((a, b) => b.score - a.score).slice(0, body.limit) }))
      }
      return new Response(JSON.stringify({ result: true }))
    }) as unknown as typeof fetch
    return { calls, fetcher, points }
  }

  it("builds a generation, verifies the count, switches the alias and drops the previous generation", async () => {
    const { calls, fetcher, points } = fakeQdrant("catalog_chunks_aaaaaaaaaaaa")
    const store = new ChunkStore("http://127.0.0.1:56333", 3, fetcher)
    const result = await buildIndex(store, embedding, records)
    expect(result.chunks).toBe(chunkCatalog(records).length)
    expect(result.generation).toBe(generationId(chunkCatalog(records), "test-double"))
    expect(result.previous).toBe("catalog_chunks_aaaaaaaaaaaa")
    expect(calls).toContain("POST /collections/aliases")
    expect(calls[calls.length - 1]).toBe("DELETE /collections/catalog_chunks_aaaaaaaaaaaa")
    expect(points.get(result.generation)).toHaveLength(result.chunks)
  })

  it("retrieves products with evidence chunks, filters by category and supports each mode", async () => {
    const { fetcher } = fakeQdrant()
    const store = new ChunkStore("http://127.0.0.1:56333", 3, fetcher)
    await buildIndex(store, embedding, records)
    const retriever = new CatalogRetriever(records, store, embedding)
    const hits = await retriever.retrieve("leather wallet", { limit: 2 })
    expect(hits[0].sourceId).toBe("AAAAAA1")
    expect(hits[0].evidence.length).toBeGreaterThan(0)
    expect((await retriever.retrieve("leather wallet", { mode: "sparse" }))[0].sourceId).toBe("AAAAAA1")
    expect((await retriever.retrieve("tote", { mode: "dense" }))[0].sourceId).toBe("AAAAAA2")
    expect((await retriever.retrieve("running", { filter: { category: "giày" } })).every((h) => h.category === "giày")).toBe(true)
    expect(await retriever.retrieve("wallet", { filter: { maxPriceUsd: 5 } })).toEqual([])
  })

  it("keeps only the asked audience (plus unisex) and the asked dress or skirt kind", async () => {
    const wear = (sourceId: string, title: string, article: string, department: string) => CatalogRecordSchema.parse({
      ...make(sourceId, title, `${title} in black cotton.`), category: "clothing", details: { Color: "Black", Department: department },
      taxonomy: { master: "Apparel", sub: article === "Skirts" ? "Bottomwear" : article === "Dresses" ? "Dress" : "Topwear", article } })
    const apparel = [wear("BBBBBB1", "Black party dress", "Dresses", "womens"), wear("BBBBBB2", "Black office skirt", "Skirts", "womens"),
      wear("BBBBBB3", "Black check shirt", "Shirts", "mens"), wear("BBBBBB4", "Black check shirt", "Shirts", "womens"),
      wear("BBBBBB5", "Black check shirt", "Shirts", "unisex")]
    const { fetcher } = fakeQdrant()
    const store = new ChunkStore("http://127.0.0.1:56333", 3, fetcher)
    await buildIndex(store, embedding, apparel)
    const retriever = new CatalogRetriever(apparel, store, embedding)
    const ids = async (q: string, filter: object, mode?: "dense") => (await retriever.retrieve(q, { limit: 10, filter, mode })).map((h) => h.sourceId).sort()
    expect(await ids("black", { subcategories: ["dam"] })).toEqual(["BBBBBB1"])
    expect(await ids("black", { subcategories: ["dam", "chan-vay"] })).toEqual(["BBBBBB1", "BBBBBB2"])
    expect(await ids("check shirt", { audience: "nam" })).toEqual(["BBBBBB3", "BBBBBB5"])
    expect(await ids("check shirt", { audience: "nu" }, "dense")).toEqual(["BBBBBB1", "BBBBBB2", "BBBBBB4", "BBBBBB5"])
    expect(await ids("check shirt", { audience: "nu" })).not.toContain("BBBBBB3")
    expect(await ids("black", { subcategories: ["quan-jeans", "chan-vay"] })).toEqual(["BBBBBB2"])
    const otherStore = new ChunkStore("http://127.0.0.1:56333", 3, fakeQdrant().fetcher)
    await buildIndex(otherStore, embedding, records)
    const other = new CatalogRetriever(records, otherStore, embedding)
    expect((await other.retrieve("wallet", { filter: { subcategories: ["dam"] } })).length).toBeGreaterThan(0)
  })

  it("only talks to a loopback Qdrant and shortens text the token limit rejects", async () => {
    for (const url of ["http://example.com:6333", "https://127.0.0.1:6333", "http://127.0.0.1", "http://u:p@127.0.0.1:6333", "nope"]) {
      expect(() => new ChunkStore(url, 3)).toThrow("configuration")
    }
    const picky: EmbeddingProvider = { model: embedding.model, embed: async (t) => { if (t[0].length > 100) { throw new AiError("invalid_input") } return [[1, 0, 0]] } }
    expect(await embedFitting(picky, "x ".repeat(200), "document")).toEqual([1, 0, 0])
    await expect(embedFitting({ model: embedding.model, embed: async () => { throw new AiError("upstream") } }, "abc ".repeat(40), "document")).rejects.toMatchObject({ code: "upstream" })
  })
})
