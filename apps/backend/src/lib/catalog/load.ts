import fs from "node:fs"
import { z } from "@medusajs/framework/zod"
import { CatalogRecordSchema } from "./schema"
import type { CatalogRecord } from "./schema"

const TranslationLine = z.strictObject({ sourceId: z.string(), promptVersion: z.string(), model: z.string(),
  vi: z.strictObject({ id: z.string(), title: z.string(), description: z.string(), features: z.array(z.string()) }) })

/**
 * "Dress" and "skirt" are both often translated "váy"; a source dress is called "đầm" and a source skirt "chân váy", so the
 * two kinds read differently to the shopper and to retrieval.
 */
export function kindTitle(title: string, article: string | undefined): string {
  const bare = /(^|\s)(?<![Cc]hân\s)([Vv])áy(?=\s|$)/gu
  if (article === "Dresses") { return title.normalize("NFC").replace(bare, (_, s: string, v: string) => `${s}${v === "V" ? "Đ" : "đ"}ầm`) }
  if (article === "Skirts") { return title.normalize("NFC").replace(bare, (_, s: string, v: string) => `${s}${v === "V" ? "C" : "c"}hân váy`) }
  return title
}

/** Loads the catalog subset and, when a translations file exists, attaches the Vietnamese text (last line per product wins). */
export function loadCatalog(subsetFile: string, translationsFile?: string): CatalogRecord[] {
  const translations = new Map<string, { title: string; description: string; features: string[] }>()
  if (translationsFile && fs.existsSync(translationsFile)) {
    for (const line of fs.readFileSync(translationsFile, "utf8").split("\n").filter(Boolean)) {
      const t = TranslationLine.parse(JSON.parse(line))
      translations.set(t.sourceId, { title: t.vi.title, description: t.vi.description, features: t.vi.features })
    }
  }
  return fs.readFileSync(subsetFile, "utf8").split("\n").filter(Boolean).map((line) => {
    const record = JSON.parse(line)
    const found = translations.get(record.sourceId)
    const vi = found && { ...found, title: kindTitle(found.title, record.taxonomy?.article) }
    return CatalogRecordSchema.parse(vi ? { ...record, vi } : record)
  })
}
