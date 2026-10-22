import assert from "node:assert/strict"
import { performance } from "node:perf_hooks"
import { loadE5Local } from "../../src/lib/ai/embeddings/e5-local"
import artifact from "../../src/lib/ai/embeddings/e5-artifact.json"

async function main() {
  const started = performance.now(), provider = await loadE5Local()
  const loadedMs = performance.now() - started
  try {
    const docs = ["Chính sách demo cho phép đổi trả trong 14 ngày sau khi nhận hàng.", "Thông tin demo về chăm sóc cây cảnh trong nhà."]
    const vectors = await provider.embed(docs, "document")
    const query = (await provider.embed(["Tôi có bao nhiêu ngày để trả lại món hàng?"], "query"))[0]
    const cosine = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0)
    const norms = vectors.map((v) => Math.sqrt(cosine(v, v)))
    assert.equal(vectors.length, 2)
    for (const v of [...vectors, query]) {
      assert.equal(v.length, 384)
      assert.ok(v.every(Number.isFinite))
    }
    assert.ok(norms.every((n) => Math.abs(n - 1) < 0.001))
    const related = cosine(query, vectors[0]), unrelated = cosine(query, vectors[1])
    assert.ok(related > unrelated, "Vietnamese paraphrase should favor returns over unrelated gardening")
    const repeated = (await provider.embed([docs[0]], "document"))[0]
    assert.ok(cosine(repeated, vectors[0]) > 0.99999)
    await assert.rejects(provider.embed(["😀".repeat(599)], "document"), (error: any) => error.code === "invalid_input")
    console.log("AI_E5_PILOT " + JSON.stringify({ evidenceLevel: "real-local-semantic-pilot", model: provider.model,
      artifact: { repo: artifact.repo, revision: artifact.revision, dtype: artifact.dtype, runtime: artifact.runtimeVersion },
      related, unrelated, norms, tokenOverflowRejected: true, loadedMs, totalMs: performance.now() - started,
      benchmark: false, llmCalls: 0 }))
  } finally { await provider.dispose() }
}
main().catch((error) => {
  console.error(`E5 pilot failed: ${error.code ?? error.name}`)
  process.exitCode = 1
})
