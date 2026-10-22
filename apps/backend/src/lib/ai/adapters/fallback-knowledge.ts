import { isDeepStrictEqual } from "node:util"
import { z } from "@medusajs/framework/zod"
import type { KnowledgeProvider, PolicyPassage } from "../contracts"
import type { EmbeddingProvider } from "../embeddings/provider"
import { AiError } from "../errors"
import { buildSnapshot } from "../knowledge/manifest"
import type { KnowledgeScope } from "../knowledge/manifest"
import type { QdrantStore } from "../knowledge/qdrant-store"
import { withWriterLock } from "../knowledge/writer-lock"
import { Bm25Index } from "../retrieval/bm25"
import { QdrantKnowledge } from "./qdrant-knowledge"

type RetrievalResult = { passages: PolicyPassage[]; generation: string | null;
  mode: "vector" | "bm25-fallback" | "no-source"; cause?: "upstream" | "network" | "timeout" }

// Same host/shared writer lock only. Total outage cannot authorize an old local snapshot.
export class FallbackKnowledge implements KnowledgeProvider {
  private readonly snapshot: ReturnType<typeof buildSnapshot>
  private readonly lexical: Bm25Index
  private readonly vector: QdrantKnowledge
  constructor(private readonly store: QdrantStore, embedding: EmbeddingProvider,
    readonly scope: KnowledgeScope, documents: unknown, threshold: number) {
    this.scope = Object.freeze({ ...scope })
    this.vector = new QdrantKnowledge(store, embedding, this.scope, threshold)
    this.snapshot = buildSnapshot(documents, this.scope, embedding.model)
    this.lexical = new Bm25Index(this.snapshot.chunks.map((chunk) => chunk.passage))
  }
  async retrieve(query: string, limit: number): Promise<PolicyPassage[]> {
    return (await this.retrieveWithStatus(query, limit)).passages
  }
  async retrieveWithStatus(input: string, inputLimit: number): Promise<RetrievalResult> {
    const query = z.string().trim().min(1).max(500).safeParse(input)
    const limit = z.number().int().min(1).max(8).safeParse(inputLimit)
    if (!query.success || !limit.success) { throw new AiError("invalid_input") }
    return withWriterLock(this.store.writerKey(this.scope), async () => {
      const before = await this.store.active(this.scope)
      if (!before || !before.passageCount) {
        return { passages: [], generation: before?.generation ?? null, mode: "no-source" }
      }
      try {
        const passages = await this.vector.retrieve(query.data, limit.data)
        return { passages, generation: before.generation, mode: "vector" }
      } catch (error) {
        if (!(error instanceof AiError) || !["upstream", "network", "timeout"].includes(error.code)) { throw error }
        const after = await this.store.active(this.scope)
        if (!isDeepStrictEqual(before, this.snapshot.manifest) || !isDeepStrictEqual(after, this.snapshot.manifest)) { throw error }
        return { passages: this.lexical.retrieve(query.data, limit.data), generation: after!.generation,
          mode: "bm25-fallback", cause: error.code as "upstream" | "network" | "timeout" }
      }
    })
  }
}
