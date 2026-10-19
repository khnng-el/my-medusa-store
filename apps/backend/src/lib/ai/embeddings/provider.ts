import { z } from "@medusajs/framework/zod"
import { IdSchema } from "../contracts"
import { AiError } from "../errors"

export const EmbeddingModelSchema = z.strictObject({
  id: IdSchema, dimension: z.number().int().min(1).max(4096),
  maxChars: z.number().int().min(1).max(20000), kind: z.enum(["test-double", "semantic"]),
})
export type EmbeddingModel = z.infer<typeof EmbeddingModelSchema>
export interface EmbeddingProvider {
  readonly model: EmbeddingModel
  embed(texts: string[], kind: "document" | "query"): Promise<number[][]>
}
export function validateEmbeddings(input: unknown, count: number, model: EmbeddingModel): number[][] {
  const parsed = z.array(z.array(z.number().finite()).length(model.dimension)
    .refine((vector) => vector.some((value) => value !== 0))).length(count).safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_output") }
  return parsed.data
}
