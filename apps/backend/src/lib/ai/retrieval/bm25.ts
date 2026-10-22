import { z } from "@medusajs/framework/zod"
import { PolicyPassageSchema } from "../contracts"
import type { PolicyPassage } from "../contracts"
import { AiError } from "../errors"
import { NORMALIZER_VERSION, policyTokens } from "./normalize"

export const RETRIEVAL_CONFIG = Object.freeze({
  version: "bm25-vi-v1", normalizerVersion: NORMALIZER_VERSION,
  k1: 1.2, b: 0.75, relevanceGate: "meaningful-query-bigram-or-single-token", tieBreak: "passageId",
})

const querySchema = z.string().trim().min(1).max(500)
const limitSchema = z.number().int().min(1).max(8)
const bigrams = (tokens: string[]) => new Set(tokens.slice(1).map((token, index) => `${tokens[index]} ${token}`))

export class Bm25Index {
  private readonly documents: Array<{
    passage: PolicyPassage
    frequencies: Map<string, number>
    length: number
    phrases: Set<string>
  }>
  private readonly documentFrequency = new Map<string, number>()
  private readonly averageLength: number

  constructor(input: unknown) {
    const parsed = z.array(PolicyPassageSchema).max(500).safeParse(input)
    if (!parsed.success || new Set(parsed.data.map((passage) => passage.passageId)).size !== parsed.data.length) {
      throw new AiError("invalid_input")
    }
    this.documents = parsed.data.map((passage) => {
      const tokens = policyTokens(passage.text)
      const frequencies = new Map<string, number>()
      for (const token of tokens) { frequencies.set(token, (frequencies.get(token) ?? 0) + 1) }
      for (const token of frequencies.keys()) {
        this.documentFrequency.set(token, (this.documentFrequency.get(token) ?? 0) + 1)
      }
      return { passage, frequencies, length: tokens.length, phrases: bigrams(tokens) }
    })
    this.averageLength = this.documents.length
      ? this.documents.reduce((sum, document) => sum + document.length, 0) / this.documents.length : 0
  }

  rank(input: string): Array<{ passage: PolicyPassage; score: number }> {
    const parsed = querySchema.safeParse(input)
    if (!parsed.success) { throw new AiError("invalid_input") }
    const tokens = policyTokens(parsed.data)
    const unique = [...new Set(tokens)]
    const phrases = [...bigrams(tokens)]
    const { k1, b } = RETRIEVAL_CONFIG
    return this.documents.map((document) => {
      const related = unique.length === 1 || phrases.some((phrase) => document.phrases.has(phrase))
      let score = 0
      if (related && this.averageLength) {
        for (const term of unique) {
          const frequency = document.frequencies.get(term) ?? 0
          if (!frequency) { continue }
          const df = this.documentFrequency.get(term) ?? 0
          const idf = Math.log(1 + (this.documents.length - df + 0.5) / (df + 0.5))
          const denominator = frequency + k1 * (1 - b + b * document.length / this.averageLength)
          score += idf * frequency * (k1 + 1) / denominator
        }
      }
      return { passage: { ...document.passage }, score }
    }).filter((result) => result.score > 0).sort((a, b) => b.score - a.score ||
      (a.passage.passageId < b.passage.passageId ? -1 : a.passage.passageId > b.passage.passageId ? 1 : 0))
  }

  retrieve(query: string, inputLimit: number): PolicyPassage[] {
    const limit = limitSchema.safeParse(inputLimit)
    if (!limit.success) { throw new AiError("invalid_input") }
    return this.rank(query).slice(0, limit.data).map((result) => result.passage)
  }
}
