import { z } from "@medusajs/framework/zod"
import { IdsSchema, QuantitySchema, VariantQuoteSchema } from "../contracts"
import type { CommerceProvider, ProductFact, SalesContext } from "../contracts"
import { AiError } from "../errors"

export const CommerceQuoteSchema = z.strictObject({ variantIds: IdsSchema.min(1), quantity: QuantitySchema })
export const commerceDefinition = {
  name: "commerce_quote",
  description: "Quote only variant IDs from catalog tool results. Amount is total for requested quantity; excludes shipping/tax. Unknown remains unknown.",
  parameters: z.toJSONSchema(CommerceQuoteSchema),
}

export async function quoteCommerce(
  input: unknown, provider: CommerceProvider, context: SalesContext, facts: ProductFact[]
) {
  const parsed = CommerceQuoteSchema.safeParse(input)
  if (!parsed.success) { throw new AiError("invalid_input") }
  const { variantIds, quantity } = parsed.data
  const allowed = new Set(facts.flatMap((fact) => fact.variantIds))
  if (variantIds.some((id) => !allowed.has(id))) { throw new AiError("invalid_input") }
  const quotes = z.array(VariantQuoteSchema).max(20).parse(await provider.quote(variantIds, context, quantity))
  if (quotes.some((quote) => !variantIds.includes(quote.variantId) || quote.quantity !== quantity ||
    quote.currency !== context.currency ||
    !facts.some((fact) => fact.productId === quote.productId && fact.variantIds.includes(quote.variantId)))) {
    throw new AiError("invalid_output")
  }
  return quotes
}
