import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { prepareAdvisorEvidence, renderAdvisorEvidence } from "../lib/ai/advisor-grounding"
import { renderSupportEvidence } from "../lib/ai/policy-grounding"
import type { ProductTaskResult } from "../lib/ai/agent-contracts"
import type { ProductQuery, SalesContext, PolicyPassage } from "../lib/ai/contracts"
import { AiError } from "../lib/ai/errors"

// Hand-authored development probes only. This exporter never reads evaluation splits or env files.
const root = resolve(__dirname, "../../../..")
const ref = { sourceId: "catalog", version: "v1", observedAt: "2026-10-07T00:00:00Z", demo: true }
const evidence: ProductTaskResult = {
  facts: [{ productId: "p1", variantIds: ["v1"], title: "Áo cotton", attributes: { size: "M", color: null }, evidence: ref }],
  quotes: [{ productId: "p1", variantId: "v1", amount: "500000", currency: "VND", quantity: 2,
    availability: "unknown", evidence: { ...ref, sourceId: "commerce" } }],
}
const conditions: ProductQuery = { terms: ["ao"], attributes: { size: ["M"], color: ["đỏ"] }, quantity: 2,
  maxBudget: { amount: "500000", currency: "VND", scope: "total", operator: "lte" }, productIds: [], limit: 5 }
const sales: SalesContext = { regionId: "reg1", salesChannelId: "sc1", currency: "VND" }
const insufficient = { version: "support-evidence-v1", status: "insufficient", claims: [] }
const selection = { productId: "p1", variantId: "v1", factRef: ref, quoteRef: evidence.quotes[0].evidence }
const decision = { version: "advisor-evidence-v1", mode: "recommend", status: "selected", products: [selection], policy: insufficient }
const passages: PolicyPassage[] = [{ sourceId: "policy", version: "v1", passageId: "returns", text: "Đổi trả trong 14 ngày, hàng chưa dùng và còn nhãn.", demo: true }]
const claim = { text: passages[0].text, citation: { sourceId: "policy", version: "v1", passageId: "returns" } }
type AdviceInput = { evidence: ProductTaskResult; conditions: ProductQuery; sales: SalesContext; decision: unknown; passages: PolicyPassage[]; policyRequested: boolean }
const base: AdviceInput = { evidence, conditions, sales, decision, passages: [], policyRequested: false }
const cases: Record<string, unknown>[] = []
function expected(work: () => unknown) {
  try { return work() }
  catch (error) { if (error instanceof AiError) { return { errorCode: error.code } } throw error }
}
function advisor(id: string, overrides: Partial<AdviceInput> = {}) {
  const input = structuredClone({ ...base, ...overrides })
  cases.push({ id, kind: "advisor", ...input, expected: expected(() => renderAdvisorEvidence(input.decision,
    prepareAdvisorEvidence(input.evidence, input.conditions, input.sales, input.passages), input.policyRequested)) })
}
function support(id: string, value: unknown, sources: PolicyPassage[] = passages) {
  cases.push({ id, kind: "support", decision: value, passages: sources, expected: expected(() => renderSupportEvidence(value, sources)) })
}
advisor("quantity-unknown-attrs")
advisor("compare", { decision: { ...decision, mode: "compare" } })
advisor("free-prose-denied", { decision: { reply: "Chống nước", productIds: ["p1"], citations: [] } })
advisor("forged-attribute-denied", { decision: { ...decision, attributes: { waterproof: true } } })
advisor("old-ref-denied", { decision: { ...decision, products: [{ ...selection, quoteRef: { ...selection.quoteRef, version: "old" } }] } })
advisor("old-observed-at-denied", { decision: { ...decision, products: [{ ...selection, factRef: { ...ref, observedAt: "2026-10-06T00:00:00Z" } }] } })
advisor("duplicate-selection-denied", { decision: { ...decision, products: [selection, selection] } })
advisor("false-no-match-denied", { decision: { ...decision, status: "no-match", products: [] } })
advisor("insufficient", { decision: { ...decision, status: "insufficient", products: [] } })
advisor("true-no-match", { evidence: { facts: [], quotes: [] }, decision: { ...decision, status: "no-match", products: [] } })
advisor("strict-budget-denied", { conditions: { ...conditions, maxBudget: { ...conditions.maxBudget!, operator: "lt" } } })
advisor("unit-budget", { conditions: { ...conditions, maxBudget: { amount: "250000", currency: "VND", scope: "unit", operator: "lte" } } })
advisor("attribute-mismatch-denied", { conditions: { ...conditions, attributes: { size: ["L"] } } })
advisor("zero-price", { evidence: { ...evidence, quotes: [{ ...evidence.quotes[0], amount: "0" }] } })
advisor("unknown-price", { evidence: { ...evidence, quotes: [{ ...evidence.quotes[0], amount: null }] }, conditions: { ...conditions, maxBudget: null } })
advisor("unknown-price-budget-denied", { evidence: { ...evidence, quotes: [{ ...evidence.quotes[0], amount: null }] } })
advisor("unavailable", { evidence: { ...evidence, quotes: [{ ...evidence.quotes[0], availability: "unavailable" }] } })
advisor("bad-quantity", { evidence: { ...evidence, quotes: [{ ...evidence.quotes[0], quantity: 1 }] } })
advisor("bad-currency", { sales: { ...sales, currency: "USD" } })
advisor("combined-supported", { passages, policyRequested: true, decision: { ...decision, policy: { ...insufficient, status: "supported", claims: [claim] } } })
advisor("combined-partial", { passages, policyRequested: true, decision: { ...decision, policy: { ...insufficient, status: "partial", claims: [claim] } } })
advisor("combined-insufficient-with-source", { passages, policyRequested: true })
advisor("unsolicited-policy-denied", { passages, decision: { ...decision, policy: { ...insufficient, status: "supported", claims: [claim] } } })
advisor("utf16-overflow", { evidence: { ...evidence, facts: [{ ...evidence.facts[0], attributes: Object.fromEntries(Array.from({ length: 16 }, (_, i) => ["key" + i, "😀".repeat(64)])) }] }, passages: [{ ...passages[0], text: "😀".repeat(750) }], policyRequested: true, decision: { ...decision, policy: { ...insufficient, status: "supported", claims: [{ ...claim, text: "😀".repeat(750) }] } } })
support("support-supported", { ...insufficient, status: "supported", claims: [claim] })
support("support-partial", { ...insufficient, status: "partial", claims: [claim] })
support("support-insufficient", insufficient)
support("support-invented-days-denied", { ...insufficient, status: "supported", claims: [{ ...claim, text: "Đổi trả trong 30 ngày." }] })
support("support-truncated-condition-denied", { ...insufficient, status: "supported", claims: [{ ...claim, text: "Đổi trả trong 14 ngày" }] })
support("support-old-citation-denied", { ...insufficient, status: "supported", claims: [{ ...claim, citation: { ...claim.citation, version: "old" } }] })
support("support-duplicate-denied", { ...insufficient, status: "supported", claims: [claim, claim] })
support("support-source-conflict-denied", insufficient, [...passages, { ...passages[0], passageId: "returns2", version: "v2" }])
const names = ["advisor-grounding.ts", "policy-grounding.ts", "contracts.ts", "commerce-semantics.ts", "money.ts"]
const sourceHashes = Object.fromEntries(names.map((name) => [name, createHash("sha256").update(readFileSync(resolve(__dirname, "../lib/ai", name))).digest("hex")]))
const target = resolve(root, "apps/ai-service/tests/fixtures/grounding-golden.json")
mkdirSync(dirname(target), { recursive: true })
writeFileSync(target, JSON.stringify({ version: "python-grounding-parity-v1", level: "pure-typescript-development-oracle",
  heldOutRead: false, llmApiCalls: 0, sourceHashes, cases }, null, 2) + "\n")
console.log(JSON.stringify({ target: "apps/ai-service/tests/fixtures/grounding-golden.json", cases: cases.length, sourceHashes, heldOutRead: false }))
