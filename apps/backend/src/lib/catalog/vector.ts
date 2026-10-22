import { createHash } from "node:crypto"
import { AiError } from "../ai/errors"
import type { EmbeddingProvider } from "../ai/embeddings/provider"
import { CATEGORY_LABELS } from "./schema"
import type { CatalogRecord } from "./schema"

export const PRODUCT_COLLECTION = /^catalog_products_[a-z0-9_]{1,40}$/

export type ProductHit = { sourceId: string; handle: string; title: string; category: string; priceUsd: number; score: number }

/** The text that is embedded for a product: title, description, features and category (Vietnamese when translated). */
export function documentText(record: CatalogRecord, maxChars: number): string {
  const text = record.vi ?? { title: record.title, description: record.description, features: record.features }
  return `${text.title}. ${text.description} Đặc điểm: ${text.features.join("; ")}. Danh mục: ${CATEGORY_LABELS[record.category]}.`.slice(0, maxChars)
}

/** Stable Qdrant point id (UUID-shaped) from the source id, so re-indexing overwrites instead of duplicating. */
export function pointId(sourceId: string): string {
  const h = createHash("sha256").update(`catalog-product|${sourceId}`).digest("hex")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`
}

export class ProductVectorStore {
  private readonly base: string
  constructor(url: string, private readonly collection: string, private readonly dimension: number, private readonly fetcher: typeof fetch = fetch) {
    let parsed: URL
    try { parsed = new URL(url) } catch { throw new AiError("configuration") }
    if (parsed.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(parsed.hostname) || !parsed.port ||
      !PRODUCT_COLLECTION.test(collection) || parsed.username || parsed.password) { throw new AiError("configuration") }
    this.base = `http://127.0.0.1:${parsed.port}`
  }

  private async call(path: string, method: string, body?: unknown, allowMissing = false): Promise<any> {
    const response = await this.fetcher(`${this.base}/collections/${this.collection}${path}`, {
      method, signal: AbortSignal.timeout(30000),
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    })
    if (response.status === 404 && allowMissing) { await response.body?.cancel(); return null }
    if (!response.ok) { await response.body?.cancel(); throw new AiError("upstream") }
    return response.json()
  }

  /** Recreates the collection (the catalog index is rebuilt from the file, never edited in place). */
  async recreate(): Promise<void> {
    await this.call("", "DELETE", undefined, true)
    await this.call("", "PUT", { vectors: { size: this.dimension, distance: "Cosine" } })
    for (const field of ["category", "translated"]) {
      await this.call("/index", "PUT", { field_name: field, field_schema: field === "translated" ? "bool" : "keyword" })
    }
    await this.call("/index", "PUT", { field_name: "priceUsd", field_schema: "float" })
  }

  async upsert(points: Array<{ id: string; vector: number[]; payload: Record<string, unknown> }>): Promise<void> {
    for (let i = 0; i < points.length; i += 64) {
      await this.call("/points?wait=true", "PUT", { points: points.slice(i, i + 64) })
    }
  }

  async count(): Promise<number> {
    return (await this.call("/points/count", "POST", { exact: true })).result.count
  }

  async search(vector: number[], limit: number, filter?: { category?: string; maxPriceUsd?: number }): Promise<ProductHit[]> {
    const must: unknown[] = []
    if (filter?.category) { must.push({ key: "category", match: { value: filter.category } }) }
    if (filter?.maxPriceUsd !== undefined) { must.push({ key: "priceUsd", range: { lte: filter.maxPriceUsd } }) }
    const result = await this.call("/points/search", "POST", {
      vector, limit, with_payload: true, ...(must.length ? { filter: { must } } : {}),
    })
    return result.result.map((hit: { score: number; payload: Omit<ProductHit, "score"> }) => ({ ...hit.payload, score: hit.score }))
  }
}

/** Embeds one document, shortening it when the model's token limit (not the character limit) rejects it. */
export async function embedFitting(embedding: EmbeddingProvider, text: string, kind: "document" | "query"): Promise<number[]> {
  let current = text
  for (let attempt = 0; attempt < 5; attempt++) {
    try { return (await embedding.embed([current], kind))[0] }
    catch (error) {
      if (!(error instanceof AiError) || error.code !== "invalid_input" || current.length < 80) { throw error }
      current = current.slice(0, Math.floor(current.length * 0.7))
    }
  }
  throw new AiError("invalid_input")
}

export async function indexCatalog(store: ProductVectorStore, embedding: EmbeddingProvider, records: readonly CatalogRecord[]): Promise<number> {
  await store.recreate()
  for (let i = 0; i < records.length; i += 16) {
    const batch = records.slice(i, i + 16)
    const vectors: number[][] = []
    for (const r of batch) { vectors.push(await embedFitting(embedding, documentText(r, embedding.model.maxChars), "document")) }
    await store.upsert(batch.map((r, j) => ({
      id: pointId(r.sourceId), vector: vectors[j],
      payload: { sourceId: r.sourceId, handle: `p-${r.sourceId.toLowerCase()}`, title: (r.vi ?? r).title, category: CATEGORY_LABELS[r.category],
        priceUsd: r.priceUsd, translated: Boolean(r.vi) },
    })))
  }
  return store.count()
}

export async function searchProducts(store: ProductVectorStore, embedding: EmbeddingProvider, query: string, limit = 5,
  filter?: { category?: string; maxPriceUsd?: number }): Promise<ProductHit[]> {
  const vector = await embedFitting(embedding, query, "query")
  return store.search(vector, Math.min(Math.max(limit, 1), 20), filter)
}
