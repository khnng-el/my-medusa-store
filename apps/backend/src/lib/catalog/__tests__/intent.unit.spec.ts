import { forNewKind, keepShopperWords } from "../rag/intent"

// Rule cases live in ai-evals/cases/vi-intent-parity-v1.json (intent-parity.unit.spec.ts), shared with Python; this file
// only checks that unchanged input comes back as the same object, which the shared cases cannot express.
describe("unchanged input is returned as is", () => {
  const q = (...terms: string[]) => ({ terms, limit: 5 })
  it("keepShopperWords returns the same conditions when nothing is added", () => {
    for (const [conditions, message] of [[q("áo sơ mi nam"), "áo sơ mi nam"], [q("áo thun"), "áo cho mùa hè"],
      [q("a", "b", "c", "d", "e", "f", "g", "h"), "cho nam"]] as const) {
      expect(keepShopperWords(conditions, message)).toBe(conditions)
    }
  })
  it("forNewKind returns the same conditions without a kind change, and null for no conditions", () => {
    const before = { terms: ["đầm"], attributes: {}, productIds: [], limit: 5 }
    expect(forNewKind(before, "đầm này còn size L không")).toBe(before)
    expect(forNewKind(null, "áo thun")).toBeNull()
  })
})
