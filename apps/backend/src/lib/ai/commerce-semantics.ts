import { BudgetSchema, QuantitySchema } from "./contracts"
import type { ProductQuery } from "./contracts"
import { compareAmountProducts } from "./money"

export const COMMERCE_SEMANTICS_VERSION = "commerce-semantics-v2"

export function withinBudget(
  amount: string | null, quantity: number, input: NonNullable<ProductQuery["maxBudget"]>, basis: "unit" | "total" = "total"
): boolean {
  const budget = BudgetSchema.parse(input)
  QuantitySchema.parse(quantity)
  if (amount === null) { return false }
  const comparison = compareAmountProducts(amount, basis === "unit" ? quantity : 1,
    budget.amount, budget.scope === "total" ? 1 : quantity)
  return budget.operator === "lt" ? comparison < 0 : comparison <= 0
}
