import type { CatalogRecord } from "./schema"

/**
 * vi-traits-v1: pattern, sleeve, fabric and occasion read from the source's "Key: Value" features (Fashion Product
 * Images), in the words a Vietnamese shopper uses. They become `ai_attributes` (filters and "why it fits" labels) and part
 * of the indexed summary, so "kẻ caro", "tay dài" or "đi làm" can match. Only listed source values are mapped; anything
 * else is left out rather than guessed.
 */
export const TRAITS_VERSION = "vi-traits-v1"

const PATTERN: Readonly<Record<string, string>> = {
  solid: "trơn", printed: "in họa tiết", abstract: "in họa tiết", checked: "kẻ caro", striped: "kẻ sọc",
  "woven design": "dệt họa tiết", "floral print": "in hoa",
}
const SLEEVE: Readonly<Record<string, string>> = {
  "long sleeves": "tay dài", "short sleeves": "tay ngắn", "cap sleeves": "tay ngắn", sleeveless: "sát nách",
  "no sleeves": "sát nách", "three-quarter sleeves": "tay lửng",
}
const FABRIC: Readonly<Record<string, string>> = {
  cotton: "cotton", "cotton blend": "cotton pha", polycotton: "cotton pha", polyester: "polyester", blended: "vải pha",
  synthetic: "vải tổng hợp", "viscose rayon": "viscose", linen: "lanh", "dupion silk": "lụa", "silk cotton": "lụa cotton",
  "poly crepe": "crepe", "poly georgette": "voan",
}
const USAGE: Readonly<Record<string, string>> = {
  casual: "thường ngày", daily: "thường ngày", "smart casual": "thường ngày", formal: "công sở", party: "dự tiệc",
  sports: "thể thao", ethnic: "truyền thống",
}

export type Traits = { pattern?: string; sleeve?: string; material?: string; usage?: string }

export function traitsOf(record: CatalogRecord): Traits {
  const source = new Map<string, string>()
  for (const feature of record.features) {
    const match = /^([A-Za-z ]{2,30}):\s*(.+)$/.exec(feature.trim())
    if (match) { source.set(match[1].trim().toLowerCase(), match[2].trim().toLowerCase()) }
  }
  const pick = (table: Readonly<Record<string, string>>, ...keys: string[]) =>
    keys.map((k) => table[source.get(k) ?? ""]).find(Boolean)
  // The more specific source wins: a floral trend over "Printed", an occasion other than everyday over the usage.
  const occasion = pick(USAGE, "occasion")
  const out: Traits = {
    pattern: pick(PATTERN, "main trend") === "in hoa" ? "in hoa" : pick(PATTERN, "pattern", "print or pattern type"),
    sleeve: pick(SLEEVE, "sleeve length", "sleeve styling"),
    material: pick(FABRIC, "fabric", "saree fabric", "blouse fabric"),
    usage: occasion && occasion !== "thường ngày" ? occasion : pick(USAGE, "usage") ?? occasion,
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v)) as Traits
}

/** The summary line of the indexed text: "Họa tiết: kẻ caro. Tay áo: tay dài. Dịp: công sở." */
export function traitsText(traits: Traits): string {
  return [traits.pattern && `Họa tiết: ${traits.pattern}`, traits.sleeve && `Tay áo: ${traits.sleeve}`,
    traits.usage && `Dịp: ${traits.usage}`].filter(Boolean).join(". ")
}
