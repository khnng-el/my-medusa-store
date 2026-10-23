import fs from "node:fs"
import path from "node:path"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { FixtureKnowledge } from "../lib/ai/adapters/fixture-knowledge"
import { MedusaCatalog } from "../lib/ai/adapters/medusa-catalog"
import { MedusaCommerce } from "../lib/ai/adapters/medusa-commerce"
import { askTurn } from "../lib/ai/ask"
import type { AskConfiguration } from "../lib/ai/ask"
import { loadE5Local } from "../lib/ai/embeddings/e5-local"
import { gatewayFromEnv, loadGatewayEnv } from "../lib/ai/gateway-provider"
import { assertCatalogTarget } from "../lib/catalog/guard"
import { loadCatalog } from "../lib/catalog/load"
import { CatalogRetriever, PLAIN } from "../lib/catalog/rag/pipeline"
import { ChunkStore } from "../lib/catalog/rag/store"
import { RagCatalog } from "../lib/catalog/rag-catalog"

// Ask the agent one question about the real fashion catalog (Medusa demo database + Qdrant RAG), through the gateway.
//   CATALOG_OWNER=catalogdemo1 DATABASE_URL=... medusa exec ./src/scripts/catalog-ask.ts "<question>" [B0|B1|B2]
// Every model call is counted in the ledger. Policies are still the demo policy fixture.
export default async function catalogAsk({ container, args }: ExecArgs) {
  const repo = path.resolve(process.cwd(), "../..")
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const marker = await pg.raw("select shobj_description(oid, 'pg_database') as marker from pg_database where datname = current_database()")
  assertCatalogTarget({ databaseUrl: process.env.DATABASE_URL ?? "", owner: process.env.CATALOG_OWNER ?? "", marker: marker.rows?.[0]?.marker ?? null })
  const [question, config = "B2"] = args
  if (!question?.trim() || !["B0", "B1", "B2"].includes(config)) { throw new Error("usage: catalog-ask.ts \"<question>\" [B0|B1|B2]") }
  const ids = JSON.parse(fs.readFileSync(path.join(repo, "data/catalog/ids.json"), "utf8")) as { salesChannelId: string; regionId: string }
  const sales = { regionId: ids.regionId, salesChannelId: ids.salesChannelId, currency: "USD" }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const resolve = async (handles: string[]) => {
    const { data } = await query.graph({ entity: "product", fields: ["id", "handle"], filters: { handle: handles } })
    return new Map((data as Array<{ id: string; handle: string }>).map((p) => [p.handle, p.id]))
  }
  const embedding = await loadE5Local()
  try {
    const records = loadCatalog(process.env.CATALOG_FILE || path.join(repo, "data/catalog/amazon-fashion-subset.jsonl"),
      process.env.CATALOG_TRANSLATIONS || path.join(repo, "data/catalog/translations-vi.jsonl"))
    const base = new CatalogRetriever(records, new ChunkStore(process.env.CATALOG_QDRANT_URL ?? "http://127.0.0.1:56333", embedding.model.dimension), embedding)
    // Records what the agent sends to retrieval, so CATALOG_ASK_COMPARE=1 can replay the same queries without the robustness
    // improvements (no model calls) and show both candidate lists.
    const seen: Array<{ query: string; options: Parameters<CatalogRetriever["retrieve"]>[1] }> = []
    const retriever = { retrieve: (query: string, options: Parameters<CatalogRetriever["retrieve"]>[1]) => { seen.push({ query, options }); return base.retrieve(query, options) } }
    // Warm up the local embedding model so its first, slow inference is not charged to the turn deadline.
    await embedding.embed(["khởi động"], "query")
    const env = { ...process.env, ...loadGatewayEnv(path.join(process.cwd(), ".env.gateway")) }
    const gateway = gatewayFromEnv(env, path.join(repo, "ai-evals/budget/gateway-ledger.jsonl"))
    const outcome = await askTurn({ message: question, configurationId: config as AskConfiguration, provider: gateway, state: { conditions: null, history: [] }, turn: 1,
      adapters: { catalog: new RagCatalog(new MedusaCatalog(container), retriever, resolve), commerce: new MedusaCommerce(container), knowledge: new FixtureKnowledge(), sales } })
    if (outcome.ok) {
      console.log(`\n${outcome.result.reply}\n(${config}, ${outcome.modelCalls} lần gọi model; sổ còn ${gateway.ledgerStatus().remaining})\n`)
    } else {
      // Sanitized trace only: stage, agent, status, duration and safe error codes; no prompts or replies.
      console.log(`[lỗi: ${outcome.errorCode}]`)
      for (const e of outcome.trace) { console.log(`  ${e.stage} ${e.agent ?? ""} ${e.status} ${e.durationMs}ms ${e.code ?? ""}`) }
    }
    if (process.env.CATALOG_ASK_COMPARE === "1") {
      for (const { query, options } of seen) {
        const [now, before] = [await base.retrieve(query, options), await base.retrieve(query, { ...options, robustness: PLAIN })]
        console.log(`\nTruy vấn agent gửi xuống RAG: "${query}" ${JSON.stringify(options?.filter ?? {})}`)
        console.log("  Cải tiến:", now.slice(0, 5).map((h) => h.title.slice(0, 40)).join(" | "))
        console.log("  Trước   :", before.slice(0, 5).map((h) => h.title.slice(0, 40)).join(" | "))
      }
    }
  } finally { await embedding.dispose() }
  // onnxruntime can abort while tearing down its threads at normal exit; leave explicitly once output is flushed.
  process.stdout.write("", () => process.exit(0))
}
