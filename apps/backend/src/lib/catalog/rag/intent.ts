import { normalizeVietnamese } from "../../ai/retrieval/normalize"

export const INTENT_VERSION = "vi-intent-v1"

/** Hard constraints read from a shopper's words: who the product is for and, for dresses and skirts, which kind. */
export type Intent = { audience?: "nam" | "nu"; subcategories?: string[] }

const MEN = ["nam", "đàn ông", "con trai", "men"]
const WOMEN = ["nữ", "phụ nữ", "con gái", "women", "ladies"]
const COLOR_WORDS = new Set(["xanh", "do", "den", "tim", "nau", "vang", "hong", "xam", "mau", "cam", "be"])

const words = (text: string) => text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const plain = (word: string) => normalizeVietnamese(word)

/**
 * Finds a phrase in the words. A word written with diacritics must match exactly ("năm" is not "nam", "đậm" is not
 * "đầm"); a word typed without them matches the unaccented form, which is why "dam" after a colour word is read as
 * "đậm" (dark) rather than "đầm" (dress).
 */
function find(tokens: string[], phrase: string): number {
  const parts = words(phrase)
  for (let i = 0; i + parts.length <= tokens.length; i++) {
    if (parts.every((p, j) => tokens[i + j] === p || (tokens[i + j] === plain(tokens[i + j]) && tokens[i + j] === plain(p)))) { return i }
  }
  return -1
}
const has = (tokens: string[], phrases: string[]) => phrases.some((p) => find(tokens, p) >= 0)

/**
 * Deterministic reading, no model call. "chân váy" is a skirt; "đầm", "váy liền" or "váy đầm" a dress; "váy" alone may be
 * either, so it keeps both. Asking for both men and women sets no audience.
 */
export function readIntent(text: string): Intent {
  const tokens = words(text)
  const men = has(tokens, MEN), women = has(tokens, WOMEN)
  const intent: Intent = {}
  if (men !== women) { intent.audience = men ? "nam" : "nu" }
  const skirt = find(tokens, "chân váy")
  const rest = skirt >= 0 ? [...tokens.slice(0, skirt), ...tokens.slice(skirt + 2)] : tokens
  const d = find(rest, "đầm")
  const dress = has(rest, ["váy liền", "váy đầm"]) || (d >= 0 && !(rest[d] !== "đầm" && d > 0 && COLOR_WORDS.has(plain(rest[d - 1]))))
  const subcategories = new Set<string>()
  if (skirt >= 0) { subcategories.add("chan-vay") }
  if (dress) { subcategories.add("dam") }
  if (!subcategories.size && find(rest, "váy") >= 0) { subcategories.add("dam").add("chan-vay") }
  if (subcategories.size) { intent.subcategories = [...subcategories] }
  return intent
}

const AUDIENCE_WORDS = new Set(["nam", "nu"])

/**
 * The Coordinator often drops "nam"/"nữ" (and sometimes the dress or skirt word) from the search terms. When the
 * shopper's own message names them and the terms do not, they are added back; a newly named audience replaces a bare
 * audience term from an earlier turn. Deterministic, no model call; mirrored in Python (`intent.py`).
 */
export function keepShopperWords<T extends { terms: string[] }>(conditions: T, message: string): T {
  const wanted = readIntent(message)
  let terms = [...conditions.terms]
  const current = () => readIntent(terms.join(" "))
  if (wanted.audience && current().audience !== wanted.audience) {
    terms = terms.filter((t) => !AUDIENCE_WORDS.has(plain(t.trim())))
    if (current().audience !== wanted.audience) { terms.push(wanted.audience === "nam" ? "nam" : "nữ") }
  }
  for (const [sub, word] of [["dam", "đầm"], ["chan-vay", "chân váy"]] as const) {
    const now = current().subcategories ?? []
    if (wanted.subcategories?.length === 1 && wanted.subcategories[0] === sub && !(now.length === 1 && now[0] === sub)) { terms.push(word) }
  }
  return terms.length > 8 || terms.length === conditions.terms.length && terms.every((t, i) => t === conditions.terms[i])
    ? conditions : { ...conditions, terms }
}
