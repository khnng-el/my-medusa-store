import { CATEGORY_LABELS } from "./schema"
import { audienceOf, placeProduct } from "./taxonomy"
import { traitsOf } from "./traits"
import type { CatalogRecord } from "./schema"

export const CATALOG_SOURCE = "amazon-fashion-2023"

const short = (value: string | undefined, max = 60) => (value && value.length <= max ? value : undefined)

/** Product facts allow at most 200 characters of title; longer (translated) titles are cut at a word boundary. */
export function shortTitle(title: string, max = 200): string {
  if (title.length <= max) { return title }
  const head = title.slice(0, max - 1)
  return `${head.slice(0, head.lastIndexOf(" ") > max / 2 ? head.lastIndexOf(" ") : head.length).trim()}…`
}

export function skuOf(record: CatalogRecord, size: string): string {
  return `${record.sourceId}-${size}`.toUpperCase().replace(/[^A-Z0-9-]/g, "")
}

/**
 * Source colours (English) as a Vietnamese shopper says them, so a request like {"color":["đen"]} matches; the general
 * word comes first ("xanh navy") so "xanh" also matches. Unlisted colours keep the source value.
 */
export const COLORS_VI: Readonly<Record<string, string>> = {
  black: "đen", white: "trắng", "off white": "trắng ngà", grey: "xám", "grey melange": "xám melange", charcoal: "xám than",
  silver: "bạc", blue: "xanh dương", "navy blue": "xanh navy", "turquoise blue": "xanh ngọc", teal: "xanh mòng két",
  green: "xanh lá", "sea green": "xanh lá biển", "lime green": "xanh lá chanh", olive: "xanh ô liu", red: "đỏ",
  maroon: "đỏ đô", burgundy: "đỏ rượu vang", rust: "đỏ gạch", pink: "hồng", magenta: "hồng sẫm", peach: "hồng đào",
  rose: "hồng phấn", purple: "tím", lavender: "tím oải hương", mauve: "tím hoa cà", yellow: "vàng", mustard: "vàng mù tạt",
  gold: "vàng ánh kim", orange: "cam", brown: "nâu", "coffee brown": "nâu cà phê", tan: "nâu nhạt", beige: "be",
  cream: "kem", khaki: "kaki", nude: "màu da", multi: "nhiều màu",
}

/** Attributes the AI catalog adapter reads from `metadata.ai_attributes` (string values only, keys lower-case). */
export function aiAttributes(record: CatalogRecord): Record<string, string> {
  const out: Record<string, string> = { category: CATEGORY_LABELS[record.category] }
  const traits = traitsOf(record)
  const material = short(record.details.Material ?? record.details["Fabric type"]) ?? traits.material
  const source = short(record.details.Color, 40)
  const color = source && (COLORS_VI[source.toLowerCase()] ?? source)
  const brand = short(record.details.Brand ?? record.store, 60)
  if (material) { out.material = material }
  if (color) { out.color = color }
  if (brand) { out.brand = brand }
  for (const key of ["pattern", "sleeve", "usage"] as const) { if (traits[key]) { out[key] = traits[key]! } }
  return out
}

/**
 * Pure mapping from a catalog record to a Medusa product input; the script supplies channel and shipping profile ids and,
 * when the store taxonomy was created, the category and collection ids by handle.
 */
export function toProductInput(record: CatalogRecord, ids: { salesChannelId: string; shippingProfileId: string
  categoryIds?: ReadonlyMap<string, string>; collectionIds?: ReadonlyMap<string, string> }) {
  const place = placeProduct(record), audience = audienceOf(record)
  // Both the sub category and its parent, so a top-level category page lists its whole subtree like a real store.
  const categoryIds = [place.sub?.handle, place.top.handle].map((h) => (h ? ids.categoryIds?.get(h) : undefined))
    .filter((id): id is string => Boolean(id))
  const collectionId = audience ? ids.collectionIds?.get(audience) : undefined
  const text = record.vi ?? { title: record.title, description: record.description, features: record.features }
  return {
    title: shortTitle(text.title),
    handle: `p-${record.sourceId.toLowerCase()}`,
    description: text.description,
    status: "published" as const,
    shipping_profile_id: ids.shippingProfileId,
    thumbnail: record.image,
    images: [{ url: record.image }],
    options: [{ title: "Size", values: record.inventory.variants.map((v) => v.size) }],
    variants: record.inventory.variants.map((v) => ({
      title: v.size, sku: skuOf(record, v.size), options: { Size: v.size }, manage_inventory: true,
      prices: [{ amount: record.priceUsd, currency_code: "usd" }],
    })),
    sales_channels: [{ id: ids.salesChannelId }],
    ...(categoryIds.length ? { category_ids: categoryIds } : {}),
    ...(collectionId ? { collection_id: collectionId } : {}),
    metadata: {
      ai_source: record.source ?? CATALOG_SOURCE, ai_synthetic_inventory: true, ai_attributes: aiAttributes(record),
      source_id: record.sourceId, features: text.features, translated: Boolean(record.vi), title_full: text.title,
      title_en: record.title, description_en: record.description, features_en: record.features,
      ...(record.priceInr ? { price_inr: record.priceInr, price_note: "giá quy đổi từ INR theo tỷ giá cố định" } : {}),
      ...(record.taxonomy ? { source_taxonomy: record.taxonomy } : {}),
    },
  }
}

/** SKU to synthetic stocked quantity, applied as inventory levels after the products exist. */
export function stockBySku(records: readonly CatalogRecord[]): Map<string, number> {
  return new Map(records.flatMap((record) => record.inventory.variants.map((v) => [skuOf(record, v.size), v.stock] as const)))
}
