import fs from "node:fs"
import path from "node:path"

it("preserves failed embedding startup with scheduled/attempted counts instead of losing failure evidence", async () => {
  const runs = path.resolve(process.cwd(), "../../ai-evals/runs")
  const before = new Set(fs.readdirSync(runs))
  const saved = { AI_QDRANT_TEST_URL: process.env.AI_QDRANT_TEST_URL,
    AI_QDRANT_TEST_COLLECTION: process.env.AI_QDRANT_TEST_COLLECTION, TEST_TYPE: process.env.TEST_TYPE }
  process.env.AI_QDRANT_TEST_URL = "http://127.0.0.1:59999"
  process.env.AI_QDRANT_TEST_COLLECTION = "ai_knowledge_test_20261007000000_1234abcd"
  process.env.TEST_TYPE = "integration:pipeline"
  try {
    await jest.isolateModulesAsync(async () => {
      jest.doMock("../embeddings/e5-local", () => ({ loadE5Local: async () => { throw new (require("../errors").AiError)("configuration") } }))
      const { runRetrievalBenchmark } = require("../../../../../../ai-evals/scripts/retrieval-benchmark")
      await expect(runRetrievalBenchmark()).rejects.toThrow("configuration")
    })
    const created = fs.readdirSync(runs).filter((name) => name.startsWith("pl04-retrieval-") && !before.has(name))
    expect(created).toHaveLength(1)
    const failurePath = path.join(runs, created[0], "failure.json")
    expect(fs.existsSync(failurePath)).toBe(true)
    expect(JSON.parse(fs.readFileSync(failurePath, "utf8"))).toMatchObject({
      scheduled: 48, attempted: 0, errorCode: "configuration", llmCalls: 0, heldOutRead: false,
    })
  } finally {
    jest.dontMock("../embeddings/e5-local")
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) { delete process.env[key] } else { process.env[key] = value }
    }
    for (const name of fs.readdirSync(runs).filter((name) => /^pl04-retrieval-\d{17}-[a-f0-9]{8}$/.test(name) && !before.has(name))) {
      const dir = path.join(runs, name)
      const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"))
      if (manifest.target.collection === "ai_knowledge_test_20261007000000_1234abcd") { fs.rmSync(dir, { recursive: true }) }
    }
  }
})
