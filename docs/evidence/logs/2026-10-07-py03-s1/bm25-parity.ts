import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
const { Bm25Index } = require(resolve("src/lib/ai/retrieval/bm25"))
const fixture = JSON.parse(readFileSync(resolve("src/lib/ai/fixtures/policies.json"), "utf8"))
const cases = JSON.parse(readFileSync(resolve("../../ai-evals/cases/retrieval-dev.json"), "utf8")).cases
if (!Array.isArray(cases) || cases.some((c: any) => c.split !== "dev")) { throw new Error("DEV_ONLY_REQUIRED") }
const index = new Bm25Index(fixture.passages)
const rows = cases.map((item: any) => ({ id: item.id, query: item.query, ranked: index.rank(item.query) }))
writeFileSync(resolve("../../docs/evidence/logs/2026-10-07-py03-s1/bm25-ts-golden.json"), JSON.stringify({ level: "TS-lexical-dev-baseline", passages: fixture.passages, rows }, null, 2) + "\n")
console.log("TS dev rankings:", rows.length)
