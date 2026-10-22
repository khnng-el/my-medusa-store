import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import { loadEnv } from "@medusajs/framework/utils"
import { FixtureCatalog } from "./adapters/fixture-catalog"
import { FixtureCommerce } from "./adapters/fixture-commerce"
import { FixtureKnowledge } from "./adapters/fixture-knowledge"
import { runBaseline } from "./baseline"
import { runMultiAgent } from "./orchestrator"
import { runMultiAgentNoAdvisor } from "./orchestrator-b2"
import { NO_ADVISOR_COMPOSER_VERSION } from "./no-advisor"
import { Budget } from "./budget"
import { IdSchema } from "./contracts"
import type { AiProvider, ConversationState, ModelResponse, RunContext } from "./contracts"
import { AiError } from "./errors"
import type { ProductTaskResult } from "./agent-contracts"
import { COMMERCE_SEMANTICS_VERSION } from "./commerce-semantics"
import { HANDOFF_VERSION } from "./handoff"
import { EvalCaseSchema, scoreHardConstraints, validateCaseSet } from "./evaluation"
import type { EvalCase, ObservedEvidence } from "./evaluation"
import { BASELINE_PROMPT, BASELINE_PROMPT_VERSION } from "./prompts/baseline"
import { COORDINATOR_PROMPT, COORDINATOR_PROMPT_VERSION } from "./prompts/coordinator"
import { PRODUCT_PROMPT, PRODUCT_PROMPT_VERSION } from "./prompts/product"
import { ADVISOR_PROMPT, ADVISOR_PROMPT_VERSION } from "./prompts/advisor"
import { SUPPORT_PROMPT, SUPPORT_PROMPT_VERSION } from "./prompts/support"
import { RETRIEVAL_CONFIG } from "./retrieval/bm25"
import { DeepSeekProvider } from "./provider"
import { gatewayFromEnv, loadGatewayEnv } from "./gateway-provider"
import type { GatewayProvider } from "./gateway-provider"
import { Telemetry } from "./telemetry"
import { assertHeldOutAllowed, HELD_OUT_MIN_REMAINING_CALLS } from "./evaluation-held-out"
import { RecordingProvider } from "./evaluation-diagnostics"

function sha256(content: string | Buffer): string {
  return createHash("sha256").update(content).digest("hex")
}

function readCases(file: string): EvalCase[] {
  return fs.readFileSync(file, "utf8").trim().split("\n").map((line) => EvalCaseSchema.parse(JSON.parse(line)))
}

export function sourceHashes(dir: string, prefix = ""): Record<string, string> {
  return Object.fromEntries(fs.readdirSync(dir).sort().flatMap((name) => {
    const file = path.join(dir, name)
    const relative = `${prefix}${name}`
    if (fs.statSync(file).isDirectory()) {
      return Object.entries(sourceHashes(file, `${relative}/`))
    }
    return /\.(ts|json)$/.test(name) ? [[relative, sha256(fs.readFileSync(file))]] : []
  }))
}

export type EvalConfiguration = "B0" | "B1" | "B2"
const EXECUTORS = { B0: runBaseline, B1: runMultiAgent, B2: runMultiAgentNoAdvisor } as const

export async function runScenario(item: EvalCase, makeProvider: () => AiProvider, configurationId: EvalConfiguration = "B0") {
  let state: ConversationState = { conditions: null, history: [] }
  const turns: Array<Record<string, unknown>> = []
  let passed = true
  for (const [index, turn] of item.turns.entries()) {
    const evidence: ObservedEvidence = { facts: [], quotes: [], passages: [] }
    const catalog = new FixtureCatalog()
    const commerce = new FixtureCommerce()
    const knowledge = new FixtureKnowledge()
    const budget = new Budget()
    const telemetry = new Telemetry()
    const recorder = new RecordingProvider(makeProvider())
    const context: RunContext = {
      traceId: `${item.id}-turn-${index + 1}`, configurationId, state,
      sales: item.context, provider: recorder, budget, telemetry,
      catalog: {
        search: async (query, sales) => { const facts = await catalog.search(query, sales); evidence.facts.push(...facts); return facts },
        getProducts: async (ids, sales) => { const facts = await catalog.getProducts(ids, sales); evidence.facts.push(...facts); return facts },
      },
      commerce: { quote: async (ids, sales, quantity) => {
        const quotes = await commerce.quote(ids, sales, quantity); evidence.quotes.push(...quotes); return quotes
      } },
      knowledge: { retrieve: async (query, limit) => {
        const passages = await knowledge.retrieve(query, limit); evidence.passages.push(...passages); return passages
      } },
    }
    try {
      const result = await EXECUTORS[configurationId](turn.message, context)
      const score = scoreHardConstraints(turn.expected ?? item.expected, result, evidence, telemetry.events)
      turns.push({ index: index + 1, message: turn.message, result, evidence, trace: telemetry.events,
        usage: budget.summary(), hardConstraints: score, errorCode: null, semanticAudit: "pending",
        // Sanitized model exchanges are kept only for turns that did not pass, so they can be diagnosed without a rerun.
        ...(score.passed ? {} : { diagnostics: recorder.exchanges() }) })
      passed = passed && score.passed
      state = result.nextState
    } catch (error) {
      const code = error instanceof AiError ? error.code : "invalid_output"
      turns.push({ index: index + 1, message: turn.message, result: null, evidence,
        trace: telemetry.events, usage: budget.summary(), hardConstraints: null,
        errorCode: code, semanticAudit: "pending", diagnostics: recorder.exchanges() })
      passed = false
      break
    }
  }
  return { caseId: item.id, family: item.family, configurationId, context: item.context, adapter: "fixture",
    scheduledTurns: item.turns.length, attemptedTurns: turns.length, hardConstraintsPassed: passed, turns }
}

function scriptedOfflineProvider(configurationId: EvalConfiguration): AiProvider {
  let step = 0
  return { complete: async (request): Promise<ModelResponse> => {
    step++
    const common = { model: "scripted-offline", usage: { inputTokens: null, outputTokens: null } }
    const query = { terms: ["áo thun"], attributes: { color: ["trắng"] },
      maxBudget: { amount: "30.00", currency: "USD" }, productIds: [], limit: 5 }
    if (configurationId !== "B0" && step === 1) {
      return { ...common, finishReason: "stop", toolCalls: [], content: JSON.stringify({
        branch: "product", conditionsUpdate: query, resetConditions: false,
        quantity: 1, policyQuery: null, clarification: null,
      }) }
    }
    const toolStep = step - (configurationId !== "B0" ? 1 : 0)
    if (toolStep === 1) {
      return { ...common, content: null, finishReason: "tool_calls", toolCalls: [{
        id: "offline_search", name: "catalog_search", arguments: {
          ...query,
        },
      }] }
    }
    if (toolStep === 2) {
      return { ...common, content: null, finishReason: "tool_calls", toolCalls: [{
        id: "offline_quote", name: "commerce_quote", arguments: { variantIds: ["fixture-variant-001-a"], quantity: 1 },
      }] }
    }
    if (configurationId === "B1") {
      const input = JSON.parse(request.messages.at(-1)?.content ?? "{}")
      const facts = input.evidence.facts as ProductTaskResult["facts"]
      const quotes = input.evidence.quotes as ProductTaskResult["quotes"]
      const products = facts.flatMap((fact) => {
        const quote = quotes.find((quote) => quote.productId === fact.productId)
        return quote ? [{ productId: fact.productId, variantId: quote.variantId, factRef: fact.evidence, quoteRef: quote.evidence }] : []
      })
      return { ...common, finishReason: "stop", toolCalls: [], content: JSON.stringify({ version: "advisor-evidence-v1", mode: "recommend",
        status: products.length ? "selected" : facts.length ? "insufficient" : "no-match", products,
        policy: { version: "support-evidence-v1", status: "insufficient", claims: [] } }) }
    }
    return { ...common, finishReason: "stop", toolCalls: [], content: JSON.stringify({
      reply: "OFFLINE SCRIPTED DEMO: áo thun trắng có quote demo 29.99 USD cho 1 chiếc, available. Chưa gọi LLM thật.",
      productIds: ["fixture-product-001"], citations: [],
    }) }
  } }
}

export async function runEvaluation(rawArgs: string[]): Promise<void> {
  const args = rawArgs.filter((arg) => arg !== "--")
  let limit = 20
  let validate = false
  let offline = false
  let heldOutSplit = false
  let limitGiven = false
  let configurationId: EvalConfiguration = "B0"
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--validate") { validate = true }
    else if (args[i] === "--offline-smoke") { offline = true }
    else if (args[i] === "--split") {
      const value = args[++i]
      if (value !== "dev" && value !== "held-out") { throw new AiError("configuration") }
      heldOutSplit = value === "held-out"
    }
    else if (args[i] === "--configuration") {
      const value = args[++i]
      if (value !== "B0" && value !== "B1" && value !== "B2") { throw new AiError("configuration") }
      configurationId = value
    }
    else if (args[i] === "--limit") {
      const raw = args[++i] ?? ""
      if (!/^\d+$/.test(raw)) { throw new AiError("configuration") }
      limit = Number(raw)
      limitGiven = true
      if (limit < 1 || limit > 60) { throw new AiError("configuration") }
    } else { throw new AiError("configuration") }
  }
  if (validate && offline) { throw new AiError("configuration") }
  if (heldOutSplit && (validate || offline || limitGiven)) { throw new AiError("configuration") }
  if (JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf8")).name !== "@dtc/backend") {
    throw new AiError("configuration")
  }
  const repo = path.resolve(process.cwd(), "../..")
  const evalRoot = path.join(repo, "ai-evals")
  const devFile = path.join(evalRoot, "cases/dev.jsonl")
  const heldFile = path.join(evalRoot, "cases/held-out.jsonl")
  const dev = readCases(devFile)
  const split = validateCaseSet(dev, readCases(heldFile))
  const prompts = configurationId === "B0" ? { baseline: BASELINE_PROMPT } : configurationId === "B2" ? {
    coordinator: COORDINATOR_PROMPT, product: PRODUCT_PROMPT, support: SUPPORT_PROMPT,
  } : {
    coordinator: COORDINATOR_PROMPT, product: PRODUCT_PROMPT, advisor: ADVISOR_PROMPT, support: SUPPORT_PROMPT,
  }
  const promptVersion = configurationId === "B0" ? BASELINE_PROMPT_VERSION : configurationId === "B2" ? "b2-pl12-v2" : "b1-pl12-v2"
  const promptVersions = configurationId === "B0" ? { baseline: BASELINE_PROMPT_VERSION } : configurationId === "B2" ? {
    coordinator: COORDINATOR_PROMPT_VERSION, product: PRODUCT_PROMPT_VERSION, support: SUPPORT_PROMPT_VERSION,
    composer: NO_ADVISOR_COMPOSER_VERSION,
  } : {
    coordinator: COORDINATOR_PROMPT_VERSION, product: PRODUCT_PROMPT_VERSION, advisor: ADVISOR_PROMPT_VERSION,
    support: SUPPORT_PROMPT_VERSION,
  }
  const handoffFiles = configurationId === "B2" ? ["handoff.ts", "orchestrator-b2.ts", "no-advisor.ts"] : ["handoff.ts", "orchestrator.ts"]
  const hashes = {
    dev: sha256(fs.readFileSync(devFile)), heldOut: sha256(fs.readFileSync(heldFile)),
    products: sha256(fs.readFileSync(path.join(process.cwd(), "src/lib/ai/fixtures/products.json"))),
    policies: sha256(fs.readFileSync(path.join(process.cwd(), "src/lib/ai/fixtures/policies.json"))),
    prompt: sha256(configurationId === "B0" ? BASELINE_PROMPT : JSON.stringify(prompts)),
    retrieval: sha256(JSON.stringify({ config: RETRIEVAL_CONFIG,
      sources: ["retrieval/bm25.ts", "retrieval/normalize.ts", "adapters/fixture-knowledge.ts"]
        .map((file) => fs.readFileSync(path.join(process.cwd(), "src/lib/ai", file), "utf8")),
    })),
    lockfile: sha256(fs.readFileSync(path.join(repo, "pnpm-lock.yaml"))),
    semantics: sha256(JSON.stringify(["contracts.ts", "agent-contracts.ts", "commerce-semantics.ts", "money.ts",
      "validation.ts", "adapters/fixture-catalog.ts", "tools/catalog.ts", "tools/commerce.ts"]
      .map((file) => fs.readFileSync(path.join(process.cwd(), "src/lib/ai", file), "utf8")))),
    handoff: configurationId !== "B0" ? sha256(JSON.stringify(handoffFiles
      .map((file) => fs.readFileSync(path.join(process.cwd(), "src/lib/ai", file), "utf8")))) : null,
  }
  const manifestVersion = `pl12-${configurationId.toLowerCase()}-split-v1`
  const manifestPath = path.join(evalRoot, "manifests", `${manifestVersion}.json`)
  if (validate) {
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true })
    fs.writeFileSync(manifestPath, JSON.stringify({ version: manifestVersion, status: "provisional",
      generatedAt: new Date().toISOString(), configurationId, promptVersion, promptVersions,
      semanticVersion: COMMERCE_SEMANTICS_VERSION,
      handoffVersion: configurationId !== "B0" ? HANDOFF_VERSION : null,
      retrieval: RETRIEVAL_CONFIG, hashes, ...split,
      familyReview: "synthetic scenario groups; semantic near-duplicate review remains a P05 freeze gate",
      heldOutModelRuns: 0,
    }, null, 2) + "\n")
    console.log(`Validated ${split.devCount} dev / ${split.heldOutCount} held-out cases; model runs: 0`)
    return
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  if (JSON.stringify(manifest.hashes) !== JSON.stringify(hashes)) { throw new AiError("configuration") }

  let makeProvider: () => AiProvider
  let model: string
  let gateway: GatewayProvider | null = null
  let gatewayHost: string | null = null
  let gatewayBefore: { used: number; remaining: number; limit: number } | null = null
  if (offline) {
    makeProvider = () => scriptedOfflineProvider(configurationId)
    model = "scripted-offline"
  } else {
    loadEnv("development", process.cwd())
    // A dedicated .env.gateway (git-ignored) may select the OpenAI-compatible gateway; otherwise DeepSeek as before.
    const gatewayEnv = { ...process.env, ...loadGatewayEnv(path.join(process.cwd(), ".env.gateway")) }
    if (gatewayEnv.AI_PROVIDER === "openai-compatible") {
      gateway = gatewayFromEnv(gatewayEnv, path.join(evalRoot, "budget/gateway-ledger.jsonl"))
      gatewayHost = new URL(String(gatewayEnv.AI_GATEWAY_BASE_URL)).hostname
      gatewayBefore = gateway.ledgerStatus()
      model = gateway.requestedModel
      const client = gateway
      makeProvider = () => client
    } else {
      if ((process.env.AI_PROVIDER ?? "deepseek") !== "deepseek") { throw new AiError("configuration") }
      const apiKey = process.env.DEEPSEEK_API_KEY ?? ""
      model = process.env.AI_MODEL ?? "deepseek-flash"
      const client = new DeepSeekProvider({ apiKey, model })
      makeProvider = () => client
    }
  }
  const ceilings = { modelAttempts: 4, toolCalls: 6, retries: 1, deadlineMs: 20000 }
  const generation = { thinking: gateway ? "not-sent" : "disabled", temperature: 0.2, maxOutputTokens: 1536 }
  let protocolSha256: string | null = null
  if (heldOutSplit) {
    if (!gateway) { throw new AiError("configuration") }
    const runsDir = path.join(evalRoot, "runs")
    const existingHeldOutRuns = fs.readdirSync(runsDir).flatMap((name) => {
      const file = path.join(runsDir, name, "manifest.json")
      if (!fs.existsSync(file)) { return [] }
      const m = JSON.parse(fs.readFileSync(file, "utf8")) as { configurationId: string; heldOutExecuted?: boolean }
      return m.heldOutExecuted === true ? [{ configurationId: m.configurationId }] : []
    })
    const frozenFile = path.join(evalRoot, "manifests/protocol/evaluation-protocol-v1.frozen.json")
    if (!fs.existsSync(frozenFile)) { throw new AiError("configuration") }
    const protocol = assertHeldOutAllowed({
      protocol: JSON.parse(fs.readFileSync(frozenFile, "utf8")),
      texts: { devText: fs.readFileSync(devFile, "utf8"), heldText: fs.readFileSync(heldFile, "utf8"),
        memoryText: fs.existsSync(path.join(evalRoot, "cases/memory-dev.jsonl"))
          ? fs.readFileSync(path.join(evalRoot, "cases/memory-dev.jsonl"), "utf8") : undefined },
      configurationId, promptVersion, model, generation, ceilings, existingHeldOutRuns,
    })
    protocolSha256 = protocol.protocolSha256 ?? null
  }
  const heldCases = heldOutSplit ? readCases(heldFile) : []
  const selected = heldOutSplit ? heldCases : offline ? dev.slice(0, 1) : dev.slice(0, limit)
  const runId = `pl12-${configurationId.toLowerCase()}-${heldOutSplit ? "held" : offline ? "offline" : "dev"}-${new Date().toISOString().replace(/[^0-9]/g, "")}`
  IdSchema.parse(runId)
  const runDir = path.join(evalRoot, "runs", runId)
  fs.mkdirSync(path.dirname(runDir), { recursive: true })
  fs.mkdirSync(runDir)
  const runManifest = {
    runId, configurationId, adapter: "fixture", providerKind: offline ? "scripted-offline" : "live-candidate",
    model, pricingVerifiedForRun: false, costUsd: null, promptVersion, promptVersions,
    semanticVersion: COMMERCE_SEMANTICS_VERSION,
    handoffVersion: configurationId !== "B0" ? HANDOFF_VERSION : null,
    configurationScope: "PL-01 fixture evaluation; P03 session persistence verified separately, not exercised by this runner",
    retrieval: RETRIEVAL_CONFIG,
    hashes, sourceHashes: sourceHashes(path.join(process.cwd(), "src/lib/ai")),
    runnerHash: sha256(fs.readFileSync(path.join(process.cwd(), "src/lib/ai/evaluation-runner.ts"))),
    node: process.version, selectedCaseIds: selected.map((c) => c.id),
    generation,
    ...(gateway ? { gateway: { kind: "openai-compatible", host: gatewayHost, requestedModel: gateway.requestedModel, ledgerBefore: gatewayBefore } } : {}),
    ceilings,
    semanticAudit: "pending", heldOutExecuted: heldOutSplit,
    ...(heldOutSplit ? { split: "held-out", frozen: true, protocolSha256 } : {}),
  }
  fs.writeFileSync(path.join(runDir, "manifest.json"), JSON.stringify(runManifest, null, 2) + "\n")
  const records: Awaited<ReturnType<typeof runScenario>>[] = []
  let incomplete = false
  for (const item of selected) {
    // Stop instead of recording budget exhaustion as agent failures; the run is then marked incomplete.
    if (heldOutSplit && gateway && gateway.ledgerStatus().remaining < HELD_OUT_MIN_REMAINING_CALLS) { incomplete = true; break }
    const record = await runScenario(item, makeProvider, configurationId)
    records.push(record)
    fs.appendFileSync(path.join(runDir, "records.jsonl"), JSON.stringify(record) + "\n")
    console.log(`${item.id}: ${record.hardConstraintsPassed ? "hard constraints pass" : "needs review"}`)
  }
  const summary = {
    runId, providerKind: runManifest.providerKind, scenarios: selected.length,
    hardConstraintPassCases: records.filter((r) => r.hardConstraintsPassed).length,
    errorCases: records.filter((r) => r.turns.some((turn) => turn.errorCode)).length,
    overallTaskSuccess: null, semanticAudit: "pending", costUsd: null,
    heldOutExecuted: heldOutSplit, ...(heldOutSplit ? { incomplete, completedScenarios: records.length } : {}), outputDir: runDir,
    ...(gateway ? { gateway: { requestedModel: gateway.requestedModel, reportedModels: gateway.reportedModels(), ledger: gateway.ledgerStatus() } } : {}),
  }
  fs.writeFileSync(path.join(runDir, "summary.json"), JSON.stringify(summary, null, 2) + "\n")
  const review = [`# ${configurationId} review output`, "", `Run: ${runId}. Provider: ${runManifest.providerKind}.`, "",
    offline ? "Scripted offline smoke: chưa gọi LLM thật, không dùng làm evidence chất lượng AI." : "Live dev candidate: cần human audit trước acceptance.", "",
    "Kiểm tra mỗi lượt: đúng nhu cầu/budget/quantity? Có nói rõ giá/stock unknown? Nguồn policy có hỗ trợ claim? Có giữ điều kiện nhiều lượt? Không chỉ chấm theo hard constraints.", "",
    ...records.flatMap((record) => [`## ${record.caseId}`, "", "```json",
      JSON.stringify(record, null, 2).replace(/`/g, "\\u0060"), "```", ""]),
  ].join("\n")
  fs.writeFileSync(path.join(runDir, "review.md"), review)
  console.log(JSON.stringify(summary))
  if (summary.errorCases || incomplete) { process.exitCode = 1 }
}

export function printSafeRunnerError(error: unknown): void {
  console.error(`AI runner failed: ${error instanceof AiError ? error.code : "configuration"}`)
  process.exitCode = 1
}
