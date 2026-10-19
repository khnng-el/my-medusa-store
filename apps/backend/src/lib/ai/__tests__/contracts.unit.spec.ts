import {
  ChatResultSchema,
  FixtureDatasetSchema,
  ProductFactSchema,
  ProductQuerySchema,
  SalesContextSchema,
  VariantQuoteSchema,
} from "../contracts"
import { compareAmounts, multiplyAmount } from "../money"

const evidence = {
  sourceId: "fixture-catalog",
  version: "p01-fixtures-v1",
  observedAt: "2026-10-05T00:00:00.000Z",
  demo: true,
}
const context = {
  regionId: "fixture-region",
  salesChannelId: "fixture-channel",
  currency: "USD",
}
const query = {
  terms: [], attributes: {}, maxBudget: null, productIds: [], limit: 10,
}

describe("AI contracts and exact money", () => {
  it.each(["-1", "NaN", "Infinity", "1e2", "1.00001", "999999999999999999999"])(
    "rejects invalid monetary budget %s before tool execution",
    (amount) => {
      expect(ProductQuerySchema.safeParse({
        ...query, maxBudget: { amount, currency: "USD" },
      }).success).toBe(false)
    }
  )

  it("bounds tool inputs and rejects duplicate IDs and unknown fields", () => {
    for (const input of [
      { ...query, limit: 0 }, { ...query, limit: 21 },
      { ...query, productIds: ["p1", "p1"] },
      { ...query, terms: ["x".repeat(129)] },
      { ...query, attributes: { size: [] } },
      { ...query, unsafeUrl: "https://example.com" },
    ]) {
      expect(ProductQuerySchema.safeParse(input).success).toBe(false)
    }
    expect(SalesContextSchema.safeParse({ ...context, currency: "usd" }).success).toBe(false)
  })

  it("keeps unknown attributes, prices and stock explicit", () => {
    const fact = ProductFactSchema.parse({
      productId: "p1", variantIds: ["v1"], title: "Áo thử nghiệm",
      attributes: { material: null, fit: "regular" }, evidence,
    })
    expect(fact.attributes.material).toBeNull()
    const quote = VariantQuoteSchema.parse({
      productId: "p1", variantId: "v1", amount: null, currency: "USD",
      quantity: 1, availability: "unknown", evidence,
    })
    expect(quote.amount).toBeNull()
    expect(quote.availability).toBe("unknown")
    expect(VariantQuoteSchema.safeParse({ ...quote, quantity: 0 }).success).toBe(false)
    expect(VariantQuoteSchema.safeParse({ ...quote, quantity: 1.5 }).success).toBe(false)
    expect(ProductFactSchema.safeParse({ ...fact, evidence: undefined }).success).toBe(false)
  })

  it("rejects colliding product or variant IDs across fixture records", () => {
    const product = {
      productId: "p1", title: "Áo", attributes: {}, keywords: [], evidence,
      variants: [{ variantId: "v1", offers: [{ context, amount: "0.10", stock: null, evidence }] }],
    }
    expect(FixtureDatasetSchema.safeParse({ version: evidence.version, products: [product] }).success).toBe(true)
    expect(FixtureDatasetSchema.safeParse({ version: evidence.version, products: [product, product] }).success).toBe(false)
    expect(FixtureDatasetSchema.safeParse({
      version: evidence.version, products: [product, { ...product, productId: "p2" }],
    }).success).toBe(false)
    expect(FixtureDatasetSchema.safeParse({
      version: evidence.version, products: [{ ...product, evidence: { ...evidence, demo: false } }],
    }).success).toBe(false)
  })

  it("compares and multiplies decimal amounts without rounding through floating point", () => {
    expect(compareAmounts("29.99", "30.00")).toBe(-1)
    expect(compareAmounts("30.0000", "30")).toBe(0)
    expect(compareAmounts("30.01", "30.00")).toBe(1)
    expect(multiplyAmount("0.10", 3)).toBe("0.30")
    expect(multiplyAmount("19.99", 7)).toBe("139.93")
  })

  it("requires result provenance and honest unknown usage/cost", () => {
    const result = {
      reply: "Chưa có giá đã xác minh.", productIds: [], citations: [],
      nextState: { conditions: null, history: [] }, traceId: "trace-1",
      usage: { inputTokens: null, outputTokens: null, modelCalls: 0, toolCalls: 0,
        retries: 0, totalMs: 0, costUsd: null },
    }
    expect(ChatResultSchema.parse(result).usage.costUsd).toBeNull()
    expect(ChatResultSchema.safeParse({ ...result, productIds: ["p1", "p1"] }).success).toBe(false)
    expect(ChatResultSchema.safeParse({ ...result, citations: [{ passageId: "a" }] }).success).toBe(false)
  })
})
