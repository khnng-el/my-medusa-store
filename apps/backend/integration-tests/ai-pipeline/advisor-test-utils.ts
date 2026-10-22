import type { ProductTaskResult } from "../../src/lib/ai/agent-contracts"
import type { PolicyPassage } from "../../src/lib/ai/contracts"

// Scripted selections are contract fixtures, never a model quality or ranking verdict.
export function scriptedAdvice(evidence: ProductTaskResult, passages: PolicyPassage[] = [], mode = "recommend") {
  const products = evidence.facts.flatMap((fact) => {
    const quote = evidence.quotes.find((quote) => quote.productId === fact.productId)
    return quote ? [{ productId: fact.productId, variantId: quote.variantId, factRef: fact.evidence, quoteRef: quote.evidence }] : []
  })
  return { version: "advisor-evidence-v1", mode, status: products.length ? "selected" : evidence.facts.length ? "insufficient" : "no-match",
    products, policy: { version: "support-evidence-v1", status: passages.length ? "supported" : "insufficient",
      claims: passages.map((passage) => ({ text: passage.text,
        citation: { passageId: passage.passageId, sourceId: passage.sourceId, version: passage.version } })) } }
}
