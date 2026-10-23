import path from "node:path"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { MedusaCatalog } from "../ai/adapters/medusa-catalog"
import type { CatalogProvider } from "../ai/contracts"
import { loadE5Local } from "../ai/embeddings/e5-local"
import type { EmbeddingProvider } from "../ai/embeddings/provider"
import { AiError } from "../ai/errors"
import { loadCatalog } from "./load"
import { CatalogRetriever } from "./rag/pipeline"
import { ChunkStore } from "./rag/store"
import { RagCatalog } from "./rag-catalog"
import type { CandidateRetriever } from "./rag-catalog"

export type CatalogRagConfig = { file: string; translations: string | null; qdrantUrl: string }

/**
 * Real-catalog RAG for the agent tools is opt-in: AI_CATALOG_RAG=on with absolute data paths and a loopback Qdrant.
 * Off (the default) keeps the plain Medusa catalog. Invalid settings fail closed instead of silently falling back.
 */
export function catalogRagConfig(env: Record<string, string | undefined>): CatalogRagConfig | null {
  if ((env.AI_CATALOG_RAG ?? "off") === "off") { return null }
  const file = env.AI_CATALOG_FILE ?? "", translations = env.AI_CATALOG_TRANSLATIONS || null
  const bad = (p: string) => !path.isAbsolute(p) || p.split(path.sep).some((part) => part.startsWith(".env"))
  if (env.AI_CATALOG_RAG !== "on" || bad(file) || (translations !== null && bad(translations))) { throw new AiError("configuration") }
  return { file, translations, qdrantUrl: env.AI_CATALOG_QDRANT_URL ?? "http://127.0.0.1:56333" }
}

let shared: Promise<CandidateRetriever> | null = null

/** One retriever per process: loading the embedding model and the catalog for every tool call would be far too slow. */
export function sharedRetriever(config: CatalogRagConfig, loadEmbedding: () => Promise<EmbeddingProvider>): Promise<CandidateRetriever> {
  shared ??= (async () => {
    const embedding = await loadEmbedding()
    const store = new ChunkStore(config.qdrantUrl, embedding.model.dimension)
    // Warm-up keeps the first, slow inference out of a customer's turn deadline.
    await embedding.embed(["khởi động"], "query")
    return new CatalogRetriever(loadCatalog(config.file, config.translations ?? undefined), store, embedding)
  })().catch((error) => { shared = null; throw error instanceof AiError ? error : new AiError("configuration") })
  return shared
}

export function resetSharedRetriever(): void { shared = null }

export async function catalogFor(container: MedusaContainer, env: Record<string, string | undefined> = process.env,
  loadEmbedding?: () => Promise<EmbeddingProvider>): Promise<CatalogProvider> {
  const medusa = new MedusaCatalog(container)
  const config = catalogRagConfig(env)
  if (!config) { return medusa }
  const retriever = await sharedRetriever(config, loadEmbedding ?? loadE5Local)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const resolve = async (handles: string[]) => {
    const { data } = await query.graph({ entity: "product", fields: ["id", "handle"], filters: { handle: handles } })
    return new Map((data as Array<{ id: string; handle: string }>).map((p) => [p.handle, p.id]))
  }
  return new RagCatalog(medusa, retriever, resolve)
}
