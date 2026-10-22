import { spawnSync } from "node:child_process"
import { resolve } from "node:path"
import { AiError } from "../errors"
import { QdrantStore } from "../knowledge/qdrant-store"

const cli = () => require("../knowledge/cli")
describe("knowledge CLI explicit local demo scope", () => {
  it("defaults to an offline semantic preview without writes or model calls", () => {
    expect(cli().parseKnowledgeArgs([])).toEqual({ mode: "preview", url: "http://127.0.0.1:6333", collection: "ai_knowledge_demo_policies", salesChannelId: "sc_demo" })
    expect(cli().previewKnowledge().embedding.kind).toBe("semantic")
    expect(cli().previewKnowledge()).toMatchObject({ writes: 0, modelCalls: 0, documents: 10, passages: 10, semanticEvidence: false })
  })
  it("parses explicit apply and GC preview separately", () => {
    expect(cli().parseKnowledgeArgs(["--apply", "--url", "http://localhost:16333", "--collection", "ai_knowledge_demo_probe", "--channel", "sc_probe"]))
      .toMatchObject({ mode: "apply", salesChannelId: "sc_probe", collection: "ai_knowledge_demo_probe" })
    expect(cli().parseKnowledgeArgs(["--gc"])).toMatchObject({ mode: "gc-preview" })
    expect(cli().parseKnowledgeArgs(["--gc", "--apply"])).toMatchObject({ mode: "gc-apply" })
  })
  it.each([
    ["--apply", "--apply"], ["--collection", "products"], ["--url", "https://remote.example"],
    ["--url", "http://127.0.0.1:6333/private"], ["--channel", "bad/id"], ["--unknown"], ["--url"],
    ["--collection", "ai_knowledge_test_20261007000000_deadbeef"],
  ].map((args) => ({ args }))) ("rejects unsupported flags and unsafe targets before execution", ({ args }) => {
    expect(() => cli().parseKnowledgeArgs(args)).toThrow(AiError)
  })
  it("refuses an existing unowned demo collection without adopting or writing it", async () => {
    const methods: string[] = []
    const fetcher = async (url: string, init: any) => {
      methods.push(init.method)
      if (url === "http://127.0.0.1:16333") { return new Response(JSON.stringify({ version: "1.16.3" })) }
      const result = url.endsWith("/points") ? [] : { config: { params: { vectors: { size: 384, distance: "Cosine" } } } }
      return new Response(JSON.stringify({ status: "ok", result }))
    }
    await expect((new QdrantStore({ url: "http://127.0.0.1:16333", collection: "ai_knowledge_demo_unowned", dimension: 384 }, fetcher as any) as any)
      .ensureOwnedDemo()).rejects.toMatchObject({ code: "configuration" })
    expect(methods.every((m) => m === "GET" || m === "POST")).toBe(true)
    expect(methods).not.toContain("PUT")
  })
  it("runs the actual script in default mode with a failing network URL unused", () => {
    const result = spawnSync(process.execPath, [require.resolve("ts-node/dist/bin.js"), "--project", "tsconfig.json", "--transpile-only",
      "src/scripts/ai-index-knowledge.ts", "--url", "http://127.0.0.1:65534"], { cwd: resolve(__dirname, "../../../.."), encoding: "utf8", timeout: 15000 })
    expect(result.status).toBe(0)
    expect(JSON.parse(result.stdout)).toMatchObject({ mode: "dry-run", modelCalls: 0, writes: 0, embedding: { kind: "semantic" } })
  })
})
