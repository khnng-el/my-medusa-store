import type { MedusaContainer } from "@medusajs/framework/types"
import { getVariantAvailability } from "@medusajs/framework/utils"
import { IdsSchema, QuantitySchema, VariantQuoteSchema } from "../contracts"
import type { CommerceProvider, SalesContext, VariantQuote } from "../contracts"
import { AiError } from "../errors"
import { multiplyAmount } from "../money"
import { evidence, MedusaReader, readMedusa, unitAmount } from "./medusa-common"

export class MedusaCommerce implements CommerceProvider {
  private readonly reader: MedusaReader
  constructor(container: MedusaContainer) { this.reader = new MedusaReader(container) }

  async quote(input: string[], context: SalesContext, inputQuantity: number): Promise<VariantQuote[]> {
    const ids = IdsSchema.safeParse(input)
    const quantity = QuantitySchema.safeParse(inputQuantity)
    if (!ids.success || !quantity.success) { throw new AiError("invalid_input") }
    const sales = await this.reader.verifyContext(context)
    if (!ids.data.length) { return [] }
    return readMedusa(async () => {
      const parentIds = await this.reader.parentIds(ids.data)
      if (!parentIds.length) { return [] }
      const { products } = await this.reader.products(sales, quantity.data, parentIds, 0, 20)
      const scoped = products.flatMap((product) => (product.variants ?? [])
        .filter((v) => ids.data.includes(v.id)).map((variant) => ({ product, variant })))
      if (!scoped.length) { return [] }
      const stock = await getVariantAvailability(this.reader.query, {
        variant_ids: scoped.map(({ variant }) => variant.id), sales_channel_id: sales.salesChannelId,
      })
      const quotes = new Map<string, VariantQuote>()
      for (const { product, variant } of scoped) {
        const unit = unitAmount(variant.calculated_price, sales.currency)
        const available = stock[variant.id]?.availability
        const availability = !variant.manage_inventory || available == null || !Number.isFinite(available) ? "unknown" :
          available >= quantity.data ? "available" : variant.allow_backorder ? "unknown" : "unavailable"
        const amount = unit === null ? null : multiplyAmount(unit, quantity.data)
        const parsed = VariantQuoteSchema.safeParse({ productId: product.id, variantId: variant.id,
          quantity: quantity.data, currency: sales.currency, amount, availability,
          evidence: evidence("variant", variant.id, product.metadata?.ai_source === "ai-smoke-fixture",
            { productId: product.id, sales, quantity: quantity.data, unit, amount, availability }) })
        if (!parsed.success) { throw new AiError("invalid_output") }
        quotes.set(variant.id, parsed.data)
      }
      return ids.data.flatMap((id) => quotes.has(id) ? [quotes.get(id)!] : [])
    })
  }
}
