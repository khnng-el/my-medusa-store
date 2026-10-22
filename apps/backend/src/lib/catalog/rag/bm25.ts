import { normalizeVietnamese } from "../../ai/retrieval/normalize"

const STOP = new Set(["the", "and", "for", "with", "a", "an", "of", "to", "in", "is", "your", "this", "that", "it", "on", "or", "by",
  "va", "cho", "cua", "la", "co", "voi", "mot", "nhung", "cac"])

export function tokens(text: string): string[] {
  return normalizeVietnamese(text).split(" ").filter((t) => t.length > 1 && !STOP.has(t))
}

export type SparseHit = { chunkId: string; score: number }

/** Okapi BM25 over chunk index texts (diacritics folded so "áo" and "ao" match). */
export class ChunkBm25 {
  private readonly docs: Array<{ id: string; tf: Map<string, number>; length: number }>
  private readonly df = new Map<string, number>()
  private readonly avg: number
  constructor(items: ReadonlyArray<{ chunkId: string; indexText: string }>, private readonly k1 = 1.2, private readonly b = 0.75) {
    this.docs = items.map((item) => {
      const tf = new Map<string, number>()
      const toks = tokens(item.indexText)
      for (const t of toks) { tf.set(t, (tf.get(t) ?? 0) + 1) }
      for (const t of tf.keys()) { this.df.set(t, (this.df.get(t) ?? 0) + 1) }
      return { id: item.chunkId, tf, length: toks.length }
    })
    this.avg = this.docs.length ? this.docs.reduce((s, d) => s + d.length, 0) / this.docs.length : 0
  }

  search(query: string, limit: number, allow?: (chunkId: string) => boolean): SparseHit[] {
    const q = [...new Set(tokens(query))]
    const n = this.docs.length
    const hits: SparseHit[] = []
    for (const doc of this.docs) {
      if (allow && !allow(doc.id)) { continue }
      let score = 0
      for (const t of q) {
        const f = doc.tf.get(t)
        if (!f) { continue }
        const idf = Math.log(1 + (n - (this.df.get(t) ?? 0) + 0.5) / ((this.df.get(t) ?? 0) + 0.5))
        score += idf * (f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + this.b * doc.length / (this.avg || 1)))
      }
      if (score > 0) { hits.push({ chunkId: doc.id, score }) }
    }
    return hits.sort((a, b) => b.score - a.score || a.chunkId.localeCompare(b.chunkId)).slice(0, limit)
  }
}
