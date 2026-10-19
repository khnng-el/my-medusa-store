import { AmountSchema, QuantitySchema } from "./contracts"

function units(amount: string): bigint {
  AmountSchema.parse(amount)
  const [whole, fraction = ""] = amount.split(".")
  return BigInt(whole) * 10000n + BigInt(fraction.padEnd(4, "0"))
}

export function compareAmounts(left: string, right: string): -1 | 0 | 1 {
  const a = units(left)
  const b = units(right)
  return a < b ? -1 : a > b ? 1 : 0
}

export function compareAmountProducts(left: string, leftQuantity: number, right: string, rightQuantity: number): -1 | 0 | 1 {
  QuantitySchema.parse(leftQuantity)
  QuantitySchema.parse(rightQuantity)
  const a = units(left) * BigInt(leftQuantity)
  const b = units(right) * BigInt(rightQuantity)
  return a < b ? -1 : a > b ? 1 : 0
}

export function multiplyAmount(amount: string, quantity: number): string {
  QuantitySchema.parse(quantity)
  const result = units(amount) * BigInt(quantity)
  const decimals = (amount.split(".")[1] ?? "").length
  const fraction = (result % 10000n).toString().padStart(4, "0").slice(0, decimals)
  return `${result / 10000n}${decimals ? `.${fraction}` : ""}`
}
