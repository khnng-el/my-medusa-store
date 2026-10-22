import type { FixtureProduct, SalesContext } from "../contracts"

export function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim()
}

export function scopedVariants(product: FixtureProduct, context: SalesContext) {
  return product.variants.flatMap((variant) => {
    const offer = variant.offers.find((offer) =>
      offer.context.regionId === context.regionId &&
      offer.context.salesChannelId === context.salesChannelId &&
      offer.context.currency === context.currency
    )
    return offer ? [{ variantId: variant.variantId, offer }] : []
  })
}
