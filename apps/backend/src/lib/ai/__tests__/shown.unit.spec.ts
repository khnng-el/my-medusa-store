import { ConversationStateSchema } from "../contracts"
import { shownFrom, traitsOf } from "../shown"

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

describe("traits of shown products (for similar items and outfits)", () => {
  it("reads the sub category, audience collection and colour, leaving out what is unknown or unsafe", () => {
    const traits = traitsOf([
      { id: "p1", metadata: { ai_attributes: { color: "xanh navy" } }, collection: { handle: "nam" },
        categories: [{ handle: "ao", parent_category_id: null }, { handle: "ao-so-mi", parent_category_id: "pcat_ao" }] },
      { id: "p2", metadata: null, collection: null, categories: [{ handle: "../x", parent_category_id: "pcat" }] },
    ])
    expect(traits.get("p1")).toEqual({ kind: "ao-so-mi", audience: "nam", color: "xanh navy" })
    expect(traits.get("p2")).toEqual({})
    const shown = shownFrom({ productIds: ["p1", "p2"] }, [], "USD", traits)!
    expect(shown[0]).toEqual({ productId: "p1", amount: null, currency: "USD", kind: "ao-so-mi", audience: "nam", color: "xanh navy" })
    expect(Object.keys(shown[1])).toEqual(["productId", "amount", "currency"])
    expect(ConversationStateSchema.safeParse({ conditions: null, history: [], shown }).success).toBe(true)
  })
})

