import type { ChatResult, VariantQuote } from "./contracts"

/**
 * The products a verified answer showed, in reply order, each with its lowest verified price from the turn's tool
 * lease (never from model output). An answer without products leaves the saved list unchanged (undefined here), so a
 * policy question in between does not lose what "cái thứ 2" refers to.
 */
export function shownFrom(result: Pick<ChatResult, "productIds">, quotes: VariantQuote[], currency: string): ChatResult["nextState"]["shown"] {
  if (!result.productIds.length) { return undefined }
  return result.productIds.slice(0, 10).map((productId) => {
    const priced = quotes.filter((q) => q.productId === productId && q.amount !== null && q.currency === currency)
    const low = priced.reduce<VariantQuote | null>((a, q) => (!a || Number(q.amount) < Number(a.amount) ? q : a), null)
    return { productId, amount: low?.amount ?? null, currency }
  })
}
