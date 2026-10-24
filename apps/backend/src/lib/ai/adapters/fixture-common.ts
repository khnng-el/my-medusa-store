import type { FixtureProduct, SalesContext } from "../contracts"

export function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim()
}

/** A requested attribute value matches the product's value or a more specific one ("xanh" matches "xanh navy", not the reverse). */
export function attributeMatches(requested: string, actual: string): boolean {
  const wanted = normalizeText(requested), value = normalizeText(actual)
  return value === wanted || (wanted.length > 0 && value.startsWith(`${wanted} `))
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
