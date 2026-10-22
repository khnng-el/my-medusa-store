import { AiError } from "../../ai/errors"
import type { Chunk } from "./chunk"

export const ACTIVE_ALIAS = "catalog_chunks_active"
const GENERATION = /^catalog_chunks_[a-f0-9]{12}$/

export type DenseHit = { chunkId: string; sourceId: string; score: number }
export type Filter = { category?: string; maxPriceUsd?: number }

/** Qdrant access for one chunk generation; queries go through the alias so a new generation is switched in atomically. */
export class ChunkStore {
  private readonly base: string
  constructor(url: string, private readonly dimension: number, private readonly fetcher: typeof fetch = fetch) {
    let parsed: URL
    try { parsed = new URL(url) } catch { throw new AiError("configuration") }
    if (parsed.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(parsed.hostname) || !parsed.port || parsed.username || parsed.password) {
      throw new AiError("configuration")
    }
    this.base = `http://127.0.0.1:${parsed.port}`
  }

  private async call(path: string, method: string, body?: unknown, allowMissing = false): Promise<any> {
    const response = await this.fetcher(`${this.base}${path}`, {
      method, signal: AbortSignal.timeout(30000),
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    })
    if (response.status === 404 && allowMissing) { await response.body?.cancel(); return null }
    if (!response.ok) { await response.body?.cancel(); throw new AiError("upstream") }
    return response.json()
  }

  async createGeneration(generation: string): Promise<void> {
    if (!GENERATION.test(generation)) { throw new AiError("invalid_input") }
    await this.call(`/collections/${generation}`, "DELETE", undefined, true)
    await this.call(`/collections/${generation}`, "PUT", { vectors: { size: this.dimension, distance: "Cosine" } })
    for (const [field, schema] of [["category", "keyword"], ["kind", "keyword"], ["sourceId", "keyword"], ["priceUsd", "float"]]) {
      await this.call(`/collections/${generation}/index`, "PUT", { field_name: field, field_schema: schema })
    }
  }

  async upsert(generation: string, points: Array<{ id: string; vector: number[]; payload: Chunk["payload"] & { chunkId: string } }>): Promise<void> {
    for (let i = 0; i < points.length; i += 64) {
      await this.call(`/collections/${generation}/points?wait=true`, "PUT", { points: points.slice(i, i + 64) })
    }
  }

  async count(generation: string): Promise<number> {
    return (await this.call(`/collections/${generation}/points/count`, "POST", { exact: true })).result.count
  }

  /** Atomically points the alias at the new generation; returns the generation it replaced (if any). */
  async activate(generation: string): Promise<string | null> {
    const aliases = (await this.call("/aliases", "GET")).result.aliases as Array<{ alias_name: string; collection_name: string }>
    const previous = aliases.find((a) => a.alias_name === ACTIVE_ALIAS)?.collection_name ?? null
    await this.call("/collections/aliases", "POST", { actions: [
      ...(previous ? [{ delete_alias: { alias_name: ACTIVE_ALIAS } }] : []),
      { create_alias: { collection_name: generation, alias_name: ACTIVE_ALIAS } }] })
    return previous
  }

  async dropGeneration(generation: string): Promise<void> {
    if (GENERATION.test(generation)) { await this.call(`/collections/${generation}`, "DELETE", undefined, true) }
  }

  async search(vector: number[], limit: number, filter?: Filter): Promise<DenseHit[]> {
    const must: unknown[] = []
    if (filter?.category) { must.push({ key: "category", match: { value: filter.category } }) }
    if (filter?.maxPriceUsd !== undefined) { must.push({ key: "priceUsd", range: { lte: filter.maxPriceUsd } }) }
    const result = await this.call(`/collections/${ACTIVE_ALIAS}/points/search`, "POST", {
      vector, limit, with_payload: ["chunkId", "sourceId"], ...(must.length ? { filter: { must } } : {}) })
    return result.result.map((hit: { score: number; payload: { chunkId: string; sourceId: string } }) =>
      ({ chunkId: hit.payload.chunkId, sourceId: hit.payload.sourceId, score: hit.score }))
  }
}
