import { forNewKind, keepShopperWords, readIntent } from "../rag/intent"

const AO = ["ao-thun", "ao-so-mi", "ao-kieu", "ao-khoac-ao-ni"]

describe("shopper intent (gender and kind of product)", () => {
  it("reads the audience with or without diacritics and ignores look-alike words", () => {
    expect(readIntent("quần cho đàn ông")).toEqual({ audience: "nam", subcategories: ["quan-jeans", "quan-dai", "quan-short"] })
    expect(readIntent("ao so mi nu")).toEqual({ audience: "nu", subcategories: ["ao-so-mi"] })
    expect(readIntent("đồ cho phụ nữ")).toEqual({ audience: "nu" })
    expect(readIntent("đồ mới năm nay")).toEqual({})
    expect(readIntent("đồ nam và nữ")).toEqual({})
  })

  it("tells a dress from a skirt and keeps both for a bare 'váy'", () => {
    expect(readIntent("đầm nữ màu đen đi tiệc")).toEqual({ audience: "nu", subcategories: ["dam"] })
    expect(readIntent("dam nu mau den di tiec")).toEqual({ audience: "nu", subcategories: ["dam"] })
    expect(readIntent("chân váy đen công sở")).toEqual({ subcategories: ["chan-vay"] })
    expect(readIntent("váy liền thân")).toEqual({ subcategories: ["dam"] })
    expect(readIntent("váy hoa")).toEqual({ subcategories: ["dam", "chan-vay"] })
    expect(readIntent("chân váy hoặc đầm")).toEqual({ subcategories: ["chan-vay", "dam"] })
  })

  it("names each store kind, regional words included, and generic words only when nothing specific is said", () => {
    expect(readIntent("áo phông trắng")).toEqual({ subcategories: ["ao-thun"] })
    expect(readIntent("áo hoodie có mũ")).toEqual({ subcategories: ["ao-khoac-ao-ni"] })
    expect(readIntent("quần bò nữ")).toEqual({ audience: "nu", subcategories: ["quan-jeans"] })
    expect(readIntent("quần tây công sở")).toEqual({ subcategories: ["quan-dai"] })
    expect(readIntent("quan dui the thao")).toEqual({ subcategories: ["quan-short"] })
    expect(readIntent("tunic họa tiết")).toEqual({ subcategories: ["ao-kieu"] })
    expect(readIntent("sari lụa")).toEqual({ subcategories: ["sari"] })
    expect(readIntent("áo thun và quần short")).toEqual({ subcategories: ["ao-thun", "quan-short"] })
    expect(readIntent("áo xanh")).toEqual({ subcategories: AO })
    expect(readIntent("quần áo đi biển")).toEqual({})
    expect(readIntent("tôi quan tâm giá")).toEqual({})
  })

  it("reads 'dam' after a colour as dark, not as a dress", () => {
    expect(readIntent("áo xanh đậm")).toEqual({ subcategories: AO })
    expect(readIntent("ao xanh dam")).toEqual({ subcategories: AO })
  })
})

describe("keeping the shopper's gender and kind words in the search terms", () => {
  const q = (...terms: string[]) => ({ terms, limit: 5 })
  it("adds back words the Coordinator dropped", () => {
    expect(keepShopperWords(q("caro"), "tìm áo sơ mi nam kẻ caro size M").terms).toEqual(["caro", "nam", "áo sơ mi"])
    expect(keepShopperWords(q("áo sơ mi"), "ao so mi nu di lam").terms).toEqual(["áo sơ mi", "nữ"])
    expect(keepShopperWords(q("váy", "đen"), "chân váy đen công sở").terms).toEqual(["váy", "đen", "chân váy"])
    expect(keepShopperWords(q("váy"), "đầm đi tiệc").terms).toEqual(["váy", "đầm"])
    expect(keepShopperWords(q("màu xanh"), "áo màu xanh").terms).toEqual(["màu xanh", "áo"])
  })
  it("leaves terms alone when they already say it or say something narrower, and replaces a bare earlier audience", () => {
    const same = q("áo sơ mi nam")
    expect(keepShopperWords(same, "áo sơ mi nam")).toBe(same)
    const narrower = q("áo thun")
    expect(keepShopperWords(narrower, "áo cho mùa hè")).toBe(narrower)
    expect(keepShopperWords(q("đầm", "đen"), "dam den di tiec").terms).toEqual(["đầm", "đen"])
    expect(keepShopperWords(q("áo sơ mi", "nam"), "thế còn cho nữ thì sao").terms).toEqual(["áo sơ mi", "nữ"])
    expect(keepShopperWords(q("áo"), "size L thì sao").terms).toEqual(["áo"])
    const full = q("a", "b", "c", "d", "e", "f", "g", "h")
    expect(keepShopperWords(full, "cho nam")).toBe(full)
  })
})

describe("moving to another kind of product", () => {
  const before = { terms: ["đầm", "nữ"], attributes: { color: ["đen"], size: ["M"] }, maxBudget: null, productIds: ["p1"], limit: 5,
    alternatives: [{ terms: ["chân váy"], attributes: {} }] }
  it("drops the old kind's terms and descriptive filters but keeps audience, size and budget", () => {
    expect(forNewKind(before, "áo sơ mi đi làm")).toEqual({ terms: ["nữ"], attributes: { size: ["M"] }, maxBudget: null, productIds: [], limit: 5 })
  })
  it("keeps everything when the kind is the same, overlaps, or is not named", () => {
    for (const message of ["đầm này còn size L không", "váy khác màu", "rẻ hơn thì sao"]) { expect(forNewKind(before, message)).toBe(before) }
    expect(forNewKind(null, "áo thun")).toBeNull()
  })
})
