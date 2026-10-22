import { z } from "@medusajs/framework/zod"
import { isDeepStrictEqual } from "node:util"
import { IdSchema, IdsSchema, ProductQuerySchema, QuantitySchema } from "../contracts"

export const AuthoritySchema = z.strictObject({ leaseId: IdSchema,
  issuedAt: z.number().int().positive(), expiresAt: z.number().int().positive() })
const base = { version: z.literal("ai-tool-v1"), leaseId: IdSchema, traceId: IdSchema,
  sequence: z.number().int().min(1).max(6) }
export const ToolRequestSchema = z.discriminatedUnion("tool", [
  z.strictObject({ ...base, tool: z.literal("catalog_search"), arguments: ProductQuerySchema }),
  z.strictObject({ ...base, tool: z.literal("catalog_get"), arguments: z.strictObject({ productIds: IdsSchema.min(1), trustedQuery: ProductQuerySchema }) }),
  z.strictObject({ ...base, tool: z.literal("commerce_quote"), arguments: z.strictObject({ variantIds: IdsSchema.min(1), quantity: QuantitySchema }) }),
  z.strictObject({ ...base, tool: z.literal("knowledge_attest"), arguments: z.strictObject({ generation: IdSchema, passageIds: IdsSchema.max(8), indexGeneration: IdSchema.optional() }) }),
])
export type ToolRequest = z.infer<typeof ToolRequestSchema>
export type Authority = z.infer<typeof AuthoritySchema>
export const VectorAuthoritySchema = z.strictObject({ mode: z.enum(["vector", "vector-fallback"]),
  indexGeneration: z.string().regex(/^pyidx_[a-f0-9]{64}$/), policyGeneration: z.string().regex(/^pysnap_[a-f0-9]{64}$/), modelId: IdSchema })
export type VectorAuthority = z.infer<typeof VectorAuthoritySchema>

export function sameWireValue(left: unknown, right: unknown): boolean {
  return isDeepStrictEqual(JSON.parse(JSON.stringify(left)), JSON.parse(JSON.stringify(right)))
}
