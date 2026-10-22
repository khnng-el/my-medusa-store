import { z } from "@medusajs/framework/zod"
import { IdSchema } from "../contracts"
import { AiError, AiErrorCodeSchema } from "../errors"
import type { buildSnapshot } from "../knowledge/manifest"

const ids = z.array(IdSchema).max(500)
const rowSchema = z.strictObject({ required: ids, predicted: ids, elapsedMs: z.number().finite().nonnegative(),
  errorCode: AiErrorCodeSchema.optional() })
export type RetrievalObservation = z.infer<typeof rowSchema>

export function scoreRanking(required: string[], predicted: string[], k: number) {
  if (!ids.safeParse(required).success || !ids.safeParse(predicted).success ||
    new Set(required).size !== required.length || new Set(predicted).size !== predicted.length ||
    !Number.isInteger(k) || k < 1 || k > 8) { throw new AiError("invalid_input") }
  const top = predicted.slice(0, k)
  const rank = top.findIndex((id) => required.includes(id))
  return { recall: required.length ? required.filter((id) => top.includes(id)).length / required.length : null,
    reciprocalRank: required.length ? rank < 0 ? 0 : 1 / (rank + 1) : null,
    noAnswer: required.length ? null : top.length === 0 }
}
export function summarizeRetrieval(input: RetrievalObservation[], k: number) {
  const parsed = z.array(rowSchema).min(1).safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_input") }
  const rows = parsed.data.map((row) => ({ ...row, metric: scoreRanking(row.required, row.predicted, k) }))
  const positive = rows.filter((row) => row.required.length), negative = rows.filter((row) => !row.required.length)
  const latencies = rows.map((row) => row.elapsedMs).sort((a, b) => a - b)
  return { cases: rows.length, positiveCases: positive.length, negativeCases: negative.length,
    failures: rows.filter((row) => row.errorCode).length,
    recallAtK: positive.length ? positive.reduce((sum, row) => sum + (row.errorCode ? 0 : row.metric.recall!), 0) / positive.length : null,
    mrrAtK: positive.length ? positive.reduce((sum, row) => sum + (row.errorCode ? 0 : row.metric.reciprocalRank!), 0) / positive.length : null,
    noAnswerAccuracy: negative.length ? negative.filter((row) => !row.errorCode && row.metric.noAnswer).length / negative.length : null,
    falseAnswerRate: negative.length ? negative.filter((row) => !row.errorCode && !row.metric.noAnswer).length / negative.length : null,
    emptyPositiveRate: positive.length ? positive.filter((row) => !row.predicted.length).length / positive.length : null,
    latencyMs: { p50: latencies[Math.ceil(latencies.length * 0.5) - 1], p95: latencies[Math.ceil(latencies.length * 0.95) - 1] } }
}
export function selectThreshold(configs: Array<{ threshold: number; summary: {
  noAnswerAccuracy: number | null; recallAtK: number | null; mrrAtK: number | null; failures: number } }>) {
  return [...configs].filter(({ summary: s }) => s.failures === 0 && s.noAnswerAccuracy === 1 &&
    s.recallAtK !== null && s.recallAtK >= 0.8 && s.mrrAtK !== null)
    .sort((a, b) => b.summary.recallAtK! - a.summary.recallAtK! || b.summary.mrrAtK! - a.summary.mrrAtK! || a.threshold - b.threshold)[0]?.threshold ?? null
}

export function resolveDevCases(input: unknown, snapshot: ReturnType<typeof buildSnapshot>) {
  const schema = z.array(z.strictObject({ id: IdSchema, split: z.literal("dev"), family: IdSchema,
    query: z.string().trim().min(1).max(500), requiredDocumentIds: ids })).min(1).max(200)
  const parsed = schema.safeParse(input)
  if (!parsed.success || new Set(parsed.data.map((item) => item.id)).size !== parsed.data.length) { throw new AiError("configuration") }
  return parsed.data.map((item) => {
    if (new Set(item.requiredDocumentIds).size !== item.requiredDocumentIds.length) { throw new AiError("configuration") }
    const required = item.requiredDocumentIds.flatMap((id) => {
      const documents = snapshot.manifest.documents.filter((doc) => doc.documentId === id)
      if (documents.length !== 1) { throw new AiError("configuration") }
      const matches = snapshot.manifest.passages.filter((passage) => passage.documentId === id && passage.sourceId === documents[0].sourceId)
      if (!matches.length) { throw new AiError("configuration") }
      return matches.map((passage) => passage.passageId)
    })
    return { ...item, required }
  })
}
