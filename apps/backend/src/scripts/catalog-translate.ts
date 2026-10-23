import fs from "node:fs"
import path from "node:path"
import { loadEnv } from "@medusajs/framework/utils"
import { AiError } from "../lib/ai/errors"
import { gatewayFromEnv, loadGatewayEnv } from "../lib/ai/gateway-provider"
import { loadCatalog } from "../lib/catalog/load"
import { checkTitles, checkTranslation, TITLES_PROMPT_VERSION, titlesRequest, TRANSLATION_PROMPT_VERSION, translationRequest } from "../lib/catalog/translate"
import type { CatalogRecord } from "../lib/catalog/schema"

// Translates the catalog subset to Vietnamese through the gateway, a few products per call. Resumable: products already in
// the translations file are skipped. Every call is counted in the ledger and stops at the cap; --max-calls bounds one run.
//   ts-node src/scripts/catalog-translate.ts [--subset f] [--out f] [--titles-only] [--batch 4|20] [--max-calls 10] [--max-tokens 4096]
const repo = path.resolve(process.cwd(), "../..")
const flag = (args: string[], name: string, fallback: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback }

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== "--")
  const titlesOnly = args.includes("--titles-only")
  const SUBSET = flag(args, "--subset", path.join(repo, "data/catalog/amazon-fashion-subset.jsonl"))
  const OUT = flag(args, "--out", path.join(repo, "data/catalog/translations-vi.jsonl"))
  const batchSize = Number(flag(args, "--batch", titlesOnly ? "20" : "4")), maxCalls = Number(flag(args, "--max-calls", "1000000"))
  loadEnv("development", process.cwd())
  const env = { ...process.env, ...loadGatewayEnv(path.join(process.cwd(), ".env.gateway")) }
  const gateway = gatewayFromEnv(env, path.join(repo, "ai-evals/budget/gateway-ledger.jsonl"), { maxOutputTokens: Number(flag(args, "--max-tokens", "4096")) })
  const pending = loadCatalog(SUBSET, OUT).filter((r) => !r.vi)
  const stats = { pending: pending.length, translated: 0, failedBatches: 0, calls: 0, inputTokens: 0, outputTokens: 0 }
  const queue: CatalogRecord[][] = []
  const attempts = new Map<string, number>()
  const givenUp: string[] = []
  const retryPool: CatalogRecord[] = []
  for (let i = 0; i < pending.length; i += batchSize) { queue.push(pending.slice(i, i + batchSize)) }
  while ((queue.length || retryPool.length) && stats.calls < maxCalls) {
    // Failed products are retried together in normal-size batches once the first pass is done.
    if (!queue.length) { queue.push(...Array.from({ length: Math.ceil(retryPool.length / batchSize) }, (_, i) => retryPool.slice(i * batchSize, (i + 1) * batchSize))); retryPool.length = 0 }
    const batch = queue.shift()!
    if (gateway.ledgerStatus().remaining < 1) { break }
    stats.calls++
    for (const r of batch) { attempts.set(r.sourceId, (attempts.get(r.sourceId) ?? 0) + 1) }
    try {
      const response = await gateway.complete(titlesOnly ? titlesRequest(batch) : translationRequest(batch), AbortSignal.timeout(120000))
      stats.inputTokens += response.usage.inputTokens ?? 0
      stats.outputTokens += response.usage.outputTokens ?? 0
      const checked = titlesOnly ? { ...checkTitles(response.content, batch), reason: null as string | null } : checkTranslation(response.content, batch)
      if (titlesOnly && checked.failed.length) { checked.reason = `items_failed:${checked.failed.length}` }
      if (checked.items.length) {
        fs.appendFileSync(OUT, checked.items.map((i) => JSON.stringify({ ...i, promptVersion: titlesOnly ? TITLES_PROMPT_VERSION : TRANSLATION_PROMPT_VERSION, model: gateway.requestedModel }) + "\n").join(""))
      }
      if (checked.reason) {
        // Kept under the ignored data directory only, to diagnose rejected replies without paying for another call.
        fs.mkdirSync(path.join(repo, "data/catalog/rejected"), { recursive: true })
        fs.writeFileSync(path.join(repo, "data/catalog/rejected", `${Date.now()}-${checked.reason.replace(/[^a-z0-9_]/gi, "_")}.txt`), response.content ?? "")
        console.log(`rejected ${checked.failed.length}/${batch.length}: ${checked.reason}`)
        // Each product gets at most two attempts; after that it keeps its English text.
        const retry = checked.failed.filter((r) => (attempts.get(r.sourceId) ?? 0) < 2)
        givenUp.push(...checked.failed.filter((r) => !retry.includes(r)).map((r) => r.sourceId))
        retryPool.push(...retry)
      }
      const items = checked.items
      stats.translated += items.length
    } catch (error) {
      const code = error instanceof AiError ? error.code : "unknown"
      // A truncated batch is split into halves; single products that fail are left for a later run.
      if (batch.length > 1 && code === "truncated") {
        const half = Math.ceil(batch.length / 2)
        queue.unshift(batch.slice(0, half), batch.slice(half))
      } else { stats.failedBatches++; givenUp.push(...batch.map((r) => r.sourceId)) }
      console.log(`batch of ${batch.length} failed: ${code}`)
    }
    if (stats.calls % 10 === 0) { console.log(JSON.stringify({ ...stats, ledger: gateway.ledgerStatus() })) }
  }
  console.log(JSON.stringify({ ...stats, givenUp: givenUp.length, remainingProducts: queue.reduce((s, b) => s + b.length, 0) + retryPool.length, ledger: gateway.ledgerStatus() }))
}
main().catch((e) => { console.error(`catalog-translate failed: ${e instanceof AiError ? e.code : e instanceof Error ? e.message : "unknown"}`); process.exitCode = 1 })
