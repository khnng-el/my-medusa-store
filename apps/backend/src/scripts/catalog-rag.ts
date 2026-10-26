import fs from "node:fs"
import path from "node:path"
import { loadE5Local } from "../lib/ai/embeddings/e5-local"
import { AiError } from "../lib/ai/errors"
import { CatalogRetriever, buildIndex, embedFitting, PLAIN, ROBUST } from "../lib/catalog/rag/pipeline"
import type { Mode, Robustness } from "../lib/catalog/rag/pipeline"
import { ChunkStore } from "../lib/catalog/rag/store"
import { relevantSet, summarize } from "../lib/catalog/rag/eval"
import { noAccent, typo } from "../lib/catalog/rag/variants"
import type { QuerySpec } from "../lib/catalog/rag/eval"
import { loadCatalog } from "../lib/catalog/load"
import { readIntent } from "../lib/catalog/rag/intent"
import { CHUNKER_VERSION } from "../lib/catalog/rag/chunk"
import { traitsOf } from "../lib/catalog/traits"
import { audienceOf, placeProduct } from "../lib/catalog/taxonomy"
import type { Traits } from "../lib/catalog/traits"

// Catalog RAG over Qdrant (chunked, local E5, hybrid with BM25). No LLM calls.
//   index  [--file f] [--translations f | --english] [--url http://127.0.0.1:56333]   (defaults: $CATALOG_FILE, $CATALOG_TRANSLATIONS, else Amazon)
//   search "<query>" [--limit 5] [--mode dense|sparse|hybrid] [--category quần áo] [--max-price 30]   (gender and dress/skirt words filter, as in the agent)
//   traits [--no-filter]             share of the top 10 with the asked pattern/sleeve/occasion (ai-evals/cases/catalog-traits-v1.json)
//   eval   [--file f] [--out dir]    compares whole-product dense, chunk dense, BM25 and hybrid on ai-evals/cases/catalog-retrieval-dev.json
const repo = path.resolve(process.cwd(), "../..")
const flag = (args: string[], name: string, fallback?: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback }

const cosine = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0) // E5 vectors are L2-normalized

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== "--")
  const [command, ...rest] = args
  const url = flag(args, "--url", "http://127.0.0.1:56333")!
  const file = flag(args, "--file", process.env.CATALOG_FILE || path.join(repo, "data/catalog/amazon-fashion-subset.jsonl"))!
  const embedding = await loadE5Local()
  try {
    const store = new ChunkStore(url, embedding.model.dimension)
    const translations = flag(args, "--translations", process.env.CATALOG_TRANSLATIONS || path.join(repo, "data/catalog/translations-vi.jsonl"))!
    const records = args.includes("--english") ? loadCatalog(file) : loadCatalog(file, translations)
    if (command === "index") {
      console.log(JSON.stringify({ ...(await buildIndex(store, embedding, records)), llmCalls: 0 }))
    } else if (command === "search" && rest[0]) {
      const retriever = new CatalogRetriever(records, store, embedding)
      const maxPrice = flag(args, "--max-price")
      const hits = await retriever.retrieve(rest[0], { limit: Number(flag(args, "--limit", "5")), mode: flag(args, "--mode", "hybrid") as Mode,
        filter: { category: flag(args, "--category"), maxPriceUsd: maxPrice === undefined ? undefined : Number(maxPrice), ...readIntent(rest[0]) } })
      for (const h of hits) {
        console.log(`${h.score.toFixed(4)}  ${h.category.padEnd(10)} ${String(h.priceUsd).padStart(7)} USD  ${h.title.slice(0, 70)}  [${h.handle}]`)
        for (const e of h.evidence) { console.log(`        - ${e.kind}: ${e.text.slice(0, 110).replace(/\s+/g, " ")}`) }
      }
    } else if (command === "eval") {
      const spec = JSON.parse(fs.readFileSync(path.join(repo, "ai-evals/cases/catalog-retrieval-dev.json"), "utf8")) as { version: string; queries: QuerySpec[] }
      const retriever = new CatalogRetriever(records, store, embedding)
      const docVectors: number[][] = []
      for (const r of records) {
        const t = r.vi ?? r
        docVectors.push(await embedFitting(embedding, `${t.title}. ${t.description} ${t.features.join("; ")}`.slice(0, 1200), "document"))
      }
      const systems: Record<string, (q: string) => Promise<string[]>> = {
        "whole-product dense (baseline)": async (q) => { const v = await embedFitting(embedding, q, "query")
          return docVectors.map((d, i) => ({ id: records[i].sourceId, s: cosine(v, d) })).sort((a, b) => b.s - a.s).slice(0, 10).map((x) => x.id) },
        "chunk dense": async (q) => (await retriever.retrieve(q, { limit: 10, mode: "dense", robustness: PLAIN })).map((r) => r.sourceId),
        "bm25 (chunks)": async (q) => (await retriever.retrieve(q, { limit: 10, mode: "sparse", robustness: PLAIN })).map((r) => r.sourceId),
        "hybrid (RRF)": async (q) => (await retriever.retrieve(q, { limit: 10, mode: "hybrid", robustness: PLAIN })).map((r) => r.sourceId),
      }
      const usable = spec.queries.map((q) => ({ q, relevant: relevantSet(records, q) })).filter((x) => x.relevant.size >= 2 && x.relevant.size <= 80)
      const report: Record<string, unknown> = { version: spec.version, products: records.length, translated: records.filter((r) => r.vi).length,
        usedQueries: usable.length, droppedQueries: spec.queries.filter((q) => !usable.some((u) => u.q.id === q.id)).map((q) => q.id), results: {} }
      for (const lang of ["en", "vi"] as const) {
        const row: Record<string, unknown> = {}
        for (const [name, run] of Object.entries(systems)) {
          const rows: Array<{ ranked: string[]; relevant: Set<string> }> = []
          for (const { q, relevant } of usable) { rows.push({ ranked: await run(q[lang]), relevant }) }
          row[name] = summarize(rows)
        }
        (report.results as Record<string, unknown>)[lang] = row
      }
      const out = flag(args, "--out")
      if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2) + "\n") }
      console.log(JSON.stringify(report, null, 2))
    } else if (command === "robustness") {
      // Same relevance as eval; the Vietnamese query is perturbed (no accents, one typo) or replaced by a paraphrase.
      const spec = JSON.parse(fs.readFileSync(path.join(repo, "ai-evals/cases/catalog-retrieval-dev.json"), "utf8")) as { version: string; queries: QuerySpec[] }
      const variantsSpec = JSON.parse(fs.readFileSync(path.join(repo, "ai-evals/cases/catalog-retrieval-robustness.json"), "utf8")) as { version: string; paraphrases: Record<string, string> }
      const retriever = new CatalogRetriever(records, store, embedding)
      const usable = spec.queries.map((q) => ({ q, relevant: relevantSet(records, q) })).filter((x) => x.relevant.size >= 2 && x.relevant.size <= 80)
      const variants: Record<string, (q: QuerySpec) => string> = { vi: (q) => q.vi, noAccent: (q) => noAccent(q.vi), typo: (q) => typo(q.vi),
        paraphrase: (q) => variantsSpec.paraphrases[q.id] }
      const systems: Record<string, { mode: Mode; robustness: Robustness }> = {
        "dense": { mode: "dense", robustness: PLAIN }, "bm25": { mode: "sparse", robustness: PLAIN },
        "hybrid": { mode: "hybrid", robustness: PLAIN },
        "hybrid +accent": { mode: "hybrid", robustness: { ...PLAIN, accentAware: true } },
        "hybrid +accent +spelling": { mode: "hybrid", robustness: { ...PLAIN, accentAware: true, spelling: true } },
        "hybrid +all (synonyms)": { mode: "hybrid", robustness: ROBUST },
      }
      const results: Record<string, Record<string, unknown>> = {}
      for (const [name, make] of Object.entries(variants)) {
        results[name] = {}
        for (const [label, system] of Object.entries(systems)) {
          const rows: Array<{ ranked: string[]; relevant: Set<string> }> = []
          for (const { q, relevant } of usable) { rows.push({ ranked: (await retriever.retrieve(make(q), { limit: 10, ...system })).map((r) => r.sourceId), relevant }) }
          results[name][label] = summarize(rows)
        }
      }
      const report = { version: variantsSpec.version, base: spec.version, products: records.length, translated: records.filter((r) => r.vi).length,
        usedQueries: usable.length, examples: usable.slice(0, 3).map(({ q }) => Object.fromEntries(Object.entries(variants).map(([k, f]) => [k, f(q)]))), results }
      const out = flag(args, "--out")
      if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2) + "\n") }
      console.log(JSON.stringify(report, null, 2))
    } else if (command === "traits") {
      // vi-traits-v1: share of the top 10 whose source trait is the one asked for (unknown counts as not matching).
      const spec = JSON.parse(fs.readFileSync(path.join(repo, "ai-evals/cases/catalog-traits-v1.json"), "utf8")) as
        { version: string; queries: Array<{ id: string; q: string; key: keyof Traits; values: string[] }> }
      const retriever = new CatalogRetriever(records, store, embedding)
      const traits = new Map(records.map((r) => [r.sourceId, traitsOf(r)]))
      // shown: as RagCatalog does it, 20 candidates, pattern and sleeve filtered (a known other value is dropped, unknown
      // stays), products for the asked occasion first, the first 5 become cards. --no-filter: plain retrieval order.
      const noFilter = args.includes("--no-filter") // the agent before vi-traits-v1
      const rows: Array<{ id: string; hits: number; match: number; other: number; shown: number; shownMatch: number; possible: number }> = []
      for (const c of spec.queries) {
        const hits = await retriever.retrieve(c.q, { limit: 20, mode: "hybrid", filter: readIntent(c.q) })
        const valueOf = (id: string) => traits.get(id)?.[c.key]
        const top = hits.slice(0, 10).map((h) => valueOf(h.sourceId))
        const fits = (h: { sourceId: string }) => c.values.includes(valueOf(h.sourceId) ?? "")
        const ordered = noFilter || c.key !== "usage" ? hits : [...hits.filter(fits), ...hits.filter((h) => !fits(h))]
        const cards = ordered.filter((h) => noFilter || c.key === "usage" || !valueOf(h.sourceId) || fits(h)).slice(0, 5)
        rows.push({ id: c.id, hits: top.length, match: top.filter((v) => v && c.values.includes(v)).length,
          other: top.filter((v) => v && !c.values.includes(v)).length, shown: cards.length,
          shownMatch: cards.filter((h) => c.values.includes(valueOf(h.sourceId) ?? "")).length,
          // Products of the asked audience and kind that have the trait: the most the cards could show.
          possible: records.filter((r) => { const i = readIntent(c.q), a = audienceOf(r), sub = placeProduct(r).sub?.handle
            return c.values.includes(valueOf(r.sourceId) ?? "") && (!i.audience || !a || a === i.audience || a === "unisex") &&
              (!i.subcategories?.length || (sub !== undefined && i.subcategories.includes(sub))) }).length })
      }
      const mean = (f: (r: typeof rows[number]) => number) => Number((rows.reduce((s, r) => s + f(r), 0) / rows.length).toFixed(3))
      console.log(JSON.stringify({ version: spec.version, generation: CHUNKER_VERSION,
        meanMatchAt10: mean((r) => (r.hits ? r.match / r.hits : 0)), meanShownMatch: mean((r) => (r.shown ? r.shownMatch / r.shown : 0)),
        rows }, null, 2))
    } else { throw new Error("usage: index | search <query> | eval | robustness | traits") }
  } finally { await embedding.dispose() }
}
main().catch((e) => { console.error(`catalog-rag failed: ${e instanceof AiError ? e.code : e instanceof Error ? e.message : "unknown"}`); process.exitCode = 1 })
