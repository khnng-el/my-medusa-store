export const NORMALIZER_VERSION = "vi-policy-v1"

const stopWords = new Set([
  "co", "la", "va", "toi", "cho", "ve", "duoc", "khong", "nhu", "nao", "the", "cua", "ban",
  "xin", "hay", "muon", "hoi", "chinh", "sach", "demo", "san", "pham", "hang", "don", "thong", "tin",
])

export function normalizeVietnamese(text: string): string {
  return text.normalize("NFKD").toLowerCase().replace(/đ/g, "d").replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim()
}

export function policyTokens(text: string): string[] {
  return normalizeVietnamese(text).split(" ").filter((token) => token && !stopWords.has(token))
}
