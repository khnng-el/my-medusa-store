import { createHash } from "node:crypto"
import type { EmbeddingProvider } from "../../ai/embeddings/provider"
import { AiError } from "../../ai/errors"
import type { CatalogRecord } from "../schema"
import { audienceOf, placeProduct } from "../taxonomy"
import { ChunkBm25 } from "./bm25"
import { CHUNKER_VERSION, chunkProduct } from "./chunk"
import type { Chunk } from "./chunk"
import { groupByProduct, rrf } from "./fusion"
import { SpellCorrector } from "./spelling"
import { expansions } from "./synonyms"
import type { Intent } from "./intent"
import type { Filter } from "./store"
import { ChunkStore } from "./store"

export type Mode = "dense" | "sparse" | "hybrid"
/** Store filter plus the shopper intent (audience, dress or skirt), which is checked on the catalog record. */
export type RetrieveFilter = Filter & Intent
/** Query robustness options (all on by default): see the robustness report for what each contributes. */
export type Robustness = { accentAware: boolean; spelling: boolean; synonyms: boolean }
export const ROBUST: Robustness = { accentAware: true, spelling: true, synonyms: true }
export const PLAIN: Robustness = { accentAware: false, spelling: false, synonyms: false }

/** True when a query has letters but no Vietnamese diacritics, e.g. "vi da nu" typed on a phone. */
export function lacksDiacritics(query: string): boolean {
  return /\p{L}/u.test(query) && !/\p{M}/u.test(query.normalize("NFD")) && !/đ/i.test(query)
}
export type Evidence = { chunkId: string; kind: string; text: string }
export type Retrieved = { sourceId: string; handle: string; title: string; category: string; priceUsd: number; score: number; evidence: Evidence[] }

/** Embeds a text, shortening it when the model's token limit (not the character limit) rejects it. */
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

export function chunkCatalog(records: readonly CatalogRecord[]): Chunk[] { return records.flatMap(chunkProduct) }

/** A generation id is a hash of everything that changes the index content: chunker, embedding model, chunk contents. */
export function generationId(chunks: readonly Chunk[], embeddingId: string): string {
  const h = createHash("sha256").update(JSON.stringify([CHUNKER_VERSION, embeddingId, chunks.map((c) => c.contentHash)])).digest("hex")
  return `catalog_chunks_${h.slice(0, 12)}`
}

export function pointIdOf(chunkId: string): string {
  const h = createHash("sha256").update(`point|${chunkId}`).digest("hex")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`
}

export async function buildIndex(store: ChunkStore, embedding: EmbeddingProvider, records: readonly CatalogRecord[]) {
  const chunks = chunkCatalog(records)
  const generation = generationId(chunks, embedding.model.id)
  await store.createGeneration(generation)
  for (let i = 0; i < chunks.length; i += 32) {
    const batch = chunks.slice(i, i + 32)
    const vectors: number[][] = []
    for (const c of batch) { vectors.push(await embedFitting(embedding, c.indexText, "document")) }
    await store.upsert(generation, batch.map((c, j) => ({ id: pointIdOf(c.chunkId), vector: vectors[j], payload: { ...c.payload, chunkId: c.chunkId } })))
  }
  const count = await store.count(generation)
  if (count !== chunks.length) { throw new AiError("invalid_output") }
  const previous = await store.activate(generation)
  if (previous && previous !== generation) { await store.dropGeneration(previous) }
  return { generation, chunks: chunks.length, products: records.length, previous, chunker: CHUNKER_VERSION, embedding: embedding.model.id }
}

/** Hybrid retriever: dense (Qdrant) + sparse (BM25) chunk rankings fused with RRF, grouped to products with evidence chunks. */
export class CatalogRetriever {
  private readonly chunks: Map<string, Chunk>
  private readonly bm25: ChunkBm25
  private readonly records: Map<string, CatalogRecord>
  private readonly speller: SpellCorrector
  private readonly placement: Map<string, { audience: string | null; sub: string | null }>
  private readonly knownSubs: Set<string>
  constructor(records: readonly CatalogRecord[], private readonly store: ChunkStore, private readonly embedding: EmbeddingProvider) {
    const chunks = chunkCatalog(records)
    this.chunks = new Map(chunks.map((c) => [c.chunkId, c]))
    this.bm25 = new ChunkBm25(chunks)
    this.records = new Map(records.map((r) => [r.sourceId, r]))
    this.speller = new SpellCorrector(chunks.map((c) => c.indexText))
    this.placement = new Map(records.map((r) => [r.sourceId, { audience: audienceOf(r), sub: placeProduct(r).sub?.handle ?? null }]))
    this.knownSubs = new Set([...this.placement.values()].flatMap((p) => (p.sub ? [p.sub] : [])))
  }

  async retrieve(query: string, options: { limit?: number; mode?: Mode; filter?: RetrieveFilter; robustness?: Robustness } = {}): Promise<Retrieved[]> {
    const limit = Math.min(Math.max(options.limit ?? 5, 1), 20), mode = options.mode ?? "hybrid", filter = options.filter
    // Unisex and products without a department stay visible to both audiences. Kinds this catalog does not have (another
    // dataset's tree) are ignored rather than emptying the result.
    const subs = filter?.subcategories?.filter((s) => this.knownSubs.has(s)) ?? []
    const fits = (sourceId: string) => {
      const p = this.placement.get(sourceId)
      return (!filter?.audience || !p?.audience || p.audience === filter.audience || p.audience === "unisex") &&
        (!subs.length || (p?.sub != null && subs.includes(p.sub)))
    }
    const narrowed = Boolean(filter?.audience || subs.length)
    // Qdrant does not hold audience or sub category, so the dense ranking fetches more and is filtered here.
    const pool = 40, densePool = narrowed ? 160 : pool
    const allow = (id: string) => {
      const c = this.chunks.get(id)!, p = c.payload
      return (!filter?.category || p.category === filter.category) && (filter?.maxPriceUsd === undefined || p.priceUsd <= filter.maxPriceUsd) &&
        fits(c.sourceId)
    }
    const robust = options.robustness ?? ROBUST
    // Regional words add the catalog wording to both queries; spelling fixes only the lexical query (dense already tolerates
    // typos); a query without diacritics lowers the weight of the dense ranking, which suffers most from missing accents.
    const extra = robust.synonyms ? expansions(query) : []
    const denseQuery = extra.length ? `${query} ${extra.join(" ")}` : query
    const sparseQuery = [robust.spelling ? this.speller.correct(query) : query, ...extra].join(" ")
    const weights = [robust.accentAware && lacksDiacritics(query) ? 0.5 : 1, 1]
    const storeFilter = filter && { category: filter.category, maxPriceUsd: filter.maxPriceUsd }
    const dense = mode === "sparse" ? [] : (await this.store.search(await embedFitting(this.embedding, denseQuery, "query"), densePool, storeFilter))
      .filter((h) => fits(h.sourceId)).slice(0, pool).map((h) => ({ chunkId: h.chunkId, sourceId: h.sourceId }))
    const sparse = mode === "dense" ? [] : this.bm25.search(sparseQuery, pool, allow).map((h) => ({ chunkId: h.chunkId, sourceId: this.chunks.get(h.chunkId)!.sourceId }))
    return groupByProduct(rrf([dense, sparse], 60, weights), limit).map((r) => {
      const record = this.records.get(r.sourceId)!
      const text = record.vi ?? record
      return { sourceId: r.sourceId, handle: `p-${r.sourceId.toLowerCase()}`, title: text.title, category: this.chunks.get(r.chunkIds[0])!.payload.category,
        priceUsd: record.priceUsd, score: r.score,
        evidence: r.chunkIds.map((id) => ({ chunkId: id, kind: this.chunks.get(id)!.kind, text: this.chunks.get(id)!.text })) }
    })
  }
}
