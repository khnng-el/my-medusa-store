import { z } from "@medusajs/framework/zod"
import { isDeepStrictEqual } from "node:util"
import { AiError } from "../errors"
import { IndexManifestSchema, manifestPointId, KnowledgeScopeSchema, pointId } from "./manifest"
import type { IndexManifest, KnowledgeScope } from "./manifest"
import { withWriterLock } from "./writer-lock"

const configuration = z.strictObject({
  url: z.string(), collection: z.string().regex(/^ai_knowledge_(test_\d{14}_[a-f0-9]{8}|demo_[a-z][a-z0-9_]{0,40})$/),
  dimension: z.number().int().min(1).max(4096),
})
export type StoredPoint = { id: string; vector: number[]; payload: Record<string, unknown> }
export function passageFilter(scope: KnowledgeScope, generation: string) {
  return { must: [
    { key: "kind", match: { value: "passage" } }, { key: "generation", match: { value: generation } },
    { key: "scope.salesChannelId", match: { value: scope.salesChannelId } }, { key: "scope.locale", match: { value: scope.locale } },
  ] }
}
export class QdrantStore {
  private readonly config: z.infer<typeof configuration>
  constructor(input: z.infer<typeof configuration>, private readonly fetcher: typeof fetch = fetch) {
    const parsed = configuration.safeParse(input)
    let url: URL
    try { url = new URL(input.url) } catch { throw new AiError("configuration") }
    if (!parsed.success || url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname) ||
      !url.port || Number(url.port) < 1024 || url.pathname !== "/" || url.username || url.password || url.search || url.hash) {
      throw new AiError("configuration")
    }
    url.hostname = "127.0.0.1"
    this.config = { ...parsed.data, url: url.origin }
  }
  writerKey(scope: KnowledgeScope): string {
    const parsed = KnowledgeScopeSchema.safeParse(scope)
    if (!parsed.success) { throw new AiError("invalid_input") }
    return JSON.stringify([this.config.url, this.config.collection, parsed.data.salesChannelId, parsed.data.locale])
  }
  private async request(path: string, body?: unknown, method = "POST", allowMissing = false, serviceRoot = false): Promise<any> {
    try {
      const response = await this.fetcher(serviceRoot ? this.config.url : `${this.config.url}/collections/${this.config.collection}${path}`, {
        method, signal: AbortSignal.timeout(5000), ...(body === undefined ? {} : {
          headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        }),
      })
      if (response.status === 404 && allowMissing) {
        await response.body?.cancel()
        return null
      }
      if (!response.ok || !response.body) {
        await response.body?.cancel()
        throw new AiError("upstream")
      }
      const reader = response.body.getReader(), chunks: Uint8Array[] = []
      let size = 0
      while (true) {
        const { value, done } = await reader.read()
        if (done) { break }
        size += value.length
        if (size > 2000000) {
          await reader.cancel()
          throw new AiError("invalid_response")
        }
        chunks.push(value)
      }
      const decoded = JSON.parse(Buffer.concat(chunks).toString("utf8"))
      if (serviceRoot) { return decoded }
      const root = z.object({ status: z.literal("ok"), result: z.unknown() }).safeParse(decoded)
      if (!root.success) { throw new AiError("invalid_response") }
      return root.data.result
    } catch (error) {
      if (error instanceof AiError) { throw error }
      throw new AiError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "upstream")
    }
  }
  async ensure(): Promise<void> {
    let info = await this.request("", undefined, "GET", true)
    if (!info) {
      await this.request("", { vectors: { size: this.config.dimension, distance: "Cosine" } }, "PUT")
      info = await this.request("", undefined, "GET")
    }
    if (info?.config?.params?.vectors?.size !== this.config.dimension || info?.config?.params?.vectors?.distance !== "Cosine") {
      throw new AiError("configuration")
    }
  }
  private ownerPayload() {
    return { kind: "owner", app: "medusa-ai-knowledge-v1", collection: this.config.collection, dimension: this.config.dimension }
  }
  private async verifyService() {
    if (!this.config.collection.startsWith("ai_knowledge_demo_")) { throw new AiError("configuration") }
    const info = await this.request("", undefined, "GET", false, true)
    if (info?.version !== "1.16.3") { throw new AiError("configuration") }
  }
  async verifyOwnedDemo() {
    await this.verifyService()
    const rows = await this.request("/points", { ids: [pointId(["owner", "medusa-ai-knowledge-v1"])], with_payload: true, with_vector: false })
    if (!Array.isArray(rows) || rows.length !== 1 || !isDeepStrictEqual(rows[0].payload, this.ownerPayload())) { throw new AiError("configuration") }
    await this.ensure()
  }
  async ensureOwnedDemo() {
    await this.verifyService()
    await withWriterLock(this.writerKey({ salesChannelId: "collection_owner", locale: "vi" }), async () => {
      const existing = await this.request("", undefined, "GET", true)
      if (existing) { await this.verifyOwnedDemo(); return }
      await this.ensure()
      await this.upsert([{ id: pointId(["owner", "medusa-ai-knowledge-v1"]),
        vector: Array.from({ length: this.config.dimension }, (_, i) => i === 0 ? 1 : 0), payload: this.ownerPayload() }])
      await this.verifyOwnedDemo()
    })
  }
  async active(scope: KnowledgeScope): Promise<IndexManifest | null> {
    const rows = await this.request("/points", { ids: [manifestPointId(scope)], with_payload: true, with_vector: false }, "POST", true)
    if (rows === null || (Array.isArray(rows) && !rows.length)) { return null }
    if (!Array.isArray(rows) || rows.length !== 1 || rows[0].payload?.kind !== "manifest") { throw new AiError("invalid_output") }
    const parsed = IndexManifestSchema.safeParse(rows[0].payload.manifest)
    if (!parsed.success || parsed.data.scope.salesChannelId !== scope.salesChannelId || parsed.data.scope.locale !== scope.locale) {
      throw new AiError("invalid_output")
    }
    return parsed.data
  }
  async upsert(points: StoredPoint[]): Promise<void> {
    if (!points.length) { return }
    const result = await this.request("/points?wait=true", { points }, "PUT")
    if (result?.status !== "completed") { throw new AiError("upstream") }
  }
  async count(scope: KnowledgeScope, generation: string): Promise<number> {
    return this.countFilter(passageFilter(scope, generation))
  }
  private async countFilter(filter: unknown): Promise<number> {
    const result = await this.request("/points/count", { filter, exact: true })
    if (!Number.isInteger(result?.count) || result.count < 0) { throw new AiError("invalid_output") }
    return result.count
  }
  async activate(scope: KnowledgeScope, manifest: IndexManifest): Promise<void> {
    const vector = Array.from({ length: this.config.dimension }, (_, index) => index === 0 ? 1 : 0)
    await this.upsert([{ id: manifestPointId(scope), vector, payload: { kind: "manifest", manifest } }])
  }
  async retire(scope: KnowledgeScope, generation: string): Promise<void> {
    const active = await this.active(scope)
    if (!active || active.generation === generation) { throw new AiError("invalid_input") }
    const result = await this.request("/points/payload?wait=true", {
      filter: passageFilter(scope, generation), payload: { retiredAt: new Date().toISOString() },
    })
    if (result?.status !== "completed") { throw new AiError("upstream") }
  }
  async gc(scope: KnowledgeScope, apply = false, graceMs = 300000) {
    if (!Number.isInteger(graceMs) || graceMs < 300000 || graceMs > 2592000000) { throw new AiError("invalid_input") }
    return withWriterLock(this.writerKey(scope), async () => {
      const active = await this.active(scope)
      if (!active) { throw new AiError("configuration") }
      const cutoff = new Date(Date.now() - graceMs).toISOString()
      const filter = { must: [
        { key: "kind", match: { value: "passage" } },
        { key: "scope.salesChannelId", match: { value: scope.salesChannelId } },
        { key: "scope.locale", match: { value: scope.locale } },
        { key: "retiredAt", range: { lte: cutoff } },
      ], must_not: [{ key: "generation", match: { value: active.generation } }] }
      const eligible = await this.countFilter(filter)
      if (apply && eligible) {
        const result = await this.request("/points/delete?wait=true", { filter })
        if (result?.status !== "completed") { throw new AiError("upstream") }
        if (await this.countFilter(filter) !== 0) { throw new AiError("invalid_output") }
      }
      return { mode: apply ? "apply" as const : "dry-run" as const, eligible, deleted: apply ? eligible : 0,
        activeGeneration: active.generation, cutoff, graceMs }
    })
  }
  async query(vector: number[], scope: KnowledgeScope, generation: string, limit: number, scoreThreshold: number) {
    const result = await this.request("/points/query", { query: vector, filter: passageFilter(scope, generation),
      limit, score_threshold: scoreThreshold, with_payload: true, with_vector: false })
    if (!Array.isArray(result?.points) || result.points.length > limit) { throw new AiError("invalid_output") }
    return result.points as Array<{ id: string; score: number; payload: unknown }>
  }
}
