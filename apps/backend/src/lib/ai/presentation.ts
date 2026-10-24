import type { AssistantAnswer, ProductFact, ProductQuery, VariantQuote, PolicyPassage } from "./contracts"

/**
 * Query that re-reads the answer's products for the cards. With the RAG catalog the turn matched words by meaning
 * (Vietnamese words, English descriptions), so the literal word check is dropped; attributes, budget, channel and region
 * are still checked against live Medusa data.
 */
export function presentationQuery(conditions: ProductQuery | null | undefined, productIds: string[], rag: boolean): ProductQuery {
  const base = conditions ?? { terms: [], attributes: {}, maxBudget: null, productIds: [], limit: 10 }
  const { alternatives, ...rest } = base
  return { ...(rag ? { ...rest, terms: [] } : { ...rest, ...(alternatives ? { alternatives } : {}) }), productIds, limit: 10 }
}
/** Shop display for a card: product page handle, image and a size label per variant (all optional). */
export type CardDisplay = { handle: string | null; thumbnail: string | null; labels: Record<string, string> }
type DisplayProduct = { id: string; handle?: string | null; thumbnail?: string | null
  variants?: Array<{ id: string; title?: string | null; options?: Array<{ value?: string | null; option?: { title?: string | null } | null }> | null }> | null }

const HANDLE = /^[a-z0-9][a-z0-9-]{0,199}$/

/** Keeps only safe display values: a slug handle, an http(s) image URL and short variant labels ("Size" option first). */
export function displayOf(products: DisplayProduct[]): Map<string, CardDisplay> {
  const safeUrl = (value: unknown) => {
    if (typeof value !== "string" || value.length > 500) { return null }
    try { return ["http:", "https:"].includes(new URL(value).protocol) ? value : null } catch { return null }
  }
  return new Map(products.map((p) => [p.id, {
    handle: typeof p.handle === "string" && HANDLE.test(p.handle) ? p.handle : null,
    thumbnail: safeUrl(p.thumbnail),
    labels: Object.fromEntries((p.variants ?? []).flatMap((v) => {
      const size = v.options?.find((o) => o.option?.title?.toLowerCase() === "size")?.value
      const label = (size ?? v.title ?? "").trim()
      return label && label.length <= 40 ? [[v.id, label]] : []
    })),
  }]))
}

export function projectPresentation(
  answer: Pick<AssistantAnswer, "productIds" | "citations">,
  facts: ProductFact[],
  quotes: VariantQuote[],
  passages: PolicyPassage[],
  display: ReadonlyMap<string, CardDisplay> = new Map(),
) {
  let remaining = 20
  const cards = answer.productIds.flatMap((productId) => {
    const fact = facts.find((f) => f.productId === productId)
    if (!fact) return []
    const selected = quotes
      .filter((q) => q.productId === fact.productId && fact.variantIds.includes(q.variantId))
      .slice(0, remaining)
    remaining -= selected.length
    const shown = display.get(productId)
    return [
      {
        productId,
        title: fact.title,
        demo: fact.evidence.demo,
        handle: shown?.handle ?? null,
        thumbnail: shown?.thumbnail ?? null,
        quotes: selected.map((q) => ({
          variantId: q.variantId,
          label: shown?.labels[q.variantId] ?? null,
          amount: q.amount,
          currency: q.currency,
          quantity: q.quantity,
          availability: q.availability,
          observedAt: q.evidence.observedAt,
        })),
      },
    ]
  })
  const sources = answer.citations.flatMap((c) => {
    const p = passages.find((p) => p.sourceId === c.sourceId && p.version === c.version && p.passageId === c.passageId)
    return p ? [{ sourceId: p.sourceId, version: p.version, passageId: p.passageId, text: p.text, demo: p.demo }] : []
  })
  return {
    cards,
    sources,
    missingProducts: answer.productIds.length - cards.length,
    missingSources: answer.citations.length - sources.length,
    truncated: facts.reduce((n, f) => n + f.variantIds.length, 0) > 20,
  }
}
