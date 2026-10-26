import { createHash } from "node:crypto"
import { CATEGORY_LABELS } from "../schema"
import type { CatalogRecord } from "../schema"
import { traitsOf, traitsText } from "../traits"

export const CHUNKER_VERSION = "product-chunker-v2"
const TARGET = 450, HARD_MAX = 600, OVERLAP_MAX = 140

export type ChunkKind = "summary" | "description" | "features"
export type Chunk = {
  chunkId: string; sourceId: string; handle: string; kind: ChunkKind; index: number
  /** Text shown as evidence. */
  text: string
  /** Text that is embedded and BM25-indexed: the evidence text behind a context header ("title (category): "). */
  indexText: string
  contentHash: string
  payload: { sourceId: string; handle: string; kind: ChunkKind; index: number; category: string; priceUsd: number; brand: string; translated: boolean }
}

const sha = (value: string) => createHash("sha256").update(value).digest("hex")

/** Splits at sentence ends; a single sentence longer than HARD_MAX is cut at word boundaries. */
export function splitSentences(text: string): string[] {
  const sentences = text.normalize("NFC").split(/(?<=[.!?])\s+/u).map((s) => s.trim()).filter(Boolean)
  return sentences.flatMap((sentence) => {
    if (sentence.length <= HARD_MAX) { return [sentence] }
    const parts: string[] = []
    let current = ""
    for (const word of sentence.split(/\s+/u)) {
      if ((current + " " + word).trim().length > TARGET && current) { parts.push(current); current = word } else { current = (current + " " + word).trim() }
    }
    if (current) { parts.push(current) }
    return parts.flatMap((p) => (p.length > HARD_MAX ? p.match(new RegExp(`.{1,${HARD_MAX}}`, "gu")) ?? [] : [p]))
  })
}

/** Greedy packing of units into chunks of about TARGET characters; the last unit is repeated at the start of the next chunk when short. */
export function packUnits(units: string[], overlap = true): string[] {
  const chunks: string[][] = []
  let current: string[] = []
  const size = (parts: string[]) => parts.join(" ").length
  for (const unit of units) {
    if (current.length && size([...current, unit]) > TARGET) {
      chunks.push(current)
      const last = current[current.length - 1]
      current = overlap && last.length <= OVERLAP_MAX ? [last] : []
    }
    current.push(unit)
  }
  if (current.length) { chunks.push(current) }
  return chunks.map((parts) => parts.join(" "))
}

export function chunkProduct(record: CatalogRecord): Chunk[] {
  const text = record.vi ?? { title: record.title, description: record.description, features: record.features }
  const category = CATEGORY_LABELS[record.category]
  const brand = record.details.Brand ?? record.store ?? ""
  const header = `${text.title} (${category}): `
  const handle = `p-${record.sourceId.toLowerCase()}`
  // v2: pattern, sleeve and occasion in Vietnamese (vi-traits-v1), so "kẻ caro" or "công sở" match the summary.
  const extra = traitsOf(record)
  const material = record.details.Material ?? extra.material
  const traits = [material && `Chất liệu: ${material}`, record.details.Color && `Màu: ${record.details.Color}`,
    record.details.Department && `Dành cho: ${record.details.Department}`, brand && `Thương hiệu: ${brand}`, traitsText(extra)]
    .filter(Boolean).join(". ")
  const rows: Array<{ kind: ChunkKind; body: string }> = [{ kind: "summary", body: `${text.title}. Danh mục: ${category}.${traits ? ` ${traits}.` : ""}` }]
  packUnits(splitSentences(text.description)).forEach((body) => rows.push({ kind: "description", body }))
  packUnits(text.features.map((f) => `- ${f}`), false).forEach((body) => rows.push({ kind: "features", body }))
  const counters: Record<string, number> = {}
  return rows.map(({ kind, body }) => {
    const index = counters[kind] = (counters[kind] ?? -1) + 1
    const indexText = kind === "summary" ? body : `${header}${body}`
    return {
      chunkId: `c_${sha(`${CHUNKER_VERSION}|${record.sourceId}|${kind}|${index}`).slice(0, 24)}`, sourceId: record.sourceId, handle, kind, index,
      text: body, indexText, contentHash: sha(indexText),
      payload: { sourceId: record.sourceId, handle, kind, index, category, priceUsd: record.priceUsd, brand: brand.slice(0, 60), translated: Boolean(record.vi) },
    }
  })
}
