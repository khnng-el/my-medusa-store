import type { PolicyPassage, ProductQuery, SalesContext } from "./contracts"
import type { ProductTaskResult } from "./agent-contracts"
import { ADVISOR_EVIDENCE_VERSION, eligible, prepareAdvisorEvidence, renderAdvisorEvidence } from "./advisor-grounding"
import { SUPPORT_EVIDENCE_VERSION } from "./policy-grounding"

export const NO_ADVISOR_COMPOSER_VERSION = "no-advisor-composer-v1"

// Several explicit product ids mean a comparison; anything else is a recommendation.
export function chooseMode(conditions: Pick<ProductQuery, "productIds">): "recommend" | "compare" {
  return conditions.productIds.length > 1 ? "compare" : "recommend"
}

// Replaces the Advisor model call with a deterministic decision, then reuses the Advisor's own renderer so
// every reply still passes the same evidence/eligibility checks. Selection: eligible products in Product's
// evidence order, first eligible quote per product, at most `limit`. Policy: retrieved passages are attached
// as `partial` coverage, never `supported`, because no agent judged whether they answer the question.
export function composeWithoutAdvisor(
  evidence: ProductTaskResult, conditions: ProductQuery, sales: SalesContext,
  passages: PolicyPassage[], policyRequested: boolean,
) {
  const prepared = prepareAdvisorEvidence(evidence, conditions, sales, passages)
  const products: Array<{ productId: string; variantId: string; factRef: typeof evidence.facts[number]["evidence"]; quoteRef: typeof evidence.quotes[number]["evidence"] }> = []
  for (const fact of prepared.evidence.facts) {
    if (products.length >= conditions.limit) { break }
    const quote = prepared.evidence.quotes.find((candidate) => candidate.productId === fact.productId &&
      fact.variantIds.includes(candidate.variantId) && eligible(fact, candidate, conditions))
    if (quote) {
      products.push({ productId: fact.productId, variantId: quote.variantId, factRef: fact.evidence, quoteRef: quote.evidence })
    }
  }
  const status = products.length ? "selected" : prepared.evidence.quotes.length ? "no-match" : "insufficient"
  const claims = policyRequested ? prepared.passages.map((passage) => ({ text: passage.text,
    citation: { passageId: passage.passageId, sourceId: passage.sourceId, version: passage.version } })) : []
  return renderAdvisorEvidence({
    version: ADVISOR_EVIDENCE_VERSION, mode: chooseMode(conditions), status, products,
    policy: { version: SUPPORT_EVIDENCE_VERSION, status: claims.length ? "partial" : "insufficient", claims },
  }, prepared, policyRequested)
}
