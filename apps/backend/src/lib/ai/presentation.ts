import type { AssistantAnswer, ProductFact, VariantQuote, PolicyPassage } from "./contracts"
export function projectPresentation(
  answer: Pick<AssistantAnswer, "productIds" | "citations">,
  facts: ProductFact[],
  quotes: VariantQuote[],
  passages: PolicyPassage[],
) {
  let remaining = 20
  const cards = answer.productIds.flatMap((productId) => {
    const fact = facts.find((f) => f.productId === productId)
    if (!fact) return []
    const selected = quotes
      .filter((q) => q.productId === fact.productId && fact.variantIds.includes(q.variantId))
      .slice(0, remaining)
    remaining -= selected.length
    return [
      {
        productId,
        title: fact.title,
        demo: fact.evidence.demo,
        quotes: selected.map((q) => ({
          variantId: q.variantId,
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
