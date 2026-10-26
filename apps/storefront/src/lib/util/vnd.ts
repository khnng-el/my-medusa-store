/**
 * The store prices in USD; shoppers think in dong. Prices are shown with an approximate VND amount at the same fixed
 * demo rate the assistant states when it converts a budget (vi-budget-vnd-v1, apps/ai-service shopping_help.py). It is
 * not a market rate, and payment stays in USD.
 */
export const VND_PER_USD = 25000
export const VND_NOTE = "Quy đổi tham khảo theo tỷ giá demo 25.000 đ/USD; thanh toán bằng USD."

/** "≈ 500.000 đ" for a USD amount (rounded to 1.000 đ); null for another currency or no amount. */
export function approxVnd(
  amount: number | string | null | undefined,
  currency: string | null | undefined
): string | null {
  if (amount === null || amount === undefined || currency?.toUpperCase() !== "USD") return null
  const value = Number(amount)
  if (!Number.isFinite(value) || value < 0) return null
  const dong = Math.round((value * VND_PER_USD) / 1000) * 1000
  return `≈ ${String(dong).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} đ`
}

/** The same for a price written as "19.99 USD" (the assistant's answer text). */
export function approxVndOf(price: string | null): string | null {
  const match = /^([\d.]+) ([A-Z]{3})$/.exec(price ?? "")
  return match ? approxVnd(match[1], match[2]) : null
}
