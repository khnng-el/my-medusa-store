import { normalizeVietnamese } from "../../ai/retrieval/normalize"

export const INTENT_VERSION = "vi-intent-v1"

/** Hard constraints read from a shopper's words: who the product is for and which kinds (store sub category handles). */
export type Intent = { audience?: "nam" | "nu"; subcategories?: string[] }

const MEN = ["nam", "đàn ông", "con trai", "men"]
const WOMEN = ["nữ", "phụ nữ", "con gái", "women", "ladies"]
// Who the gift is for. Matched with diacritics only: unaccented "bo" in "quan bo" (quần bò) is not "bố".
const MEN_FOR = ["chồng", "bố", "bạn trai", "anh trai", "em trai", "ông xã"]
const WOMEN_FOR = ["vợ", "mẹ", "bạn gái", "chị gái", "em gái", "bà xã"]
const COLOR_WORDS = new Set(["xanh", "do", "den", "tim", "nau", "vang", "hong", "xam", "mau", "cam", "be"])

/** Specific words per store sub category, in a fixed order; the first phrase is the canonical one added to the terms. */
export const KINDS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["chan-vay", ["chân váy"]],
  ["dam", ["đầm", "váy liền", "váy đầm"]],
  ["ao-thun", ["áo thun", "áo phông", "áo pull", "t shirt", "tshirt"]],
  ["ao-so-mi", ["áo sơ mi", "sơ mi", "somi"]],
  ["ao-kieu", ["áo kiểu", "áo blouse", "blouse", "tunic", "áo hai dây", "áo ba lỗ", "croptop"]],
  ["ao-khoac-ao-ni", ["áo khoác", "áo nỉ", "hoodie", "áo len", "sweater", "jacket", "áo gió"]],
  ["quan-jeans", ["quần jeans", "quần jean", "quần bò"]],
  ["quan-dai", ["quần dài", "quần tây", "quần âu", "quần kaki", "quần vải"]],
  ["quan-short", ["quần short", "quần shorts", "quần sooc", "quần soóc", "quần đùi"]],
  ["kurta", ["kurta"]],
  ["sari", ["sari", "saree"]],
]
/** Bare words that name a kind only when no other kind is named: "jeans nam" is jeans, "chân váy jean" a skirt. */
const WEAK: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["quan-jeans", ["jeans", "jean"]],
  ["quan-short", ["shorts", "short"]],
]
/** Generic words, used only when no specific kind is named; "quần áo" (clothes) and common "quan ..." words name no kind. */
const GENERIC: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["áo", ["ao-thun", "ao-so-mi", "ao-kieu", "ao-khoac-ao-ni"]],
  ["quần", ["quan-jeans", "quan-dai", "quan-short"]],
  ["váy", ["dam", "chan-vay"]],
]

const words = (text: string) => text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const plain = (word: string) => normalizeVietnamese(word)

/**
 * Finds a phrase in the words. A word written with diacritics must match exactly ("năm" is not "nam", "đậm" is not
 * "đầm"); a word typed without them matches the unaccented form, which is why "dam" after a colour word is read as
 * "đậm" (dark) rather than "đầm" (dress).
 */
function find(tokens: string[], phrase: string, from = 0): number {
  const parts = words(phrase)
  for (let i = from; i + parts.length <= tokens.length; i++) {
    if (parts.every((p, j) => tokens[i + j] === p || (tokens[i + j] === plain(tokens[i + j]) && tokens[i + j] === plain(p)))) { return i }
  }
  return -1
}
const has = (tokens: string[], phrases: readonly string[]) => phrases.some((p) => find(tokens, p) >= 0)
const hasExact = (tokens: string[], phrase: string) => {
  const parts = words(phrase)
  return tokens.some((_, i) => parts.every((p, j) => tokens[i + j] === p))
}
const without = (tokens: string[], phrase: string) => {
  const n = words(phrase).length
  let out = tokens, i = find(out, phrase)
  while (i >= 0) { out = [...out.slice(0, i), ...out.slice(i + n)]; i = find(out, phrase, i) }
  return out
}
/** "dam" right after a colour word, typed without diacritics, is "đậm" (dark). */
const dressWord = (tokens: string[]) => {
  for (let i = find(tokens, "đầm"); i >= 0; i = find(tokens, "đầm", i + 1)) {
    if (tokens[i] === "đầm" || i === 0 || !COLOR_WORDS.has(plain(tokens[i - 1]))) { return true }
  }
  return false
}

const NOT_KINDS = ["quần áo", "quan tâm", "quan trọng", "liên quan"]

/** Specific kinds named in the words, else the generic words found (with the kinds they stand for). */
function kindsOf(tokens: string[]): { specific: string[]; generic: string[]; subs: string[] } {
  // "chân váy" is removed first so its "váy" does not also read as a dress.
  const rest = without(tokens, "chân váy")
  const strong = KINDS.filter(([sub, phrases]) => sub === "chan-vay" ? rest.length !== tokens.length
    : sub === "dam" ? has(rest, phrases.slice(1)) || dressWord(rest) : has(rest, phrases)).map(([sub]) => sub)
  const specific = strong.length ? strong : WEAK.filter(([, phrases]) => has(rest, phrases)).map(([sub]) => sub)
  if (specific.length) { return { specific, generic: [], subs: specific } }
  const plainRest = NOT_KINDS.reduce(without, rest)
  const generic = GENERIC.filter(([word]) => find(plainRest, word) >= 0)
  return { specific, generic: generic.map(([word]) => word), subs: [...new Set(generic.flatMap(([, subs]) => subs))] }
}

/** Deterministic reading, no model call. Asking for both men and women sets no audience. */
export function readIntent(text: string): Intent {
  const tokens = words(text)
  const men = has(tokens, MEN) || MEN_FOR.some((p) => hasExact(tokens, p))
  const women = has(tokens, WOMEN) || WOMEN_FOR.some((p) => hasExact(tokens, p))
  const intent: Intent = {}
  if (men !== women) { intent.audience = men ? "nam" : "nu" }
  const { subs } = kindsOf(tokens)
  if (subs.length) { intent.subcategories = subs }
  return intent
}

const AUDIENCE_WORDS = new Set(["nam", "nu"])

/**
 * The Coordinator often drops "nam"/"nữ" (and sometimes the kind of product) from the search terms. When the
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
  // Kinds: unless the terms already name the same or a narrower set of kinds, the shopper's words are added: the
  // canonical name of each specific kind, or the generic word itself ("áo") when only that was said.
  const { specific, generic, subs } = kindsOf(words(message)), now = current().subcategories ?? []
  if (subs.length && !(now.length && now.every((k) => subs.includes(k)))) {
    const named = kindsOf(words(terms.join(" ")))
    for (const [sub, phrases] of KINDS) { if (specific.includes(sub) && !named.specific.includes(sub)) { terms.push(phrases[0]) } }
    terms.push(...generic.filter((word) => !named.generic.includes(word)))
  }
  return terms.length > 8 || terms.length === conditions.terms.length && terms.every((t, i) => t === conditions.terms[i])
    ? conditions : { ...conditions, terms }
}

/**
 * When the shopper moves to a kind of product disjoint from the previous search ("áo sơ mi" after "đầm đen"), filters
 * that described the old kind no longer apply: the previous terms (except the audience), attributes (a size too: shirt
 * size M says nothing about trousers, which the catalog sizes 26-38), product ids and alternatives are dropped before
 * the Coordinator's update is merged. Budget and quantity stay.
 */
export function forNewKind<T extends { terms: string[]; attributes: Record<string, string[]>; productIds: string[];
  alternatives?: Array<{ terms: string[] }> }>(previous: T | null, message: string): T | null {
  if (!previous) { return previous }
  const before = readIntent([...previous.terms, ...(previous.alternatives ?? []).flatMap((a) => a.terms)].join(" "))
  const wanted = readIntent(message).subcategories ?? [], had = before.subcategories ?? []
  if (!wanted.length || !had.length || wanted.some((k) => had.includes(k))) { return previous }
  const trimmed: T = { ...previous, terms: before.audience ? [before.audience === "nam" ? "nam" : "nữ"] : [],
    attributes: {}, productIds: [] }
  delete trimmed.alternatives
  return trimmed
}
