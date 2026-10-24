import { displayOf, presentationQuery, projectPresentation } from "../presentation"
import type { ProductFact, VariantQuote, PolicyPassage } from "../contracts"
const evidence = { sourceId: "source", version: "v1", observedAt: "2026-10-13T00:00:00Z", demo: true }
const fact: ProductFact = {
  productId: "p1",
  title: "<script>bad()</script>",
  variantIds: ["v1"],
  attributes: {},
  evidence,
}
const quote: VariantQuote = {
  productId: "p1",
  variantId: "v1",
  amount: null,
  currency: "VND",
  quantity: 2,
  availability: "unknown",
  evidence,
}
const passage: PolicyPassage = {
  sourceId: "returns",
  version: "v1",
  passageId: "passage",
  text: "javascript:alert(1)",
  demo: true,
}
const answer = {
  reply: "model prose",
  productIds: ["p1", "foreign"],
  citations: [{ sourceId: "returns", version: "v1", passageId: "passage" }],
}
describe("current presentation boundary", () => {
  it("projects current scoped facts without inventing null prices or stock", () => {
    const result = projectPresentation(answer, [fact], [quote], [passage])
    expect(result.cards).toEqual([
      {
        productId: "p1",
        title: fact.title,
        demo: true,
        handle: null,
        thumbnail: null,
        quotes: [
          {
            variantId: "v1",
            label: null,
            amount: null,
            currency: "VND",
            quantity: 2,
            availability: "unknown",
            observedAt: evidence.observedAt,
          },
        ],
      },
    ])
    expect(result.missingProducts).toBe(1)
    expect(result.sources).toEqual([passage])
    expect(JSON.stringify(result)).not.toContain("model prose")
  })
  it("does not display another parent quote or a citation with stale version", () => {
    const result = projectPresentation(
      answer,
      [fact],
      [{ ...quote, productId: "other" }],
      [{ ...passage, version: "v2" }],
    )
    expect(result.cards[0].quotes).toEqual([])
    expect(result.sources).toEqual([])
    expect(result.missingSources).toBe(1)
  })
  it("caps variant cards at20 and marks omitted offers", () => {
    const facts = Array.from({ length: 2 }, (_, i) => ({
      ...fact,
      productId: `p${i}`,
      variantIds: Array.from({ length: 20 }, (_, j) => `v${i}_${j}`),
    }))
    const quotes = facts.flatMap((f) =>
      f.variantIds.map((variantId) => ({ ...quote, productId: f.productId, variantId })),
    )
    const result = projectPresentation({ ...answer, productIds: ["p0", "p1"] }, facts, quotes, [])
    expect(result.cards.flatMap((c) => c.quotes)).toHaveLength(20)
    expect(result.truncated).toBe(true)
  })
})

describe("presentation re-read query", () => {
  const conditions = { terms: ["chân váy", "công sở"], attributes: { color: ["đen"], size: ["28"] }, maxBudget: null,
    productIds: [], limit: 5, alternatives: [{ terms: ["đầm"], attributes: {} }] }
  it("keeps the literal word check for the plain Medusa catalog", () => {
    expect(presentationQuery(conditions, ["p1"], false)).toEqual({ ...conditions, productIds: ["p1"], limit: 10 })
  })
  it("drops words matched by meaning under RAG but keeps attributes and budget", () => {
    expect(presentationQuery(conditions, ["p1"], true)).toEqual({ terms: [], attributes: { color: ["đen"], size: ["28"] },
      maxBudget: null, productIds: ["p1"], limit: 10 })
    expect(presentationQuery(null, ["p1"], true)).toEqual({ terms: [], attributes: {}, maxBudget: null, productIds: ["p1"], limit: 10 })
  })
})

describe("card display (link, image, size label)", () => {
  it("keeps only a slug handle, an http(s) image and short labels, preferring the Size option", () => {
    const display = displayOf([
      { id: "p1", handle: "p-fpi017172", thumbnail: "http://localhost:9000/static/catalog/17172.jpg",
        variants: [{ id: "v1", title: "Default", options: [{ value: "M", option: { title: "Size" } }] }, { id: "v2", title: "L" }] },
      { id: "p2", handle: "../admin", thumbnail: "javascript:alert(1)", variants: [{ id: "v3", title: "x".repeat(41) }] },
      { id: "p3", handle: null, thumbnail: "data:image/png;base64,AAAA", variants: null },
    ])
    expect(display.get("p1")).toEqual({ handle: "p-fpi017172", thumbnail: "http://localhost:9000/static/catalog/17172.jpg",
      labels: { v1: "M", v2: "L" } })
    expect(display.get("p2")).toEqual({ handle: null, thumbnail: null, labels: {} })
    expect(display.get("p3")).toEqual({ handle: null, thumbnail: null, labels: {} })
  })
  it("attaches the display to the projected card and its quotes", () => {
    const display = displayOf([{ id: "p1", handle: "ao-so-mi", thumbnail: "https://cdn.example/a.jpg",
      variants: [{ id: "v1", options: [{ value: "M", option: { title: "Size" } }] }] }])
    const [card] = projectPresentation(answer, [fact], [quote], [passage], display).cards
    expect(card).toMatchObject({ handle: "ao-so-mi", thumbnail: "https://cdn.example/a.jpg", quotes: [{ variantId: "v1", label: "M" }] })
  })
})
