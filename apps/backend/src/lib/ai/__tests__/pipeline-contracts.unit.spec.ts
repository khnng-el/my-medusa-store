import { HandoffSchema, createHandoff, emptyEvidence, receiveHandoff } from "../handoff"
import type { CoordinatorPlan } from "../agent-contracts"
import { context, query } from "./agent-test-utils"
import policies from "../fixtures/policies.json"

const plan: CoordinatorPlan = { branch: "product", conditions: query, quantity: 1,
  policyQuery: null, clarification: null }

async function productHandoff() {
  const ctx = context()
  const facts = await ctx.catalog.search(query, ctx.sales)
  const quotes = await ctx.commerce.quote(["fixture-variant-001-a"], ctx.sales, 1)
  const envelope = createHandoff("product", "advisor", plan, { facts, quotes, passages: [] }, ctx)
  return { ctx, envelope }
}

describe("versioned in-process handoff boundaries", () => {
  it("accepts actual fixture evidence and preserves unknown price/stock", async () => {
    const { ctx, envelope } = await productHandoff()
    expect(receiveHandoff(envelope, "product", "advisor", plan, ctx)).toEqual(envelope)
    const unknownFacts = await ctx.catalog.getProducts(["fixture-product-003", "fixture-product-004"], ctx.sales)
    const unknownQuotes = await ctx.commerce.quote(["fixture-variant-003-a", "fixture-variant-004-a"], ctx.sales, 1)
    const unknownPlan = { ...plan, conditions: { ...query, terms: [], attributes: {}, maxBudget: null,
      productIds: ["fixture-product-003", "fixture-product-004"] } }
    const received = createHandoff("product", "advisor", unknownPlan,
      { facts: unknownFacts, quotes: unknownQuotes, passages: [] }, ctx)
    expect(received.evidence.quotes.map((quote) => [quote.amount, quote.availability]))
      .toEqual([["18.00", "unknown"], [null, "available"]])
  })

  it.each([
    { capability: "private" }, { headers: { authorization: "private" } },
    { version: "ai-handoff-v0" }, { semanticVersion: "commerce-semantics-v1" },
    { status: "empty" }, { status: "error", errorCode: "invalid_output" },
    { errorCode: "raw upstream secret" }, { recipient: "support" },
    { parentTaskId: "foreign_task" },
  ])("rejects invalid version/role/status or secret-bearing extra fields: %j", async (patch) => {
    const { ctx, envelope } = await productHandoff()
    expect(() => receiveHandoff({ ...envelope, ...patch }, "product", "advisor", plan, ctx)).toThrow("invalid_output")
  })

  it.each(["trace", "scope", "deadline", "budget", "plan"])("rejects a foreign %s boundary", async (boundary) => {
    const { ctx, envelope } = await productHandoff()
    const changed = structuredClone(envelope)
    if (boundary === "trace") { changed.traceId = "other_trace" }
    if (boundary === "scope") { changed.sales.salesChannelId = "other_channel" }
    if (boundary === "deadline") { changed.deadlineAt += 1000 }
    if (boundary === "budget") { changed.budgetRef = "other_budget" }
    if (boundary === "plan") { changed.plan.conditions!.terms = ["different"] }
    expect(() => receiveHandoff(changed, "product", "advisor", plan, ctx)).toThrow("invalid_output")
  })

  it.each(["provenance", "quantity", "currency", "variant", "duplicate"])("rejects bad %s evidence", async (kind) => {
    const { ctx, envelope } = await productHandoff()
    const changed = structuredClone(envelope)
    if (kind === "provenance") { delete (changed.evidence.facts[0] as Partial<typeof changed.evidence.facts[0]>).evidence }
    if (kind === "quantity") { changed.evidence.quotes[0].quantity = 2 }
    if (kind === "currency") { changed.evidence.quotes[0].currency = "EUR" }
    if (kind === "variant") { changed.evidence.quotes[0].variantId = "foreign_variant" }
    if (kind === "duplicate") { changed.evidence.quotes.push(changed.evidence.quotes[0]) }
    expect(() => receiveHandoff(changed, "product", "advisor", plan, ctx)).toThrow("invalid_output")
  })

  it("distinguishes empty evidence from a sanitized branch error", () => {
    const ctx = context()
    expect(createHandoff("product", "advisor", plan, emptyEvidence(), ctx).status).toBe("empty")
    const error = createHandoff("product", "advisor", plan, emptyEvidence(), ctx, "upstream")
    expect(error).toMatchObject({ status: "error", errorCode: "upstream", evidence: emptyEvidence() })
    expect(HandoffSchema.safeParse({ ...error, errorCode: null }).success).toBe(false)
  })

  it("denies dispatch edges inconsistent with the Coordinator branch", () => {
    const ctx = context()
    expect(() => createHandoff("coordinator", "support", plan, emptyEvidence(), ctx)).toThrow("invalid_output")
    expect(() => createHandoff("support", "advisor", plan, emptyEvidence(), ctx)).toThrow("invalid_output")
    expect(() => createHandoff("advisor", "product", plan, emptyEvidence(), ctx)).toThrow("invalid_output")
    const invalid = { ...plan, branch: "product", conditions: null } as CoordinatorPlan
    expect(() => createHandoff("coordinator", "product", invalid, emptyEvidence(), ctx)).toThrow("invalid_output")
  })

  it("does not transfer policy evidence through the Product role", async () => {
    const { ctx, envelope } = await productHandoff()
    expect(() => createHandoff("product", "advisor", plan,
      { ...envelope.evidence, passages: [policies.passages[0]] }, ctx)).toThrow("invalid_output")
  })

  it("rejects conflicting provenance versions for the same catalog source", async () => {
    const { ctx, envelope } = await productHandoff()
    envelope.evidence.quotes[0].evidence.version = "foreign-version"
    expect(() => receiveHandoff(envelope, "product", "advisor", plan, ctx)).toThrow("invalid_output")
  })
})
