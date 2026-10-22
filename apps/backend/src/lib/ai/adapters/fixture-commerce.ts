import rawFixtures from "../fixtures/products.json"
import { FixtureDatasetSchema, IdsSchema, QuantitySchema, SalesContextSchema, VariantQuoteSchema } from "../contracts"
import type { CommerceProvider, SalesContext, VariantQuote } from "../contracts"
import { multiplyAmount } from "../money"
import { scopedVariants } from "./fixture-common"

export class FixtureCommerce implements CommerceProvider {
  private readonly dataset

  constructor(fixtures: unknown = rawFixtures) {
    this.dataset = FixtureDatasetSchema.parse(fixtures)
  }

  async quote(inputIds: string[], sales: SalesContext, inputQuantity: number): Promise<VariantQuote[]> {
    const ids = IdsSchema.parse(inputIds)
    const context = SalesContextSchema.parse(sales)
    const quantity = QuantitySchema.parse(inputQuantity)
    const found = this.dataset.products.flatMap((product) =>
      scopedVariants(product, context).filter((v) => ids.includes(v.variantId)).map(({ variantId, offer }) =>
        VariantQuoteSchema.parse({
          productId: product.productId, variantId, quantity, currency: context.currency,
          amount: offer.amount === null ? null : multiplyAmount(offer.amount, quantity),
          availability: offer.stock === null ? "unknown" : offer.stock >= quantity ? "available" : "unavailable",
          evidence: offer.evidence,
        })
      )
    )
    return ids.flatMap((id) => found.filter((quote) => quote.variantId === id))
  }
}
