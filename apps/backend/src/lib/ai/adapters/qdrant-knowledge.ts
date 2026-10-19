import { isDeepStrictEqual } from "node:util"
import { performance } from "node:perf_hooks"
import { z } from "@medusajs/framework/zod"
import type { KnowledgeProvider, PolicyPassage } from "../contracts"
import { AiError } from "../errors"
import { EmbeddingModelSchema, validateEmbeddings } from "../embeddings/provider"
import type { EmbeddingProvider } from "../embeddings/provider"
import { ChunkPayloadSchema, contentHash, KnowledgeScopeSchema, pointId } from "../knowledge/manifest"
import type { KnowledgeScope } from "../knowledge/manifest"
import type { QdrantStore } from "../knowledge/qdrant-store"

export class QdrantKnowledge implements KnowledgeProvider {
  constructor(private readonly store: QdrantStore, private readonly embedding: EmbeddingProvider,
    readonly scope: KnowledgeScope, private readonly scoreThreshold = 0.99) {
    if (!KnowledgeScopeSchema.safeParse(scope).success || !EmbeddingModelSchema.safeParse(embedding.model).success ||
      !Number.isFinite(scoreThreshold) || scoreThreshold < -1 || scoreThreshold > 1) { throw new AiError("configuration") }
    this.scope = Object.freeze({ ...scope })
  }
  async retrieve(input: string, inputLimit: number): Promise<PolicyPassage[]> {
    return (await this.retrieveRanked(input, inputLimit)).map((row) => row.passage)
  }
  async retrieveRanked(input: string, inputLimit: number): Promise<Array<{ passage: PolicyPassage; score: number }>> {
    const query = z.string().trim().min(1).max(Math.min(500, this.embedding.model.maxChars)).safeParse(input)
    const limit = z.number().int().min(1).max(8).safeParse(inputLimit)
    if (!query.success || !limit.success) { throw new AiError("invalid_input") }
    const budget = { deadline: performance.now() + 60000, expired: false }
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      return await Promise.race([
        this.read(query.data, limit.data, budget),
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => {
            budget.expired = true
            reject(new AiError("timeout"))
          }, 60000)
        }),
      ])
    } finally { clearTimeout(timer) }
  }
  private async read(query: string, limit: number, budget: { deadline: number; expired: boolean }): Promise<Array<{ passage: PolicyPassage; score: number }>> {
    const manifest = await this.store.active(this.scope)
    if (!manifest || manifest.passageCount === 0) { return [] }
    if (!isDeepStrictEqual(manifest.embedding, this.embedding.model)) { throw new AiError("configuration") }
    let vectors: number[][]
    try { vectors = validateEmbeddings(await this.embedding.embed([query], "query"), 1, this.embedding.model) }
    catch (error) { throw error instanceof AiError ? error : new AiError("upstream") }
    if (budget.expired || performance.now() >= budget.deadline) { throw new AiError("timeout") }
    const points = await this.store.query(vectors[0], this.scope, manifest.generation, limit, this.scoreThreshold)
    const seen = new Set<string>()
    return points.map((point) => {
      const parsed = ChunkPayloadSchema.safeParse(point.payload)
      if (!parsed.success) { throw new AiError("invalid_output") }
      const chunk = parsed.data, passage = chunk.passage
      if (chunk.generation !== manifest.generation || !isDeepStrictEqual(chunk.scope, this.scope) ||
        !Number.isFinite(point.score) || point.score < this.scoreThreshold ||
        point.id !== pointId([manifest.generation, passage.passageId]) || seen.has(passage.passageId) ||
        !manifest.passages.some((ref) => ref.passageId === passage.passageId && ref.documentId === chunk.documentId &&
          ref.chunkIndex === chunk.chunkIndex && ref.contentHash === contentHash(passage.text) &&
          ref.sourceId === passage.sourceId && ref.version === passage.version && ref.demo === passage.demo) ||
        !manifest.documents.some((doc) => doc.sourceId === passage.sourceId && doc.documentId === chunk.documentId &&
          doc.version === passage.version && doc.demo === passage.demo)) { throw new AiError("invalid_output") }
      seen.add(passage.passageId)
      return { passage, score: point.score }
    })
  }
}
