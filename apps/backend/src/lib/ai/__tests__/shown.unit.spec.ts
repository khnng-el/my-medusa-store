import { ConversationStateSchema } from "../contracts"
import { shownFrom } from "../shown"

const evidence = { sourceId: "s", version: "v", observedAt: "2026-10-25T00:00:00Z", demo: false }
const quote = (productId: string, variantId: string, amount: string | null, currency = "USD") =>
  ({ productId, variantId, amount, currency, quantity: 1, availability: "available" as const, evidence })

describe("products recorded as shown (from the verified answer and lease quotes)", () => {
  it("keeps reply order and the lowest verified price in the store currency", () => {
    const quotes = [quote("p1", "v1", "24.08"), quote("p1", "v2", "19.5"), quote("p2", "v3", null), quote("p3", "v4", "9", "VND")]
    expect(shownFrom({ productIds: ["p2", "p1", "p3"] }, quotes, "USD")).toEqual([
      { productId: "p2", amount: null, currency: "USD" },
      { productId: "p1", amount: "19.5", currency: "USD" },
      { productId: "p3", amount: null, currency: "USD" },
    ])
  })
  it("leaves the saved list alone for answers without products and fits the state schema", () => {
    expect(shownFrom({ productIds: [] }, [], "USD")).toBeUndefined()
    const shown = shownFrom({ productIds: Array.from({ length: 12 }, (_, i) => `p${i}`) }, [], "USD")!
    expect(shown).toHaveLength(10)
    expect(ConversationStateSchema.safeParse({ conditions: null, history: [], shown }).success).toBe(true)
    expect(ConversationStateSchema.safeParse({ conditions: null, history: [] }).success).toBe(true)
    expect(ConversationStateSchema.safeParse({ conditions: null, history: [], shown: [{ productId: "p", amount: "x", currency: "USD" }] }).success).toBe(false)
  })
})
