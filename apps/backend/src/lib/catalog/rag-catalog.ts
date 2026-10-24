import { ProductQuerySchema, queryBranches } from "../ai/contracts"
import type { CatalogProvider, ProductFact, ProductQuery, SalesContext } from "../ai/contracts"
import { AiError } from "../ai/errors"
import { readIntent } from "./rag/intent"
import type { Intent } from "./rag/intent"
import { CATEGORY_LABELS } from "./schema"

export type CandidateRetriever = {
  retrieve(query: string, options: { limit: number; filter?: { category?: string; maxPriceUsd?: number } & Intent }): Promise<Array<{ handle: string }>>
}
export type HandleResolver = (handles: string[]) => Promise<Map<string, string>>

const CATEGORIES = new Set<string>(Object.values(CATEGORY_LABELS))
const CANDIDATES = 20
const EXACT = new Set(["category", "size"])

/**
 * Catalog provider for the real catalog: free-text conditions (terms and attribute values) go to semantic retrieval
 * (RAG) for candidate products, then the Medusa catalog filters those candidates by attributes, budget, sales channel and
 * region exactly as before. The agent contract does not change; Medusa stays the authority for every fact it returns.
 */
export class RagCatalog implements CatalogProvider {
  constructor(private readonly medusa: CatalogProvider, private readonly retriever: CandidateRetriever, private readonly resolve: HandleResolver) {}

  async search(input: ProductQuery, sales: SalesContext): Promise<ProductFact[]> {
    const parsed = ProductQuerySchema.safeParse(input)
    if (!parsed.success) { throw new AiError("invalid_input") }
    const query = parsed.data
    if (query.productIds.length) { return this.medusa.search(query, sales) }
    const facts = new Map<string, ProductFact>()
    for (const branch of queryBranches(query)) {
      const text = [...branch.terms, ...Object.entries(branch.attributes).filter(([k]) => !EXACT.has(k)).flatMap(([, v]) => v)].join(" ").trim()
      const category = branch.attributes.category?.length === 1 && CATEGORIES.has(branch.attributes.category[0]) ? branch.attributes.category[0] : undefined
      if (!text && !category) { continue }
      const budget = query.maxBudget && query.maxBudget.currency === "USD" && query.maxBudget.scope !== "total" ? Number(query.maxBudget.amount) : undefined
      // Gender and dress-or-skirt words are hard constraints, so they filter candidates instead of only ranking them.
      const hits = await this.retriever.retrieve(text || category!, { limit: CANDIDATES, filter: { category, maxPriceUsd: budget, ...readIntent(text) } })
      const ids = await this.resolve(hits.map((h) => h.handle))
      const ranked = hits.map((h) => ids.get(h.handle)).filter((id): id is string => Boolean(id))
      if (!ranked.length) { continue }
      // Medusa re-checks category, size, budget, channel and region; free text is what retrieval already matched.
      // Colour and material are English in the source data, so only category and size are filtered exactly; the rest
      // is part of the semantic query above.
      const exact = Object.fromEntries(Object.entries(branch.attributes).filter(([k]) => EXACT.has(k)))
      const found = await this.medusa.search({ ...query, terms: [], alternatives: undefined, attributes: exact,
        productIds: [...new Set(ranked)].slice(0, CANDIDATES), limit: 20 }, sales)
      const byId = new Map(found.map((f) => [f.productId, f]))
      for (const id of ranked) { const f = byId.get(id); if (f && !facts.has(id)) { facts.set(id, f) } }
    }
    return [...facts.values()].slice(0, query.limit)
  }

  getProducts(ids: string[], sales: SalesContext): Promise<ProductFact[]> { return this.medusa.getProducts(ids, sales) }
}
