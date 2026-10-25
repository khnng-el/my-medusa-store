// Product option titles come from Medusa in English (starter seed, catalog import); "Size" reads the same in Vietnamese.
const OPTION_LABELS: Record<string, string> = { size: "Size", color: "Màu" }

/** Vietnamese label for a product option title, shared by the store filter and the product page. */
export function optionLabel(title: string | null | undefined): string {
  const key = (title ?? "").trim().toLowerCase()
  return OPTION_LABELS[key] ?? (title || "Tùy chọn")
}
