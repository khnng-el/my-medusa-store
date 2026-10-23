import { z } from "@medusajs/framework/zod"

// One record of `data/catalog/amazon-fashion-subset.jsonl` (see scripts/catalog/prepare_amazon_fashion.py), optionally
// carrying a Vietnamese translation under `vi`. Size and stock are synthetic and labelled as such.
const Text = (max: number) => z.string().trim().min(1).max(max)

export const CATEGORY_LABELS = {
  clothing: "quần áo", shoes: "giày", bags: "túi", watches: "đồng hồ", jewelry: "trang sức", accessories: "phụ kiện",
} as const

export const CatalogRecordSchema = z.strictObject({
  sourceId: z.string().regex(/^[A-Z0-9]{6,20}$/),
  title: Text(200), description: Text(1500), features: z.array(Text(400)).min(1).max(8),
  priceUsd: z.number().positive().max(1000), store: z.string().max(80),
  image: z.url().max(500),
  details: z.record(z.string().max(40), z.string().max(120)),
  category: z.enum(["clothing", "shoes", "bags", "watches", "jewelry", "accessories"]),
  sizeKind: z.enum(["clothing", "shoes", "onesize"]),
  inventory: z.strictObject({
    kind: z.enum(["clothing", "shoes", "onesize"]),
    variants: z.array(z.strictObject({ size: Text(12), stock: z.number().int().min(0).max(1000) })).min(1).max(8),
    synthetic: z.literal(true),
  }),
  vi: z.strictObject({ title: Text(250), description: Text(2500), features: z.array(Text(500)).min(1).max(8) }).optional(),
  // Optional fields of datasets that ship their own taxonomy and prices (Fashion Product Images: Myntra, INR).
  source: z.enum(["amazon-fashion-2023", "fashion-product-images"]).optional(),
  taxonomy: z.strictObject({ master: Text(40), sub: Text(40), article: Text(40) }).optional(),
  priceInr: z.number().positive().max(100000).optional(),
})
export type CatalogRecord = z.infer<typeof CatalogRecordSchema>
