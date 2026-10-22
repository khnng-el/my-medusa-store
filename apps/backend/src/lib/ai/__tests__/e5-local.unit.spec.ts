import { mkdtemp, rm, mkdir, writeFile, readdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { AiError } from "../errors"

const local = () => require("../embeddings/e5-local")
const cache = () => require("../embeddings/e5-cache")
const vector = () => [1, ...Array(383).fill(0)]

describe("local E5 preprocessing and output contract", () => {
  function setup() {
    const inputs: string[] = []
    const runtime = {
      tokenize: async (text: string) => {
        inputs.push(text)
        return [0, 1, 2]
      },
      infer: async (_text: string) => vector(),
      dispose: async () => {},
    }
    const make = () => new (local().E5Local)(runtime)
    return { inputs, runtime, make }
  }
  it("applies query and passage prefixes before tokenization and inference", async () => {
    const test = setup()
    test.runtime.infer = async (text) => {
      expect(text).toBe(test.inputs.at(-1))
      return vector()
    }
    await test.make().embed(["  Đổi trả thế nào?  "], "query")
    await test.make().embed(["Đổi trả demo 14 ngày."], "document")
    expect(test.inputs).toEqual(["query: Đổi trả thế nào?", "passage: Đổi trả demo 14 ngày."])
  })
  it("rejects token overflow including prefix/special tokens before inference", async () => {
    const test = setup()
    test.runtime.tokenize = async () => Array(513).fill(1)
    test.runtime.infer = async () => { throw new Error("Inference must not run") }
    await expect(test.make().embed(["Trong giới hạn ký tự nhưng vượt token."], "document"))
      .rejects.toMatchObject({ code: "invalid_input" })
  })
  it("accepts exactly 512 token IDs", async () => {
    const test = setup()
    test.runtime.tokenize = async () => Array(512).fill(1)
    expect(await test.make().embed(["Đoạn demo."], "document")).toEqual([vector()])
  })
  it.each([[], [""], [" "], Array(51).fill("demo"), ["x".repeat(1201)]].map((texts) => ({ texts })))("rejects invalid or excessive input before runtime", async ({ texts }) => {
    const test = setup()
    await expect(test.make().embed(texts, "query")).rejects.toMatchObject({ code: "invalid_input" })
    expect(test.inputs).toEqual([])
  })
  it("rejects an unsupported kind before runtime", async () => {
    const test = setup()
    await expect(test.make().embed(["demo"], "unknown")).rejects.toMatchObject({ code: "invalid_input" })
    expect(test.inputs).toEqual([])
  })
  it.each([[1, 0], Array(384).fill(0), [NaN, ...Array(383).fill(0)], [2, ...Array(383).fill(0)]].map((output) => ({ output })))("rejects wrong dimension, nonfinite, zero or unnormalized output", async ({ output }) => {
    const test = setup()
    test.runtime.infer = async () => output
    await expect(test.make().embed(["demo"], "document")).rejects.toMatchObject({ code: "invalid_output" })
  })
  it("sanitizes runtime exceptions", async () => {
    const test = setup()
    test.runtime.infer = async () => { throw new Error("private-native-detail") }
    await expect(test.make().embed(["demo"], "query")).rejects.toMatchObject({ code: "upstream", message: "AI request failed: upstream" })
  })
})

describe("pinned E5 cache integrity", () => {
  let root: string
  beforeEach(async () => { root = await mkdtemp(join(tmpdir(), "e5-cache-unit-")) })
  afterEach(async () => { await rm(root, { recursive: true, force: true }) })
  it("fails closed on missing model before loading a runtime", async () => {
    await expect(cache().verifyE5Cache(root)).rejects.toMatchObject({ code: "configuration" })
  })
  it("rejects modified configuration before model loading", async () => {
    await mkdir(join(root, "onnx"))
    await writeFile(join(root, "config.json"), " ".repeat(658))
    await expect(cache().verifyE5Cache(root)).rejects.toThrow(AiError)
  })
  it("rejects an invalid download and never promotes partial files", async () => {
    const fetcher = async () => new Response("invalid artifact", { status: 200 })
    await expect(cache().prepareE5Cache(root, fetcher)).rejects.toMatchObject({ code: "invalid_output" })
    expect(await readdir(root)).toEqual(["onnx"])
    await expect(cache().verifyE5Cache(root)).rejects.toMatchObject({ code: "configuration" })
  })
})
