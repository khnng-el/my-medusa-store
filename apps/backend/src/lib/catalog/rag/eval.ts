import type { CatalogRecord } from "../schema"
import { CATEGORY_LABELS } from "../schema"

export type QuerySpec = { id: string; en: string; vi: string; category: string; all: string[]; any?: string[] }

/** Relevant products for a query: in the category and matching every `all` and at least one `any` pattern on title, description and features. */
export function relevantSet(records: readonly CatalogRecord[], spec: QuerySpec): Set<string> {
  const all = spec.all.map((p) => new RegExp(p, "i")), any = spec.any?.map((p) => new RegExp(p, "i"))
  return new Set(records.filter((r) => {
    if (CATEGORY_LABELS[r.category] !== spec.category) { return false }
    const text = `${r.title} ${r.description} ${r.features.join(" ")}`
    return all.every((re) => re.test(text)) && (!any || any.some((re) => re.test(text)))
  }).map((r) => r.sourceId))
}

export function hitAtK(ranked: readonly string[], relevant: ReadonlySet<string>, k: number): number {
  return ranked.slice(0, k).some((id) => relevant.has(id)) ? 1 : 0
}
export function reciprocalRank(ranked: readonly string[], relevant: ReadonlySet<string>, k: number): number {
  const i = ranked.slice(0, k).findIndex((id) => relevant.has(id))
  return i < 0 ? 0 : 1 / (i + 1)
}
/** Binary-relevance nDCG@k. */
export function ndcgAtK(ranked: readonly string[], relevant: ReadonlySet<string>, k: number): number {
  const dcg = ranked.slice(0, k).reduce((s, id, i) => s + (relevant.has(id) ? 1 / Math.log2(i + 2) : 0), 0)
  const ideal = Array.from({ length: Math.min(k, relevant.size) }, (_, i) => 1 / Math.log2(i + 2)).reduce((a, b) => a + b, 0)
  return ideal === 0 ? 0 : dcg / ideal
}

export function summarize(rows: ReadonlyArray<{ ranked: string[]; relevant: Set<string> }>) {
  const mean = (f: (r: { ranked: string[]; relevant: Set<string> }) => number) => rows.reduce((s, r) => s + f(r), 0) / (rows.length || 1)
  return { queries: rows.length, hitAt5: mean((r) => hitAtK(r.ranked, r.relevant, 5)), mrrAt10: mean((r) => reciprocalRank(r.ranked, r.relevant, 10)),
    ndcgAt10: mean((r) => ndcgAtK(r.ranked, r.relevant, 10)) }
}
