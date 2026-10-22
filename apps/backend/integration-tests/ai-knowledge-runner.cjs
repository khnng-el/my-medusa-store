const { randomBytes } = require("node:crypto")
const { spawnSync } = require("node:child_process")
const { mkdtempSync, rmSync } = require("node:fs")
const { tmpdir } = require("node:os")
const { join } = require("node:path")
const { IMAGE, LABEL, assertKnowledgeEnvironment, assertOwnedContainer } = require("./ai-knowledge-safety.cjs")

function docker(args, optional = false) {
  const result = spawnSync("docker", args, { encoding: "utf8", timeout: 15000 })
  if (result.error || result.signal || result.status !== 0) {
    if (optional && result.status === 1) { return null }
    throw new Error("AI_KNOWLEDGE_DOCKER_FAILED")
  }
  return result.stdout.trim()
}
async function waitReady(url) {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const result = await fetch(url, { signal: AbortSignal.timeout(1000) })
      const info = await result.json()
      if (result.ok && info.version === "1.16.3") { return }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error("AI_KNOWLEDGE_NOT_READY")
}
function semanticProbe(phase, env) {
  const result = spawnSync(process.execPath, [require.resolve("ts-node/dist/bin.js"), "--project", "tsconfig.json", "--transpile-only",
    "integration-tests/ai-pipeline/knowledge-semantic-probe.ts", phase], { env, encoding: "utf8", timeout: 180000 })
  process.stdout.write(result.stdout ?? "")
  process.stderr.write(result.stderr ?? "")
  if (result.error || result.signal || result.status !== 0) { throw new Error("AI_KNOWLEDGE_TEST_FAILED") }
  const record = result.stdout.split("\n").find((line) => line.startsWith("AI_KNOWLEDGE_SEMANTIC "))
  if (!record) { throw new Error("AI_KNOWLEDGE_TEST_FAILED") }
  return JSON.parse(record.slice("AI_KNOWLEDGE_SEMANTIC ".length))
}
async function runKnowledgeTests(semantic = false, retrieval = false, support = false) {
  const namespace = `ai_knowledge_test_${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}_${randomBytes(4).toString("hex")}`
  let id, storage, attempted = false
  docker(["version", "--format", "{{.Server.Version}}"])
  if (docker(["container", "inspect", namespace], true) !== null) { throw new Error("AI_KNOWLEDGE_NAME_EXISTS") }
  try {
    if (semantic) { storage = mkdtempSync(join(tmpdir(), "ai-knowledge-owned-storage-")) }
    attempted = true
    id = docker(["run", "--detach", ...(semantic ? ["--mount", `type=bind,source=${storage},target=/qdrant/storage`] : ["--rm"]), "--pull=never", "--name", namespace, "--label", `${LABEL}=${namespace}`,
      "--publish", "127.0.0.1::6333", "--memory", "256m", "--cpus", "1", IMAGE])
    assertOwnedContainer(id, JSON.parse(docker(["inspect", id]))[0], namespace)
    const port = docker(["port", id, "6333/tcp"])
    if (!/^127\.0\.0\.1:\d+$/.test(port)) { throw new Error("AI_KNOWLEDGE_TARGET_INVALID") }
    const env = { ...process.env, NODE_ENV: "test", TEST_TYPE: "integration:pipeline",
      NODE_OPTIONS: "--experimental-vm-modules", DEEPSEEK_API_KEY: "", DATABASE_URL: "",
      AI_QDRANT_TEST_URL: `http://${port}`, AI_QDRANT_TEST_COLLECTION: namespace }
    assertKnowledgeEnvironment(env)
    await waitReady(env.AI_QDRANT_TEST_URL)
    console.log(`Owned Qdrant test resource: ${JSON.stringify({ namespace, id, url: env.AI_QDRANT_TEST_URL, image: IMAGE, version: "1.16.3" })}`)
    if (semantic) {
      const before = semanticProbe("ingest", env)
      assertOwnedContainer(id, JSON.parse(docker(["inspect", id]))[0], namespace)
      docker(["stop", "--time", "5", id])
      semanticProbe("unavailable", env)
      assertOwnedContainer(id, JSON.parse(docker(["inspect", id]))[0], namespace)
      docker(["start", id])
      const restartedPort = docker(["port", id, "6333/tcp"])
      if (!/^127\.0\.0\.1:\d+$/.test(restartedPort)) { throw new Error("AI_KNOWLEDGE_TARGET_INVALID") }
      env.AI_QDRANT_TEST_URL = `http://${restartedPort}`
      env.AI_KNOWLEDGE_EXPECTED_GENERATION = before.generation
      assertKnowledgeEnvironment(env)
      await waitReady(env.AI_QDRANT_TEST_URL)
      semanticProbe("verify", env)
      console.log(`Owned Qdrant restart verified: ${JSON.stringify({ id, namespace, bindStorage: storage, generation: before.generation })}`)
      return
    }
    const result = spawnSync(process.execPath, [require.resolve("jest/bin/jest"), "--runInBand", "--forceExit", "--silent=false",
      "--runTestsByPath", support ? "integration-tests/ai-pipeline/support.spec.ts" : retrieval ? "integration-tests/ai-pipeline/retrieval.spec.ts" : "integration-tests/ai-pipeline/knowledge.spec.ts"], { env, stdio: "inherit", timeout: 180000 })
    if (result.error || result.signal || result.status === null) { throw new Error("AI_KNOWLEDGE_TEST_FAILED") }
    process.exitCode = result.status
    if (support && result.status === 0) {
      const probe = spawnSync(process.execPath, [require.resolve("ts-node/dist/bin.js"), "--project", "tsconfig.json", "--transpile-only",
        "integration-tests/ai-pipeline/support-semantic-probe.ts"], { env, stdio: "inherit", timeout: 240000 })
      if (probe.error || probe.signal || probe.status === null) { throw new Error("AI_KNOWLEDGE_TEST_FAILED") }
      process.exitCode = probe.status
    }
    if (retrieval && result.status === 0) {
      const benchmark = spawnSync(process.execPath, [require.resolve("ts-node/dist/bin.js"), "--project", "tsconfig.json", "--transpile-only",
        "../../ai-evals/scripts/retrieval.ts", "--benchmark"], { env, stdio: "inherit", timeout: 240000 })
      if (benchmark.error || benchmark.signal || benchmark.status === null) { throw new Error("AI_KNOWLEDGE_TEST_FAILED") }
      process.exitCode = benchmark.status
    }
  } finally {
    if (attempted) {
      const raw = docker(["inspect", id ?? namespace], true)
      if (raw !== null) {
        const inspection = JSON.parse(raw)[0]
        assertOwnedContainer(id ?? inspection.Id, inspection, namespace)
        docker(["stop", "--time", "5", inspection.Id])
        if (semantic) { docker(["rm", "--volumes", inspection.Id]) }
        console.log(`Owned Qdrant test resource cleaned: ${namespace}`)
      }
    }
    if (storage) { rmSync(storage, { recursive: true, force: true }) }
  }
}
module.exports = { runKnowledgeTests }
