import rawFixtures from "../fixtures/products.json"
import {
  FixtureDatasetSchema, IdsSchema, ProductFactSchema, ProductQuerySchema, SalesContextSchema, queryBranches,
} from "../contracts"
import type { CatalogProvider, ProductFact, ProductQuery, SalesContext } from "../contracts"
import { AiError } from "../errors"
import { withinBudget } from "../commerce-semantics"
import { normalizeText, scopedVariants } from "./fixture-common"

export class FixtureCatalog implements CatalogProvider {
  private readonly dataset

  constructor(fixtures: unknown = rawFixtures) {
    this.dataset = FixtureDatasetSchema.parse(fixtures)
  }

  async search(input: ProductQuery, sales: SalesContext): Promise<ProductFact[]> {
    const query = ProductQuerySchema.parse(input)
    const context = SalesContextSchema.parse(sales)
    if (query.maxBudget && query.maxBudget.currency !== context.currency) {
      throw new AiError("currency_mismatch")
    }
    return this.dataset.products.filter((product) => {
      const variants = scopedVariants(product, context)
      if (!variants.length || (query.productIds.length && !query.productIds.includes(product.productId))) {
        return false
      }
      const text = normalizeText([product.title, ...product.keywords,
        ...Object.values(product.attributes).filter((value) => value !== null)].join(" "))
      if (!queryBranches(query).some((branch) => branch.terms.every((term) => text.includes(normalizeText(term))) &&
        Object.entries(branch.attributes).every(([key, values]) => {
          if (!Object.prototype.hasOwnProperty.call(product.attributes, key)) { return false }
          const value = product.attributes[key]
          return value != null && values.some((candidate) => normalizeText(candidate) === normalizeText(value))
        }))) {
        return false
      }
      const budget = query.maxBudget
      return !budget || variants.some(({ offer }) =>
        withinBudget(offer.amount, query.quantity ?? 1, budget, "unit")
      )
    }).sort((a, b) => a.productId.localeCompare(b.productId)).slice(0, query.limit).map((product) =>
      ProductFactSchema.parse({
        productId: product.productId, title: product.title, attributes: product.attributes,
        evidence: product.evidence, variantIds: scopedVariants(product, context).map((v) => v.variantId),
      })
    )
  }

  async getProducts(ids: string[], context: SalesContext): Promise<ProductFact[]> {
    IdsSchema.parse(ids)
    if (!ids.length) {
      return []
    }
    return this.search({ terms: [], attributes: {}, maxBudget: null, productIds: ids, limit: 20 }, context)
  }
}
