import { toProductInput } from "../plan"
import { CatalogRecordSchema } from "../schema"
import type { CatalogRecord } from "../schema"
import { audienceOf, categoryTree, placeProduct, TOPS } from "../taxonomy"

const make = (title: string, category: CatalogRecord["category"] = "clothing", details: Record<string, string> = {}) => CatalogRecordSchema.parse({
  sourceId: "AAAAAA1", title, description: "A description long enough for the schema.", features: ["Soft"], priceUsd: 20, store: "Acme",
  image: "https://m.media-amazon.com/images/I/a.jpg", details, category, sizeKind: "onesize",
  inventory: { kind: "onesize", synthetic: true, variants: [{ size: "one-size", stock: 1 }] } })
const at = (title: string, category?: CatalogRecord["category"]) => { const p = placeProduct(make(title, category)); return `${p.top.name}/${p.sub?.name ?? "-"}` }

describe("store taxonomy", () => {
  it("places products by the first matching title rule, specific kinds first", () => {
    expect(at("Women's Floral Summer Dress")).toBe("Quần áo/Váy & đầm")
    expect(at("Men's Slim Fit Jeans")).toBe("Quần áo/Quần")
    expect(at("Lugz Women's Classic Fashion Boot", "shoes")).toBe("Giày dép/Bốt")
    expect(at("Journee Collection Womens Goldie Kitten Heel", "shoes")).toBe("Giày dép/Giày cao gót")
    expect(at("Polarized Sports Sunglasses for Men", "accessories")).toBe("Phụ kiện/Kính mát")
    expect(at("Horseshoe Good Luck Ring .925 Sterling Silver", "shoes")).toBe("Trang sức/Nhẫn")
    expect(at("AINIMOER Women Leather Wallet RFID", "bags")).toBe("Túi & ví/Ví")
    expect(at("Hugo Boss Men's Quartz Watch", "watches")).toBe("Đồng hồ/-")
  })

  it("sends non-fashion leftovers to Khác and keeps the tree consistent", () => {
    expect(placeProduct(make("Cute Corgi Kitchen Aprons For Women", "shoes")).top).toBe(TOPS.khac)
    expect(placeProduct(make("Something entirely unrelated")).top).toBe(TOPS.khac)
    const tree = categoryTree([make("Women's Floral Summer Dress"), make("Lugz Classic Boot", "shoes"), make("Men's Slim Fit Jeans")])
    expect(tree.map((c) => c.handle)).toEqual(["quan-ao", "giay-dep", "vay-dam", "bot", "quan"])
    expect(new Set(tree.map((c) => c.handle)).size).toBe(tree.length)
    const tops = new Set(tree.filter((c) => !c.parent).map((c) => c.handle))
    expect(tree.filter((c) => c.parent).every((c) => tops.has(c.parent!))).toBe(true)
  })

  it("maps the source department to an audience collection", () => {
    expect(audienceOf(make("x", "clothing", { Department: "womens" }))).toBe("nu")
    expect(audienceOf(make("x", "clothing", { Department: "mens" }))).toBe("nam")
    expect(audienceOf(make("x", "clothing", { Department: "baby-girls" }))).toBe("tre-em")
    expect(audienceOf(make("x", "clothing", { Department: "unisex-adult" }))).toBe("unisex")
    expect(audienceOf(make("x"))).toBeNull()
  })

  it("assigns the category and collection ids when the import created them, and leaves them out otherwise", () => {
    const record = make("Women's Floral Summer Dress", "clothing", { Department: "womens" })
    const ids = { salesChannelId: "sc", shippingProfileId: "sp" }
    const withTaxonomy = toProductInput(record, { ...ids, categoryIds: new Map([["vay-dam", "pcat_1"], ["quan-ao", "pcat_top"]]),
      collectionIds: new Map([["nu", "pcol_1"]]) })
    expect(withTaxonomy).toMatchObject({ category_ids: ["pcat_1", "pcat_top"], collection_id: "pcol_1" })
    const plain = toProductInput(record, ids)
    expect(plain).not.toHaveProperty("category_ids")
    expect(plain).not.toHaveProperty("collection_id")
  })

  it("uses the source taxonomy of Fashion Product Images when present, with a Khác fallback per top category", () => {
    const fpi = (article: string, category: CatalogRecord["category"] = "clothing") => placeProduct({ ...make("Any title"), category,
      taxonomy: { master: "Apparel", sub: "Topwear", article }, source: "fashion-product-images" })
    expect(fpi("Tshirts")).toMatchObject({ top: { name: "Áo" }, sub: { name: "Áo thun" } })
    expect(fpi("Jeans")).toMatchObject({ top: { name: "Quần" }, sub: { name: "Quần jeans" } })
    expect(fpi("Dresses")).toMatchObject({ top: { name: "Váy & đầm" }, sub: { name: "Đầm" } })
    expect(fpi("Sarees")).toMatchObject({ top: { name: "Trang phục truyền thống" }, sub: { name: "Sari" } })
    expect(fpi("Briefs")).toMatchObject({ top: { name: "Quần áo" }, sub: { handle: "quan-ao-khac", name: "Khác" } })
    const tree = categoryTree([fpi("Tshirts"), fpi("Jeans")].map(() => ({ ...make("x"), taxonomy: { master: "Apparel", sub: "Topwear", article: "Tshirts" } })))
    expect(tree.map((c) => c.handle)).toEqual(["ao", "ao-thun"])
  })
})
