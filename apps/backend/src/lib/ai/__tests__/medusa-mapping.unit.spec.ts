const mapping = () => require("../adapters/medusa-common")
const sales = { regionId: "reg_test", salesChannelId: "sc_test", currency: "USD" }
const price = (value: string | number, currency = "usd") => ({
  calculated_amount: Number(value), raw_calculated_amount: { value: String(value) },
  currency_code: currency, is_calculated_price_tax_inclusive: false,
})
const product = {
  id: "prod_test", title: "Áo thử nghiệm", metadata: {
    ai_source: "ai-smoke-fixture", ai_attributes: { material: "Cotton" }, secret_note: "never expose",
  },
  variants: [
    { id: "variant_m", options: [{ value: "M", option: { title: "Size" } }, { value: "Đỏ", option: { title: "Color" } }] },
    { id: "variant_l", options: [{ value: "L", option: { title: "Size" } }, { value: "Xanh", option: { title: "Color" } }] },
  ],
}

describe("Medusa adapter mappings", () => {
  it.each([["12.34", "USD", "12.34"], ["250000", "VND", "250000"], ["1.23e2", "USD", "123"],
    ["0", "USD", "0"], ["0.0001", "KWD", "0.0001"]])(
    "preserves major-unit raw price %s in %s without cents conversion", (value, currency, want) => {
      expect(mapping().unitAmount(price(value, currency.toLowerCase()), currency)).toBe(want)
    })

  it("uses exact raw price rather than the numeric approximation", () => {
    expect(mapping().unitAmount({ ...price("123456789012.1234"), calculated_amount: 123456789012.123 }, "USD"))
      .toBe("123456789012.1234")
  })

  it.each([undefined, null, { calculated_amount: null, currency_code: null },
    { ...price("12.34"), is_calculated_price_tax_inclusive: true }])(
    "does not invent missing or ex-tax prices", (input) => {
      expect(mapping().unitAmount(input, "USD")).toBeNull()
    })

  it.each(["-1", "NaN", "Infinity", "1000000000000", "0.00001"])(
    "rejects unrepresentable amounts without rounding: %s", (value) => {
      expect(() => mapping().unitAmount(price(value), "USD")).toThrow("AI request failed: invalid_output")
    })

  it("rejects a price returned in a foreign currency", () => {
    expect(() => mapping().unitAmount(price("12.34", "eur"), "USD")).toThrow("AI request failed: invalid_output")
  })

  it("maps explicit metadata and same-variant options without exposing arbitrary metadata", () => {
    expect(mapping().variantAttributes(product, product.variants[0])).toEqual({ material: "Cotton", size: "M", color: "Đỏ" })
    expect(JSON.stringify(mapping().productFact(product, product.variants, sales))).not.toContain("never expose")
  })

  it("marks conflicting variant values unknown rather than choosing the first option", () => {
    expect(mapping().productFact(product, product.variants, sales)).toMatchObject({
      productId: "prod_test", variantIds: ["variant_m", "variant_l"],
      attributes: { material: "Cotton", size: null, color: null }, evidence: { demo: true },
    })
    expect(mapping().productFact(product, [product.variants[1]], sales).attributes.size).toBe("L")
  })

  it("versions only exposed fact content and separates variant/product provenance sources", () => {
    const first = mapping().productFact(product, product.variants, sales)
    const changed = mapping().productFact({ ...product, title: "Áo mới" }, product.variants, sales)
    expect(changed.evidence.version).not.toBe(first.evidence.version)
    const other = mapping().productFact({ ...product, metadata: { ...product.metadata, secret_note: "changed" } }, product.variants, sales)
    expect(other.evidence.version).toBe(first.evidence.version)
    expect(mapping().evidence("variant", "variant_m", false, { amount: "12.34" }).sourceId)
      .not.toBe(first.evidence.sourceId)
    expect(mapping().productFact({ ...product, metadata: {} }, product.variants, sales).evidence.demo).toBe(false)
  })

  it("rejects malformed explicit attributes instead of guessing/coercing them", () => {
    expect(() => mapping().variantAttributes({ ...product, metadata: { ai_attributes: { size: 42 } } }, product.variants[0]))
      .toThrow("AI request failed: invalid_output")
  })
})
