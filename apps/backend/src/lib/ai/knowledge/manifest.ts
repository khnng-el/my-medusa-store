import { createHash } from "node:crypto"
import { z } from "@medusajs/framework/zod"
import { IdSchema, PolicyPassageSchema } from "../contracts"
import type { PolicyPassage } from "../contracts"
import { EmbeddingModelSchema } from "../embeddings/provider"
import type { EmbeddingModel } from "../embeddings/provider"
import { AiError } from "../errors"

const hash = (input: unknown) => createHash("sha256").update(JSON.stringify(input)).digest("hex")
export const contentHash = (text: string) => hash(text)
export const KnowledgeScopeSchema = z.strictObject({ salesChannelId: IdSchema, locale: z.literal("vi") })
export type KnowledgeScope = z.infer<typeof KnowledgeScopeSchema>
export const KnowledgeDocumentSchema = z.strictObject({
  sourceId: IdSchema, documentId: IdSchema, version: IdSchema, text: z.string().trim().min(1).max(12000), demo: z.boolean(),
})
export type KnowledgeDocument = z.infer<typeof KnowledgeDocumentSchema>
const documentRef = KnowledgeDocumentSchema.omit({ text: true }).extend({ contentHash: z.string().regex(/^[a-f0-9]{64}$/) })
const chunkRef = PolicyPassageSchema.omit({ text: true }).extend({ documentId: IdSchema,
  chunkIndex: z.number().int().nonnegative(), contentHash: z.string().regex(/^[a-f0-9]{64}$/) })
export const IndexManifestSchema = z.strictObject({
  generation: IdSchema, chunker: z.literal("chars600-v1"), scope: KnowledgeScopeSchema,
  embedding: EmbeddingModelSchema, passageCount: z.number().int().min(0).max(500), documents: z.array(documentRef).max(50),
  passages: z.array(chunkRef).max(500),
}).superRefine((manifest, ctx) => {
  const expected = `gen_${hash({ chunker: manifest.chunker, scope: manifest.scope, embedding: manifest.embedding,
    documents: manifest.documents, passages: manifest.passages })}`
  if (manifest.generation !== expected || manifest.passageCount !== manifest.passages.length ||
    new Set(manifest.passages.map((p) => p.passageId)).size !== manifest.passages.length ||
    manifest.passages.some((p) => !manifest.documents.some((d) => d.sourceId === p.sourceId && d.documentId === p.documentId &&
      d.version === p.version && d.demo === p.demo))) { ctx.addIssue({ code: "custom", message: "Invalid snapshot integrity" }) }
})
export type IndexManifest = z.infer<typeof IndexManifestSchema>
export const ChunkPayloadSchema = z.strictObject({
  kind: z.literal("passage"), scope: KnowledgeScopeSchema, generation: IdSchema,
  documentId: IdSchema, chunkIndex: z.number().int().nonnegative(), passage: PolicyPassageSchema,
  stagedAt: z.iso.datetime().optional(), retiredAt: z.iso.datetime().optional(),
})
export function pointId(value: unknown): string {
  const digest = hash(value).slice(0, 32)
  return `${digest.slice(0, 8)}-${digest.slice(8, 12)}-${digest.slice(12, 16)}-${digest.slice(16, 20)}-${digest.slice(20)}`
}
export const manifestPointId = (scope: KnowledgeScope) => pointId(["manifest", scope])

export function buildSnapshot(input: unknown, scopeInput: KnowledgeScope, modelInput: EmbeddingModel) {
  const docs = z.array(KnowledgeDocumentSchema).max(50).safeParse(input)
  const scope = KnowledgeScopeSchema.safeParse(scopeInput), model = EmbeddingModelSchema.safeParse(modelInput)
  if (!docs.success || !scope.success || !model.success) { throw new AiError("invalid_input") }
  const sorted = docs.data.sort((a, b) => `${a.sourceId}/${a.documentId}`.localeCompare(`${b.sourceId}/${b.documentId}`, "en"))
  if (new Set(sorted.map((doc) => `${doc.sourceId}/${doc.documentId}`)).size !== sorted.length) { throw new AiError("invalid_input") }
  const documents = sorted.map(({ text, ...doc }) => ({ ...doc, contentHash: hash(text) }))
  const rows = sorted.flatMap((doc) => {
    const letters = Array.from(doc.text)
    const result: Array<{ passage: PolicyPassage; documentId: string; chunkIndex: number }> = []
    for (let start = 0; start < letters.length; start += 600) {
      const text = letters.slice(start, start + 600).join("").trim()
      if (!text) { continue }
      if (text.length > model.data.maxChars) { throw new AiError("invalid_input") }
      const chunkIndex = start / 600
      const passage = PolicyPassageSchema.parse({ sourceId: doc.sourceId, version: doc.version, demo: doc.demo,
        passageId: `passage_${hash([doc.sourceId, doc.documentId, chunkIndex]).slice(0, 32)}`, text })
      result.push({ passage, documentId: doc.documentId, chunkIndex })
    }
    return result
  })
  const passages = rows.map(({ passage: { text, ...passage }, documentId, chunkIndex }) =>
    ({ ...passage, documentId, chunkIndex, contentHash: contentHash(text) }))
  const identity = { chunker: "chars600-v1" as const, scope: scope.data, embedding: model.data, documents, passages }
  const generation = `gen_${hash(identity)}`
  const chunks = rows.map(({ passage, documentId, chunkIndex }) => ({ pointId: pointId([generation, passage.passageId]), passage,
    payload: { kind: "passage" as const, generation, scope: scope.data, documentId, chunkIndex, passage } }))
  const parsed = IndexManifestSchema.safeParse({ ...identity, generation, passageCount: chunks.length })
  if (!parsed.success) { throw new AiError("invalid_input") }
  return { manifest: parsed.data, chunks }
}
