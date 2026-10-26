import { assertCatalogTarget } from "../guard"
import { aiAttributes, shortTitle, skuOf, stockBySku, toProductInput } from "../plan"
import { CatalogRecordSchema } from "../schema"
import { kindTitle } from "../load"
import { traitsOf, traitsText } from "../traits"

const record = CatalogRecordSchema.parse({
  sourceId: "B0811M2JG9", title: "Mento Streamtail sandal", description: "Slip on the sandal and hit the beach with a soft lining.",
  features: ["Rubber sole", "Foam footbed"], priceUsd: 29.81, store: "Guy Harvey", image: "https://m.media-amazon.com/images/I/61qmATFO2FL._AC_UL1500_.jpg",
  details: { Department: "womens", Color: "Black", Material: "Rubber" }, category: "shoes", sizeKind: "shoes",
  inventory: { kind: "shoes", synthetic: true, variants: [{ size: "39", stock: 5 }, { size: "40", stock: 0 }] },
})

describe("catalog import planning", () => {
  it("maps a record to a published product with size variants, USD prices and labelled synthetic stock", () => {
    const input = toProductInput(record, { salesChannelId: "sc_1", shippingProfileId: "sp_1" })
    expect(input.variants.map((v) => v.sku)).toEqual(["B0811M2JG9-39", "B0811M2JG9-40"])
    expect(input.variants[0].prices).toEqual([{ amount: 29.81, currency_code: "usd" }])
    expect(input.options).toEqual([{ title: "Size", values: ["39", "40"] }])
    expect(input.metadata).toMatchObject({ ai_source: "amazon-fashion-2023", ai_synthetic_inventory: true, translated: false,
      ai_attributes: { category: "giày", material: "Rubber", color: "đen", brand: "Guy Harvey" } })
    expect(stockBySku([record]).get(skuOf(record, "40"))).toBe(0)
  })

  it("prefers the Vietnamese text when a translation exists and keeps the English original", () => {
    const vi = { title: "Dép xỏ ngón Mento", description: "Dép xỏ ngón với lót mềm, phù hợp đi biển.", features: ["Đế cao su"] }
    const input = toProductInput({ ...record, vi }, { salesChannelId: "sc_1", shippingProfileId: "sp_1" })
    expect(input.title).toBe(vi.title)
    expect(input.metadata).toMatchObject({ translated: true, title_en: record.title })
  })

  it("cuts titles longer than the 200-character fact limit at a word boundary and keeps the full title in metadata", () => {
    const long = "Váy phù dâu ".repeat(25).trim()
    expect(shortTitle(long).length).toBeLessThanOrEqual(200)
    expect(shortTitle(long).endsWith("…")).toBe(true)
    expect(shortTitle("Ví da")).toBe("Ví da")
    const vi = { title: long, description: "Mô tả.", features: ["Một"] }
    const input = toProductInput({ ...record, vi }, { salesChannelId: "sc_1", shippingProfileId: "sp_1" })
    expect(input.title.length).toBeLessThanOrEqual(200)
    expect(input.metadata.title_full).toBe(long)
  })

  it("rejects malformed records and drops overlong attribute values", () => {
    expect(CatalogRecordSchema.safeParse({ ...record, priceUsd: -1 }).success).toBe(false)
    expect(CatalogRecordSchema.safeParse({ ...record, unexpected: 1 }).success).toBe(false)
    expect(aiAttributes({ ...record, details: { Color: "x".repeat(80) } })).not.toHaveProperty("color")
  })

  it("stores colours as a Vietnamese shopper names them and keeps unknown colours", () => {
    expect(aiAttributes({ ...record, details: { Color: "Navy Blue" } }).color).toBe("xanh navy")
    expect(aiAttributes({ ...record, details: { Color: "Off White" } }).color).toBe("trắng ngà")
    expect(aiAttributes({ ...record, details: { Color: "Fluorescent Green" } }).color).toBe("Fluorescent Green")
  })

  it("reads pattern, sleeve, fabric and occasion from source features in Vietnamese (vi-traits-v1)", () => {
    const shirt = { ...record, details: { Color: "Blue" }, features: ["Pattern: Checked", "Sleeve Length: Long Sleeves",
      "Fabric: Cotton Blend", "Usage: Formal", "Fit: Slim Fit"] }
    expect(traitsOf(shirt)).toEqual({ pattern: "kẻ caro", sleeve: "tay dài", material: "cotton pha", usage: "công sở" })
    expect(aiAttributes(shirt)).toMatchObject({ pattern: "kẻ caro", sleeve: "tay dài", material: "cotton pha", usage: "công sở" })
    // A floral trend is more specific than "Printed"; a party occasion wins over everyday usage.
    const dress = { ...record, features: ["Pattern: Printed", "Main Trend: Floral Print", "Occasion: Party", "Usage: Casual"] }
    expect(traitsOf(dress)).toEqual({ pattern: "in hoa", usage: "dự tiệc" })
    expect(traitsOf({ ...record, features: ["Occasion: Daily", "Usage: Ethnic", "Sleeve Styling: No Sleeves"] }))
      .toEqual({ usage: "truyền thống", sleeve: "sát nách" })
    // Unlisted values and free-text bullets are left out, and the Amazon material still comes from the details.
    expect(traitsOf({ ...record, features: ["Pattern: Paisley", "Rubber sole"] })).toEqual({})
    expect(aiAttributes(record)).not.toHaveProperty("pattern")
    expect(traitsText(traitsOf(shirt))).toBe("Họa tiết: kẻ caro. Tay áo: tay dài. Dịp: công sở")
  })
})

describe("catalog import target guard", () => {
  const ok = { databaseUrl: "postgres://postgres:pw@127.0.0.1:55432/medusa_catalog_demo", owner: "catalogdemo1", marker: "catalog-demo:catalogdemo1" }
  it("accepts only the owned throwaway database", () => {
    expect(() => assertCatalogTarget(ok)).not.toThrow()
    for (const bad of [
      { ...ok, databaseUrl: "postgres://localhost:5432/medusa-backend" },
      { ...ok, databaseUrl: "postgres://db.example.com:5432/medusa_catalog_demo" },
      { ...ok, marker: null }, { ...ok, marker: "catalog-demo:other" }, { ...ok, owner: "dev" }, { ...ok, databaseUrl: "not a url" },
    ]) { expect(() => assertCatalogTarget(bad)).toThrow("refused") }
  })
})

describe("dress and skirt titles", () => {
  it("calls a source dress đầm and a source skirt chân váy, leaving other words alone", () => {
    expect(kindTitle("French Connection Váy đen nữ", "Dresses")).toBe("French Connection Đầm đen nữ")
    expect(kindTitle("váy liền thân", "Dresses")).toBe("đầm liền thân")
    expect(kindTitle("Váy ngắn đen nữ Forever New", "Skirts")).toBe("Chân váy ngắn đen nữ Forever New")
    expect(kindTitle("Chân váy Elle nữ màu đen", "Skirts")).toBe("Chân váy Elle nữ màu đen")
    expect(kindTitle("Váyxx", "Dresses")).toBe("Váyxx")
    expect(kindTitle("Váy đen", "Shirts")).toBe("Váy đen")
  })
})
