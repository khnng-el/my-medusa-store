import { createHash } from "node:crypto"

/** Vietnamese without diacritics, as many people type on phones ("ví da nữ" -> "vi da nu"). */
export function noAccent(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D").normalize("NFC")
}

/**
 * One deterministic typo in the longest word (seeded by the text): drop a letter, swap two neighbours or double a letter.
 * Short words are left alone because a one-letter word with a typo is a different word.
 */
export function typo(text: string, seed = "typo-v1"): string {
  const words = text.split(" ")
  const target = words.reduce((best, w, i) => ([...w].length > [...words[best]].length ? i : best), 0)
  const chars = [...words[target]]
  if (chars.length < 3) { return text }
  const h = parseInt(createHash("sha256").update(`${seed}|${text}`).digest("hex").slice(0, 8), 16)
  const at = 1 + (h % (chars.length - 1))
  const kind = (h >> 8) % 3
  if (kind === 0) { chars.splice(at, 1) } else if (kind === 1) { [chars[at - 1], chars[at]] = [chars[at], chars[at - 1]] } else { chars.splice(at, 0, chars[at]) }
  words[target] = chars.join("")
  return words.join(" ")
}
