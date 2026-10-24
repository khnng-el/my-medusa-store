import type { MedusaContainer } from "@medusajs/framework/types"
import { IdsSchema, ProductQuerySchema, queryBranches } from "../contracts"
import type { CatalogProvider, ProductFact, ProductQuery, SalesContext } from "../contracts"
import { withinBudget } from "../commerce-semantics"
import { AiError } from "../errors"
import { attributeMatches, normalizeText } from "./fixture-common"
import { MedusaReader, productFact, readMedusa, unitAmount, variantAttributes } from "./medusa-common"

export class MedusaCatalog implements CatalogProvider {
  private readonly reader: MedusaReader
  constructor(container: MedusaContainer) { this.reader = new MedusaReader(container) }

  async search(input: ProductQuery, context: SalesContext): Promise<ProductFact[]> {
    const parsed = ProductQuerySchema.safeParse(input)
    if (!parsed.success) { throw new AiError("invalid_input") }
    const query = parsed.data
    const sales = await this.reader.verifyContext(context)
    if (query.maxBudget && query.maxBudget.currency !== sales.currency) { throw new AiError("currency_mismatch") }
    return readMedusa(async () => {
      const result: ProductFact[] = []
      const quantity = query.quantity ?? 1
      for (let skip = 0; skip < 200; skip += 50) {
        const { products, scanned } = await this.reader.products(sales, quantity, query.productIds, skip)
        for (const product of products) {
          const variants = (product.variants ?? []).filter((variant) => {
            const attributes = variantAttributes(product, variant)
            const text = normalizeText([product.title, product.description ?? "", ...Object.values(attributes)].join(" "))
            return queryBranches(query).some((branch) => branch.terms.every((term) => text.includes(normalizeText(term))) &&
              Object.entries(branch.attributes).every(([key, values]) => {
                const actual = attributes[normalizeText(key)]
                return actual != null && values.some((value) => attributeMatches(value, actual))
              })) && (!query.maxBudget || withinBudget(unitAmount(variant.calculated_price, sales.currency),
                quantity, query.maxBudget, "unit"))
          })
          if (!variants.length) { continue }
          result.push(productFact(product, variants, sales))
          if (result.length === query.limit) { return result }
        }
        if (scanned < 50) { return result }
      }
      const more = await this.reader.products(sales, quantity, query.productIds, 200, 1)
      if (more.scanned) { throw new AiError("budget_exceeded") }
      return result
    })
  }

  async getProducts(input: string[], sales: SalesContext): Promise<ProductFact[]> {
    const parsed = IdsSchema.safeParse(input)
    if (!parsed.success) { throw new AiError("invalid_input") }
    if (!parsed.data.length) { await this.reader.verifyContext(sales); return [] }
    return this.search({ terms: [], attributes: {}, maxBudget: null, productIds: parsed.data, limit: 20 }, sales)
  }
}
