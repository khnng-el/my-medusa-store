import { keepShopperWords, readIntent } from "../rag/intent"

describe("shopper intent (gender, dress or skirt)", () => {
  it("reads the audience with or without diacritics and ignores look-alike words", () => {
    expect(readIntent("áo sơ mi nam kẻ caro")).toEqual({ audience: "nam" })
    expect(readIntent("ao so mi nu")).toEqual({ audience: "nu" })
    expect(readIntent("áo cho phụ nữ")).toEqual({ audience: "nu" })
    expect(readIntent("quần cho đàn ông")).toEqual({ audience: "nam" })
    expect(readIntent("áo mới năm nay")).toEqual({})
    expect(readIntent("áo nam và nữ")).toEqual({})
  })

  it("tells a dress from a skirt and keeps both for a bare 'váy'", () => {
    expect(readIntent("đầm nữ màu đen đi tiệc")).toEqual({ audience: "nu", subcategories: ["dam"] })
    expect(readIntent("dam nu mau den di tiec")).toEqual({ audience: "nu", subcategories: ["dam"] })
    expect(readIntent("chân váy đen công sở")).toEqual({ subcategories: ["chan-vay"] })
    expect(readIntent("chan vay jean")).toEqual({ subcategories: ["chan-vay"] })
    expect(readIntent("váy liền thân")).toEqual({ subcategories: ["dam"] })
    expect(readIntent("váy hoa")).toEqual({ subcategories: ["dam", "chan-vay"] })
    expect(readIntent("chân váy hoặc đầm")).toEqual({ subcategories: ["chan-vay", "dam"] })
  })

  it("reads 'dam' after a colour as dark, not as a dress", () => {
    expect(readIntent("áo xanh đậm")).toEqual({})
    expect(readIntent("ao xanh dam")).toEqual({})
    expect(readIntent("áo thun")).toEqual({})
  })
})

describe("keeping the shopper's gender and dress/skirt words in the search terms", () => {
  const q = (...terms: string[]) => ({ terms, limit: 5 })
  it("adds back words the Coordinator dropped", () => {
    expect(keepShopperWords(q("áo sơ mi", "caro"), "tìm áo sơ mi nam kẻ caro size M").terms).toEqual(["áo sơ mi", "caro", "nam"])
    expect(keepShopperWords(q("áo sơ mi"), "ao so mi nu di lam").terms).toEqual(["áo sơ mi", "nữ"])
    expect(keepShopperWords(q("váy", "đen"), "chân váy đen công sở").terms).toEqual(["váy", "đen", "chân váy"])
    expect(keepShopperWords(q("váy"), "đầm đi tiệc").terms).toEqual(["váy", "đầm"])
  })
  it("leaves terms alone when they already say it, and replaces a bare earlier audience", () => {
    const same = q("áo sơ mi nam")
    expect(keepShopperWords(same, "áo sơ mi nam")).toBe(same)
    expect(keepShopperWords(q("đầm", "đen"), "dam den di tiec").terms).toEqual(["đầm", "đen"])
    expect(keepShopperWords(q("áo sơ mi", "nam"), "thế còn cho nữ thì sao").terms).toEqual(["áo sơ mi", "nữ"])
    expect(keepShopperWords(q("áo"), "size L thì sao").terms).toEqual(["áo"])
    const full = q("a", "b", "c", "d", "e", "f", "g", "h")
    expect(keepShopperWords(full, "cho nam")).toBe(full)
  })
})
