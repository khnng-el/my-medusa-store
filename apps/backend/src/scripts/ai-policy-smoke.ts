import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import type { AiProvider, ModelResponse, ToolCall } from "../lib/ai/contracts"
import { AiError } from "../lib/ai/errors"
import policies from "../lib/ai/fixtures/policies.json"
import products from "../lib/ai/fixtures/products.json"
import { EvalCaseSchema } from "../lib/ai/evaluation"
import { printSafeRunnerError, runScenario, sourceHashes } from "../lib/ai/evaluation-runner"
import { RETRIEVAL_CONFIG } from "../lib/ai/retrieval/bm25"
import { COORDINATOR_PROMPT_VERSION } from "../lib/ai/prompts/coordinator"
import { PRODUCT_PROMPT_VERSION } from "../lib/ai/prompts/product"
import { ADVISOR_PROMPT_VERSION } from "../lib/ai/prompts/advisor"
import { SUPPORT_PROMPT_VERSION } from "../lib/ai/prompts/support"

const query = { terms: ["áo thun"], attributes: { color: ["trắng"] },
  maxBudget: { amount: "30.00", currency: "USD" }, productIds: [], limit: 5 }
const citation = { passageId: "fixture-policy-return", sourceId: "fixture-policy", version: "p01-policies-v1" }
function json(value: unknown): ModelResponse {
  return { model: "scripted-offline", usage: { inputTokens: null, outputTokens: null },
    content: JSON.stringify(value), toolCalls: [], finishReason: "stop" }
}
function tools(calls: ToolCall[]): ModelResponse {
  return { ...json(null), content: null, toolCalls: calls, finishReason: "tool_calls" }
}
function scripted(responses: ModelResponse[]): AiProvider {
  return { complete: async (_request, signal) => {
    if (signal.aborted) { throw new AiError("timeout") }
    const response = responses.shift()
    if (!response) { throw new AiError("invalid_response") }
    return response
  } }
}

export default async function aiPolicySmoke(): Promise<void> {
  if (process.argv.slice(2).filter((arg) => arg !== "--").length ||
    JSON.parse(fs.readFileSync("package.json", "utf8")).name !== "@dtc/backend") { throw new AiError("configuration") }
  const repo = path.resolve(process.cwd(), "../..")
  const devFile = path.join(repo, "ai-evals/cases/dev.jsonl")
  const dev = fs.readFileSync(devFile, "utf8").trim().split("\n").map((line) => EvalCaseSchema.parse(JSON.parse(line)))
  const policy = dev.find((item) => item.id === "dev-005")
  const product = dev.find((item) => item.id === "dev-001")
  if (!policy || !product) { throw new AiError("configuration") }
  const combined = EvalCaseSchema.parse({
    ...product, id: "smoke-p03-combined", family: "smoke-p03-combined-demo",
    turns: [{ message: "Tìm áo thun trắng dưới 30 USD và cho biết chính sách đổi trả demo." }],
    expected: { ...product.expected, mustUseKnowledgeTool: true,
      allowedPassageIds: [citation.passageId], requiredPassageIds: [citation.passageId] },
  })
  const missing = EvalCaseSchema.parse({
    ...policy, id: "smoke-p03-missing-source", family: "smoke-p03-missing-source-demo",
    turns: [{ message: "Có chính sách demo giao tàu vũ trụ không?" }],
    expected: { ...policy.expected, allowedPassageIds: [], requiredPassageIds: [] },
  })
  const commonPlan = { resetConditions: false, quantity: 1, clarification: null }
  const retrieve = { id: "smoke_policy", name: "knowledge_retrieve", arguments: { query: "đổi trả", limit: 3 } }
  const scripts = [
    { item: policy, responses: [
      json({ ...commonPlan, branch: "policy", conditionsUpdate: {}, policyQuery: "đổi trả" }), tools([retrieve]),
      json({ version: "support-evidence-v1", status: "supported", claims: [{ text: policies.passages[0].text, citation }] }),
    ] },
    { item: combined, responses: [
      json({ ...commonPlan, branch: "combined", conditionsUpdate: query, policyQuery: "đổi trả" }),
      tools([{ id: "smoke_search", name: "catalog_search", arguments: query }]),
      tools([{ id: "smoke_quote", name: "commerce_quote", arguments: { variantIds: ["fixture-variant-001-a"], quantity: 1 } }]),
      json({ version: "advisor-evidence-v1", mode: "recommend", status: "selected",
        products: [{ productId: "fixture-product-001", variantId: "fixture-variant-001-a", factRef: products.products[0].evidence,
          quoteRef: products.products[0].variants[0].offers[0].evidence }],
        policy: { version: "support-evidence-v1", status: "supported", claims: [{ text: policies.passages[0].text, citation }] } }),
    ] },
    { item: missing, responses: [
      json({ ...commonPlan, branch: "policy", conditionsUpdate: {}, policyQuery: "giao tàu vũ trụ" }),
      tools([{ ...retrieve, arguments: { query: "giao tàu vũ trụ", limit: 3 } }]),
    ] },
  ]
  const runId = `p03-policy-offline-${new Date().toISOString().replace(/[^0-9]/g, "")}`
  const dir = path.join(repo, "ai-evals/runs", runId)
  fs.mkdirSync(dir, { recursive: true })
  const hash = (file: string) => createHash("sha256").update(fs.readFileSync(file)).digest("hex")
  fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({
    runId, configurationId: "B1", kind: "additional-scripted-smoke-not-benchmark", providerKind: "scripted-offline",
    adapter: "fixture", retrieval: RETRIEVAL_CONFIG, sourceHashes: sourceHashes(path.join(process.cwd(), "src/lib/ai")),
    scriptHash: hash(path.join(process.cwd(), "src/scripts/ai-policy-smoke.ts")),
    hashes: { dev: hash(devFile), policies: hash(path.join(process.cwd(), "src/lib/ai/fixtures/policies.json")),
      products: hash(path.join(process.cwd(), "src/lib/ai/fixtures/products.json")), lockfile: hash(path.join(repo, "pnpm-lock.yaml")) },
    promptVersions: { coordinator: COORDINATOR_PROMPT_VERSION, product: PRODUCT_PROMPT_VERSION,
      advisor: ADVISOR_PROMPT_VERSION, support: SUPPORT_PROMPT_VERSION },
    node: process.version, semanticAudit: "pending", heldOutExecuted: false,
    ceilings: { modelAttempts: 4, toolCalls: 6, retries: 1, deadlineMs: 20000 },
    selectedCaseIds: scripts.map((script) => script.item.id),
    smokeCases: scripts.map((script) => script.item), costUsd: null,
  }, null, 2) + "\n")
  const records: Awaited<ReturnType<typeof runScenario>>[] = []
  for (const script of scripts) {
    const record = await runScenario(script.item, () => scripted(script.responses), "B1")
    records.push(record)
    fs.appendFileSync(path.join(dir, "records.jsonl"), JSON.stringify(record) + "\n")
  }
  const summary = { runId, scenarios: records.length, hardConstraintPassCases: records.filter((r) => r.hardConstraintsPassed).length,
    errorCases: records.filter((r) => r.turns.some((turn) => turn.errorCode)).length, overallTaskSuccess: null,
    semanticAudit: "pending", costUsd: null, providerKind: "scripted-offline", heldOutExecuted: false, outputDir: dir }
  fs.writeFileSync(path.join(dir, "summary.json"), JSON.stringify(summary, null, 2) + "\n")
  fs.writeFileSync(path.join(dir, "review.md"), ["# P03 policy/combined offline smoke", "",
    "Scripted provider, application/tool/fixture thật. Không phải live LLM hoặc benchmark chất lượng.", "",
    ...records.flatMap((record) => [`## ${record.caseId}`, "", "```json",
      JSON.stringify(record, null, 2).replace(/`/g, "\\u0060"), "```", ""]),
  ].join("\n"))
  console.log(JSON.stringify(summary))
  if (summary.hardConstraintPassCases !== summary.scenarios) { process.exitCode = 1 }
}

if (require.main === module) { aiPolicySmoke().catch(printSafeRunnerError) }
