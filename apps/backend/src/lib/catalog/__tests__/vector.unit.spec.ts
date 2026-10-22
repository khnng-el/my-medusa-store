import { AiError } from "../../ai/errors"
import type { EmbeddingProvider } from "../../ai/embeddings/provider"
import { CatalogRecordSchema } from "../schema"
import { documentText, embedFitting, indexCatalog, pointId, ProductVectorStore, searchProducts } from "../vector"

const record = CatalogRecordSchema.parse({
  sourceId: "B0811M2JG9", title: "Mento sandal", description: "Slip on the sandal and hit the beach with a soft lining.",
  features: ["Rubber sole", "Foam footbed"], priceUsd: 29.81, store: "Guy Harvey", image: "https://m.media-amazon.com/images/I/a.jpg",
  details: {}, category: "shoes", sizeKind: "shoes",
  inventory: { kind: "shoes", synthetic: true, variants: [{ size: "39", stock: 5 }] },
})
const model = { id: "test-double", dimension: 3, maxChars: 1200, kind: "test-double" as const }
const embedding = (limit = 1000): EmbeddingProvider => ({ model, embed: async (texts) => {
  if (texts.some((t) => t.length > limit)) { throw new AiError("invalid_input") }
  return texts.map(() => [1, 0, 0])
} })

function fakeQdrant() {
  const calls: Array<{ method: string; path: string; body?: any }> = []
  const fetcher = (async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname
    calls.push({ method: String(init.method), path, body: init.body ? JSON.parse(String(init.body)) : undefined })
    const json = path.endsWith("/points/count") ? { result: { count: 1 } }
      : path.endsWith("/points/search") ? { result: [{ score: 0.9, payload: { sourceId: "B0811M2JG9", handle: "p-b0811m2jg9", title: "Mento sandal", category: "giày", priceUsd: 29.81 } }] }
      : { result: true }
    return new Response(JSON.stringify(json), { status: init.method === "DELETE" ? 404 : 200 })
  }) as unknown as typeof fetch
  return { calls, fetcher }
}

describe("product vector index", () => {
  it("builds the document text from the Vietnamese translation when present and keeps ids stable", () => {
    expect(documentText(record, 1200)).toContain("Danh mục: giày")
    const vi = { title: "Dép Mento", description: "Dép xỏ ngón đi biển với lót mềm.", features: ["Đế cao su"] }
    expect(documentText({ ...record, vi }, 1200)).toContain("Dép Mento")
    expect(documentText(record, 40).length).toBe(40)
    expect(pointId("B0811M2JG9")).toBe(pointId("B0811M2JG9"))
    expect(pointId("B0811M2JG9")).not.toBe(pointId("B0811M2JG8"))
    expect(pointId("B0811M2JG9")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
  })

  it("only talks to a loopback Qdrant and a catalog collection name", () => {
    for (const [url, collection] of [["http://example.com:6333", "catalog_products_v1"], ["https://127.0.0.1:6333", "catalog_products_v1"],
      ["http://127.0.0.1:6333", "ai_knowledge_demo_x"], ["http://127.0.0.1", "catalog_products_v1"], ["http://u:p@127.0.0.1:6333", "catalog_products_v1"]]) {
      expect(() => new ProductVectorStore(url, collection, 3)).toThrow("configuration")
    }
    expect(() => new ProductVectorStore("http://localhost:56333", "catalog_products_v1", 3)).not.toThrow()
  })

  it("recreates the collection, upserts points and searches with category and price filters", async () => {
    const { calls, fetcher } = fakeQdrant()
    const store = new ProductVectorStore("http://127.0.0.1:56333", "catalog_products_v1", 3, fetcher)
    expect(await indexCatalog(store, embedding(), [record])).toBe(1)
    expect(calls.map((c) => `${c.method} ${c.path.replace("/collections/catalog_products_v1", "")}`)).toEqual([
      "DELETE ", "PUT ", "PUT /index", "PUT /index", "PUT /index", "PUT /points", "POST /points/count"])
    const upsert = calls.find((c) => c.path.endsWith("/points"))!.body.points[0]
    expect(upsert.payload).toMatchObject({ handle: "p-b0811m2jg9", category: "giày", priceUsd: 29.81, translated: false })
    const hits = await searchProducts(store, embedding(), "dép đi biển", 50, { category: "giày", maxPriceUsd: 40 })
    expect(hits[0]).toMatchObject({ handle: "p-b0811m2jg9", score: 0.9 })
    const search = calls[calls.length - 1].body
    expect(search.limit).toBe(20)
    expect(search.filter.must).toEqual([{ key: "category", match: { value: "giày" } }, { key: "priceUsd", range: { lte: 40 } }])
  })

  it("shortens a document the token limit rejects, but surfaces other errors", async () => {
    expect(await embedFitting(embedding(100), "x".repeat(400), "document")).toEqual([1, 0, 0])
    await expect(embedFitting({ model, embed: async () => { throw new AiError("upstream") } }, "abc ".repeat(40), "document")).rejects.toMatchObject({ code: "upstream" })
  })
})
