const IMAGE = "qdrant/qdrant:v1.16.3@sha256:0425e3e03e7fd9b3dc95c4214546afe19de2eb2e28ca621441a56663ac6e1f46"
const LABEL = "medusa.ai.knowledge-test"
const NAMESPACE = /^ai_knowledge_test_\d{14}_[a-f0-9]{8}$/
function assertKnowledgeEnvironment(env) {
  let url
  try { url = new URL(env.AI_QDRANT_TEST_URL) } catch { throw new Error("AI_KNOWLEDGE_TARGET_INVALID") }
  if (env.NODE_ENV !== "test" || env.TEST_TYPE !== "integration:pipeline" || !NAMESPACE.test(env.AI_QDRANT_TEST_COLLECTION ?? "") ||
    url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port || Number(url.port) < 1024 ||
    url.pathname !== "/" || url.username || url.password || url.search || url.hash) {
    throw new Error("AI_KNOWLEDGE_TARGET_INVALID")
  }
  return { url: url.origin, collection: env.AI_QDRANT_TEST_COLLECTION, dimension: 384 }
}
function assertOwnedContainer(id, inspection, namespace) {
  if (!NAMESPACE.test(namespace) || !/^[a-f0-9]{64}$/.test(id) || inspection?.Id !== id ||
    inspection?.Config?.Image !== IMAGE || inspection?.Config?.Labels?.[LABEL] !== namespace) {
    throw new Error("AI_KNOWLEDGE_OWNER_INVALID")
  }
  return id
}
module.exports = { IMAGE, LABEL, assertKnowledgeEnvironment, assertOwnedContainer }
