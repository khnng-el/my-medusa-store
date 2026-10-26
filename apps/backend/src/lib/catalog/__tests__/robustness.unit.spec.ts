import { rrf } from "../rag/fusion"
import { lacksDiacritics } from "../rag/pipeline"
import { editDistance, SpellCorrector } from "../rag/spelling"
import { expansions } from "../rag/synonyms"
import { noAccent, typo } from "../rag/variants"

describe("query variants for robustness evaluation", () => {
  it("removes Vietnamese diacritics including đ", () => {
    expect(noAccent("Ví da nữ đẹp")).toBe("Vi da nu dep")
    expect(noAccent("đồng hồ")).toBe("dong ho")
  })
  it("makes one deterministic typo in the longest word and leaves very short queries alone", () => {
    const t = typo("túi tote vải canvas")
    expect(t).toBe(typo("túi tote vải canvas"))
    expect(t).not.toBe("túi tote vải canvas")
    expect(t.split(" ").filter((w, i) => w !== "túi tote vải canvas".split(" ")[i])).toHaveLength(1)
    expect(typo("áo")).toBe("áo")
  })
})

describe("spelling correction against the catalog vocabulary", () => {
  const speller = new SpellCorrector(["canvas tote bag", "canvas canvas leather wallet", "sandal nữ", "đồng hồ quartz"])
  it("measures edit distance with adjacent swaps and stops early", () => {
    expect(editDistance("canas", "canvas", 2)).toBe(1)
    expect(editDistance("lehtaer", "leather", 2)).toBe(2)
    expect(editDistance("abc", "xyzuvw", 1)).toBe(2)
  })
  it("corrects unknown words of four letters or more, prefers frequent words and leaves short or numeric words", () => {
    expect(speller.correct("túi canas")).toBe("tui canvas")
    expect(speller.correct("ví lether")).toBe("vi leather")
    expect(speller.correctWord("qartz")).toBe("quartz")
    expect(speller.correctWord("xyz")).toBe("xyz")
    expect(speller.correctWord("size40")).toBe("size40")
    expect(speller.correctWord("zzzzzzzz")).toBe("zzzzzzzz")
  })
})

describe("regional and colloquial synonyms", () => {
  it("expands whole phrases, longest first, ignoring diacritics", () => {
    expect(expansions("bóp da cho con gái")).toEqual(["nu", "vi"])
    expect(expansions("nón kết đen")).toEqual(["mu luoi trai"])
    expect(expansions("quần bò sát")).toEqual(["quan legging"])
    expect(expansions("quần bò")).toEqual(["quan jean"])
    expect(expansions("áo sơ mi nữ đi làm")).toEqual(["cong so"])
    expect(expansions("đầm đi tiệc")).toEqual(["du tiec", "vay"])
    expect(expansions("ví da nữ")).toEqual([])
    expect(expansions("đầm đen")).toEqual(["vay"])
    expect(expansions("áo xanh đậm")).toEqual([])
    expect(expansions("ao xanh dam")).toEqual([])
    expect(expansions("bopp")).toEqual([])
  })
})

describe("accent-aware fusion", () => {
  it("detects queries typed without diacritics", () => {
    expect(lacksDiacritics("vi da nu")).toBe(true)
    expect(lacksDiacritics("ví da nữ")).toBe(false)
    expect(lacksDiacritics("dong ho đen")).toBe(false)
    expect(lacksDiacritics("123")).toBe(false)
  })
  it("weights each ranked list in RRF", () => {
    const a = [{ chunkId: "a", sourceId: "A" }], b = [{ chunkId: "b", sourceId: "B" }]
    expect(rrf([a, b])[0].score).toBeCloseTo(rrf([a, b])[1].score)
    expect(rrf([a, b], 60, [0.5, 1])[0].chunkId).toBe("b")
  })
})
