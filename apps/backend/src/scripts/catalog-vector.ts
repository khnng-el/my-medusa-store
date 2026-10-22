import fs from "node:fs"
import path from "node:path"
import { loadE5Local } from "../lib/ai/embeddings/e5-local"
import { AiError } from "../lib/ai/errors"
import { CatalogRecordSchema } from "../lib/catalog/schema"
import { indexCatalog, ProductVectorStore, searchProducts } from "../lib/catalog/vector"

// Index the real catalog into Qdrant (index) or run a semantic query against it (search). No LLM calls.
//   ts-node src/scripts/catalog-vector.ts index [--file f] [--url http://127.0.0.1:56333] [--collection catalog_products_v1]
//   ts-node src/scripts/catalog-vector.ts search "<query>" [--limit 5] [--category quần áo] [--max-price 30]
function flag(args: string[], name: string, fallback?: string): string | undefined {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== "--")
  const [command, ...rest] = args
  const url = flag(args, "--url", "http://127.0.0.1:56333")!
  const collection = flag(args, "--collection", "catalog_products_v1")!
  const embedding = await loadE5Local()
  try {
    const store = new ProductVectorStore(url, collection, embedding.model.dimension)
    if (command === "index") {
      const file = flag(args, "--file", path.resolve(process.cwd(), "../../data/catalog/amazon-fashion-subset.jsonl"))!
      const records = fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => CatalogRecordSchema.parse(JSON.parse(l)))
      const count = await indexCatalog(store, embedding, records)
      console.log(JSON.stringify({ indexed: count, collection, embedding: embedding.model.id, llmCalls: 0 }))
    } else if (command === "search" && rest[0]) {
      const maxPrice = flag(args, "--max-price")
      const hits = await searchProducts(store, embedding, rest[0], Number(flag(args, "--limit", "5")), {
        category: flag(args, "--category"), maxPriceUsd: maxPrice === undefined ? undefined : Number(maxPrice) })
      for (const h of hits) { console.log(`${h.score.toFixed(3)}  ${h.category.padEnd(10)} ${String(h.priceUsd).padStart(7)} USD  ${h.title.slice(0, 80)}  [${h.handle}]`) }
    } else { throw new Error("usage: index | search <query>") }
  } finally { await embedding.dispose() }
}
main().catch((e) => { console.error(`catalog-vector failed: ${e instanceof AiError ? e.code : e instanceof Error ? e.message : "unknown"}`); process.exitCode = 1 })
