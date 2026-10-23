export type Ranked = { chunkId: string; sourceId: string }
export type ProductResult = { sourceId: string; score: number; chunkIds: string[] }

/** Weighted Reciprocal Rank Fusion over several ranked chunk lists (Cormack et al.): score = sum weight / (k + rank). */
export function rrf(lists: ReadonlyArray<ReadonlyArray<Ranked>>, k = 60, weights: readonly number[] = []): Array<Ranked & { score: number }> {
  const scores = new Map<string, { item: Ranked; score: number }>()
  for (const [index, list] of lists.entries()) {
    const weight = weights[index] ?? 1
    list.forEach((item, rank) => {
      const entry = scores.get(item.chunkId) ?? { item, score: 0 }
      entry.score += weight / (k + rank + 1)
      scores.set(item.chunkId, entry)
    })
  }
  return [...scores.values()].map((e) => ({ ...e.item, score: e.score }))
    .sort((a, b) => b.score - a.score || a.chunkId.localeCompare(b.chunkId))
}

/** Chunks to products: score = the best chunk plus half of the second best (rewards products supported by several chunks). */
export function groupByProduct(chunks: ReadonlyArray<Ranked & { score: number }>, limit: number): ProductResult[] {
  const groups = new Map<string, Array<Ranked & { score: number }>>()
  for (const chunk of chunks) { groups.set(chunk.sourceId, [...(groups.get(chunk.sourceId) ?? []), chunk]) }
  return [...groups.entries()].map(([sourceId, rows]) => {
    const sorted = [...rows].sort((a, b) => b.score - a.score)
    return { sourceId, score: sorted[0].score + 0.5 * (sorted[1]?.score ?? 0), chunkIds: sorted.slice(0, 2).map((r) => r.chunkId) }
  }).sort((a, b) => b.score - a.score || a.sourceId.localeCompare(b.sourceId)).slice(0, limit)
}
