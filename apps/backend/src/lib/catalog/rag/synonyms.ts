import { normalizeVietnamese } from "../../ai/retrieval/normalize"
import { readIntent } from "./intent"

export const SYNONYMS_VERSION = "vi-fashion-synonyms-v3"

/**
 * Common regional (Northern/Southern) and colloquial Vietnamese fashion words mapped to the wording used in the catalog
 * translation. Keys and values are compared without diacritics, so one-syllable keys that fold into other words ("vo": vớ/vỏ/vợ,
 * "gio": giỏ/giờ) are avoided; "dam" (đầm, also đậm) is kept as the common Southern word for dress. Hand-written; see the
 * robustness report for its limits.
 */
const PAIRS: Array<[string, string]> = [
  ["bop", "vi"], ["cap sach", "balo"], ["ba lo", "balo"], ["deo xeo", "deo cheo"], ["gio xach", "tui xach"], ["gio vai", "tui vai"],
  ["quai", "day"], ["may pin", "quartz"], ["dan ong", "nam"], ["con trai", "nam"], ["con gai", "nu"], ["phu nu", "nu"],
  ["dep quai hau", "sandal"], ["giay co cao", "bot"], ["boot", "bot"], ["giay the thao", "giay sneaker"], ["dep le", "dep"],
  ["giay got nhon", "giay cao got"], ["non ket", "mu luoi trai"], ["non la", "mu"], ["non bao hiem", "mu bao hiem"], ["khan choang", "khan quang"],
  ["day nit", "that lung"], ["bao tay", "gang tay"], ["vong co", "day chuyen"], ["khuyen tai", "bong tai"], ["lac tay", "vong tay"],
  ["dam", "vay"], ["ao phong", "ao thun"], ["quan bo", "quan jean"], ["quan bo sat", "quan legging"],
  ["vo chan", "tat"], ["doi vo", "doi tat"], ["do bo", "bo do"], ["do ngu", "bo do ngu"], ["ao tam", "do boi"], ["ao am", "ao khoac"], ["ao lot", "ao nguc"],
  ["ao khoac co mu", "ao hoodie"], ["mu trum dau", "hoodie"],
  // v3: occasions as the indexed summary names them (vi-traits-v1 "Dịp: ...").
  ["di lam", "cong so"], ["van phong", "cong so"], ["di tiec", "du tiec"], ["di choi", "thuong ngay"],
  ["mac nha", "thuong ngay"], ["tap gym", "the thao"], ["di tap", "the thao"], ["chay bo", "the thao"],
]
const TABLE = PAIRS.map(([from, to]) => [normalizeVietnamese(from), normalizeVietnamese(to)] as const).sort((a, b) => b[0].length - a[0].length)

/** Returns the canonical words for regional or colloquial phrases found in the query (whole-word matches, longest first). */
export function expansions(query: string): string[] {
  let text = ` ${normalizeVietnamese(query)} `
  const found: string[] = []
  for (const [from, to] of TABLE) {
    // v2: "dam" expands only when it reads as đầm (dress), not đậm (dark) as in "xanh đậm".
    if (from === "dam" && !readIntent(query).subcategories?.includes("dam")) { continue }
    if (text.includes(` ${from} `)) { found.push(to); text = text.replace(` ${from} `, " ") }
  }
  return [...new Set(found)]
}
