import { z } from "@medusajs/framework/zod"
import { IdsSchema, ProductFactSchema, ProductQuerySchema } from "../contracts"
import type { CatalogProvider, ProductQuery, SalesContext } from "../contracts"
import { AiError } from "../errors"

export const CatalogGetSchema = z.strictObject({ productIds: IdsSchema.min(1) })
export const catalogDefinitions = [
  { name: "catalog_search", description: "Search demo catalog (commerce-semantics-v2). Budget scope unit/total, operator lt/lte; total requires explicit quantity. Legacy unit/lte/1. Unknown attributes/price are never guessed. " +
      "Catalog vocabulary: attribute keys are only category, color, material, size (no other keys such as type); values are single " +
      "Vietnamese words exactly as in the catalog (color: trắng, đen, xanh, đỏ, be, nâu, xám; material: cotton, denim, polyester, len; size: M, one-size). " +
      "Write terms and values in tiếng Việt, không dịch sang tiếng Anh. Every term must match the same product, so use short terms such as 'áo thun' " +
      "or 'quần jeans' and never join several product names or a full product title into one term (mọi term phải cùng khớp một sản phẩm).",
    parameters: z.toJSONSchema(ProductQuerySchema) },
  { name: "catalog_get", description: "Look up demo products by ID in the trusted sales context.",
    parameters: z.toJSONSchema(CatalogGetSchema) },
]

export async function searchCatalog(input: unknown, provider: CatalogProvider, context: SalesContext) {
  const parsed = ProductQuerySchema.safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_input") }
  const query: ProductQuery = parsed.data
  const facts = z.array(ProductFactSchema).max(query.limit).parse(await provider.search(query, context))
  if (query.productIds.length && facts.some((fact) => !query.productIds.includes(fact.productId))) {
    throw new AiError("invalid_output")
  }
  return { facts, query }
}

export async function getCatalogProducts(input: unknown, provider: CatalogProvider, context: SalesContext) {
  const parsed = CatalogGetSchema.safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_input") }
  const facts = z.array(ProductFactSchema).max(20).parse(await provider.getProducts(parsed.data.productIds, context))
  if (facts.some((fact) => !parsed.data.productIds.includes(fact.productId))) {
    throw new AiError("invalid_output")
  }
  return facts
}
