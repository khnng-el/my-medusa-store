import { normalizeVietnamese } from "../../ai/retrieval/normalize"

/** Optimal string alignment distance (Damerau-Levenshtein with adjacent swaps), stopping early above `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) { return max + 1 }
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) { d[0][j] = j }
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) { d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1) }
      rowMin = Math.min(rowMin, d[i][j])
    }
    if (rowMin > max) { return max + 1 }
  }
  return d[a.length][b.length]
}

/**
 * Corrects query words that do not occur in the catalog to the most frequent catalog word within a small edit distance
 * (1 for words of 4-7 letters, 2 for longer ones). Words are compared without diacritics; short words are left alone,
 * because a 1-3 letter Vietnamese syllable with a typo is usually another valid syllable.
 */
export class SpellCorrector {
  private readonly frequency = new Map<string, number>()
  private readonly byLength = new Map<number, string[]>()
  constructor(texts: Iterable<string>) {
    for (const text of texts) {
      for (const word of normalizeVietnamese(text).split(" ")) { if (word) { this.frequency.set(word, (this.frequency.get(word) ?? 0) + 1) } }
    }
    for (const word of this.frequency.keys()) { this.byLength.set(word.length, [...(this.byLength.get(word.length) ?? []), word]) }
  }

  correctWord(word: string): string {
    if (word.length < 4 || this.frequency.has(word) || /\d/.test(word)) { return word }
    const max = word.length >= 8 ? 2 : 1
    let best: { word: string; distance: number; frequency: number } | null = null
    for (let len = word.length - max; len <= word.length + max; len++) {
      for (const candidate of this.byLength.get(len) ?? []) {
        const distance = editDistance(word, candidate, max)
        if (distance > max) { continue }
        const frequency = this.frequency.get(candidate)!
        if (!best || distance < best.distance || (distance === best.distance && frequency > best.frequency)) { best = { word: candidate, distance, frequency } }
      }
    }
    return best?.word ?? word
  }

  /** The query without diacritics, with unknown words corrected; used for the lexical retriever only. */
  correct(query: string): string {
    return normalizeVietnamese(query).split(" ").filter(Boolean).map((w) => this.correctWord(w)).join(" ")
  }
}
