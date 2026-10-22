const safety = () => require("../../../../integration-tests/ai-knowledge-safety.cjs")
const namespace = "ai_knowledge_test_20261007000000_1234abcd"
const ownedId = "a".repeat(64)
const image = "qdrant/qdrant:v1.16.3@sha256:0425e3e03e7fd9b3dc95c4214546afe19de2eb2e28ca621441a56663ac6e1f46"
const env = { NODE_ENV: "test", TEST_TYPE: "integration:pipeline", AI_QDRANT_TEST_URL: "http://127.0.0.1:16333",
  AI_QDRANT_TEST_COLLECTION: namespace }
describe("owned Qdrant test resource safety", () => {
  it("accepts only the allocated loopback test namespace", () => {
    expect(safety().assertKnowledgeEnvironment(env)).toEqual({ url: env.AI_QDRANT_TEST_URL, collection: namespace, dimension: 384 })
  })
  it.each([
    { AI_QDRANT_TEST_URL: "http://remote.example:6333" }, { AI_QDRANT_TEST_URL: "http://127.0.0.1:6333/private" },
    { AI_QDRANT_TEST_URL: "http://127.0.0.1:6333?token=private" }, { AI_QDRANT_TEST_URL: "http://user:private@127.0.0.1:6333" },
    { AI_QDRANT_TEST_COLLECTION: "ai_knowledge_demo_policy" }, { NODE_ENV: "development" }, { TEST_TYPE: "unit" },
  ])("rejects unsafe overrides before Qdrant access", (patch) => {
    expect(() => safety().assertKnowledgeEnvironment({ ...env, ...patch })).toThrow("AI_KNOWLEDGE_TARGET_INVALID")
  })
  it("allows cleanup only for matching ID, immutable image and ownership label", () => {
    expect(safety().assertOwnedContainer(ownedId, { Id: ownedId, Config: { Image: image, Labels: { "medusa.ai.knowledge-test": namespace } } }, namespace)).toBe(ownedId)
  })
  it.each([
    { Id: "b".repeat(64), Config: { Image: image, Labels: { "medusa.ai.knowledge-test": namespace } } },
    { Id: ownedId, Config: { Image: "qdrant/qdrant:latest", Labels: { "medusa.ai.knowledge-test": namespace } } },
    { Id: ownedId, Config: { Image: image, Labels: { "medusa.ai.knowledge-test": "other" } } },
  ])("refuses cleanup when container identity/label/image is different", (inspection) => {
    expect(() => safety().assertOwnedContainer(ownedId, inspection, namespace)).toThrow("AI_KNOWLEDGE_OWNER_INVALID")
  })
})
