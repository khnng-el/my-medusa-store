import { isDeepStrictEqual } from "node:util"
import { buildSnapshot } from "./manifest"
import type { KnowledgeScope } from "./manifest"
import type { QdrantStore } from "./qdrant-store"
import { validateEmbeddings } from "../embeddings/provider"
import type { EmbeddingProvider } from "../embeddings/provider"
import { AiError } from "../errors"
import { withWriterLock } from "./writer-lock"

export class KnowledgeIndex {
  constructor(private readonly store: QdrantStore, private readonly embedding: EmbeddingProvider, private readonly scope: KnowledgeScope) {}
  async ingest(input: unknown, apply = false) {
    const snapshot = buildSnapshot(input, this.scope, this.embedding.model)
    if (!apply) { return { mode: "dry-run" as const, manifest: snapshot.manifest } }
    return withWriterLock(this.store.writerKey(this.scope), () => this.apply(snapshot))
  }
  private async apply(snapshot: ReturnType<typeof buildSnapshot>) {
    await this.store.ensure()
    const previous = await this.store.active(this.scope)
    if (snapshot.manifest.documents.some((doc) => previous?.documents.some((old) =>
      old.sourceId === doc.sourceId && old.documentId === doc.documentId && old.version === doc.version && old.contentHash !== doc.contentHash))) {
      throw new AiError("invalid_input")
    }
    let vectors: number[][] = []
    try {
      if (snapshot.chunks.length) {
        for (let start = 0; start < snapshot.chunks.length; start += 32) {
          const batch = snapshot.chunks.slice(start, start + 32)
          vectors.push(...validateEmbeddings(await this.embedding.embed(batch.map((chunk) => chunk.passage.text), "document"), batch.length, this.embedding.model))
        }
      }
    } catch (error) { throw error instanceof AiError ? error : new AiError("upstream") }
    const stagedAt = new Date().toISOString()
    await this.store.upsert(snapshot.chunks.map((chunk, index) => ({ id: chunk.pointId, vector: vectors[index], payload: { ...chunk.payload, stagedAt } })))
    if (await this.store.count(this.scope, snapshot.manifest.generation) !== snapshot.manifest.passageCount) { throw new AiError("invalid_output") }
    let activation: "confirmed" | "reconciled" = "confirmed"
    try { await this.store.activate(this.scope, snapshot.manifest) }
    catch (error) {
      if (!isDeepStrictEqual(await this.store.active(this.scope), snapshot.manifest)) { throw error }
      activation = "reconciled"
    }
    if (!isDeepStrictEqual(await this.store.active(this.scope), snapshot.manifest)) { throw new AiError("invalid_output") }
    let cleanupPending = false
    if (previous && previous.generation !== snapshot.manifest.generation) {
      try { await this.store.retire(this.scope, previous.generation) }
      catch { cleanupPending = true }
    }
    return { mode: "apply" as const, manifest: snapshot.manifest, activation, cleanupPending }
  }
}
