import { Bm25Index } from "../retrieval/bm25"
import { buildSnapshot } from "../knowledge/manifest"
import { e5Model } from "../knowledge/cli"

const benchmark = () => require("../retrieval/benchmark")
const scope = { salesChannelId: "sc_retrieval_dev", locale: "vi" as const }

describe("retrieval benchmark acceptance", () => {
  it("indexes all snapshot chunks rather than truncating to a lexical subset", () => {
    const docs = Array.from({ length: 50 }, (_, i) => ({ sourceId: "unit", documentId: `doc_${i}`, version: "v1", demo: true,
      text: "đổi trả ".repeat(40) + "x".repeat(500) }))
    const snapshot = buildSnapshot(docs, scope, e5Model)
    expect(snapshot.chunks.length).toBe(100)
    const passages = [...snapshot.chunks.map((chunk) => chunk.passage),
      { passageId: "last", sourceId: "unit", version: "v1", demo: true, text: "hoàn tiền" }]
    expect(new Bm25Index(passages).retrieve("hoàn tiền", 1)[0].passageId).toBe("last")
  })

  it("calculates multi-source recall and rank without rewarding irrelevant results", () => {
    expect(benchmark().scoreRanking(["a", "b"], ["x", "a", "y", "b"], 3))
      .toEqual({ recall: 0.5, reciprocalRank: 0.5, noAnswer: null })
    expect(benchmark().scoreRanking(["a"], [], 3)).toEqual({ recall: 0, reciprocalRank: 0, noAnswer: null })
    expect(benchmark().scoreRanking([], [], 3)).toEqual({ recall: null, reciprocalRank: null, noAnswer: true })
    expect(benchmark().scoreRanking([], ["x"], 3)).toEqual({ recall: null, reciprocalRank: null, noAnswer: false })
  })

  it("keeps failures in positive and negative denominators and separates rejection from service failure", () => {
    const rows = [
      { required: ["a", "b"], predicted: ["x", "a"], elapsedMs: 10 },
      { required: ["a"], predicted: [], elapsedMs: 20, errorCode: "timeout" },
      { required: [], predicted: [], elapsedMs: 30 },
      { required: [], predicted: [], elapsedMs: 40, errorCode: "upstream" },
      { required: [], predicted: ["x"], elapsedMs: 50 },
    ]
    expect(benchmark().summarizeRetrieval(rows, 3)).toMatchObject({ cases: 5, positiveCases: 2, negativeCases: 3,
      failures: 2, recallAtK: 0.25, mrrAtK: 0.25, noAnswerAccuracy: 1 / 3, falseAnswerRate: 1 / 3,
      emptyPositiveRate: 0.5, latencyMs: { p50: 30, p95: 50 } })
  })

  it("refuses malformed scores/IDs and duplicate predictions that would inflate recall", () => {
    expect(() => benchmark().scoreRanking(["a"], ["a", "a"], 3)).toThrow("invalid_input")
    expect(() => benchmark().summarizeRetrieval([], 3)).toThrow("invalid_input")
    expect(() => benchmark().summarizeRetrieval([{ required: ["a"], predicted: [], elapsedMs: NaN }], 3))
      .toThrow("invalid_input")
    expect(() => benchmark().scoreRanking([], [], 9)).toThrow("invalid_input")
  })

  it("selects only configurations meeting the predeclared dev gate", () => {
    const summaries = [
      { threshold: 0.8, summary: { noAnswerAccuracy: 0.9, recallAtK: 1, mrrAtK: 1, failures: 0 } },
      { threshold: 0.9, summary: { noAnswerAccuracy: 1, recallAtK: 0.9, mrrAtK: 0.8, failures: 0 } },
      { threshold: 0.92, summary: { noAnswerAccuracy: 1, recallAtK: 0.8, mrrAtK: 1, failures: 0 } },
    ]
    expect(benchmark().selectThreshold(summaries)).toBe(0.9)
    expect(benchmark().selectThreshold(summaries.slice(0, 1))).toBeNull()
    expect(benchmark().selectThreshold([{ threshold: 0.8,
      summary: { noAnswerAccuracy: 1, recallAtK: 1, mrrAtK: 1, failures: 1 } }])).toBeNull()
  })
  it("maps dev oracle documents to exact chunk IDs and rejects unknown or held-out labels", () => {
    const snapshot = buildSnapshot([{ sourceId: "unit", documentId: "doc", version: "v1", text: "đổi trả", demo: true }], scope, e5Model)
    const input = [{ id: "dev_1", split: "dev", family: "returns", query: "đổi trả", requiredDocumentIds: ["doc"] }]
    expect(benchmark().resolveDevCases(input, snapshot)[0].required).toEqual([snapshot.chunks[0].passage.passageId])
    expect(() => benchmark().resolveDevCases([{ ...input[0], split: "held-out" }], snapshot)).toThrow("configuration")
    expect(() => benchmark().resolveDevCases([{ ...input[0], requiredDocumentIds: ["missing"] }], snapshot)).toThrow("configuration")
    expect(() => benchmark().resolveDevCases([input[0], input[0]], snapshot)).toThrow("configuration")
  })

})
