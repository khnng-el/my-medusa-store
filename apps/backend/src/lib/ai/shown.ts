import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { ChatResult, VariantQuote } from "./contracts"

/** What follow-ups need about a shown product ("mẫu tương tự", "phối với"): its kind, audience and colour. */
export type ShownTraits = { kind?: string; audience?: string; color?: string }
type TraitProduct = { id: string; metadata?: Record<string, unknown> | null; collection?: { handle?: string | null } | null
  categories?: Array<{ handle?: string | null; parent_category_id?: string | null }> | null }
const HANDLE = /^[a-z0-9][a-z0-9-]{0,199}$/

/** Kind = the product's sub category (one with a parent), audience = its collection, colour = ai_attributes.color. */
export function traitsOf(products: TraitProduct[]): Map<string, ShownTraits> {
  return new Map(products.map((p) => {
    const kind = p.categories?.find((c) => c.parent_category_id && typeof c.handle === "string" && HANDLE.test(c.handle))?.handle
    const audience = typeof p.collection?.handle === "string" && HANDLE.test(p.collection.handle) ? p.collection.handle : undefined
    const raw = (p.metadata?.ai_attributes as Record<string, unknown> | undefined)?.color
    const color = typeof raw === "string" && raw.trim() && raw.length <= 40 ? raw : undefined
    return [p.id, { ...(kind ? { kind } : {}), ...(audience ? { audience } : {}), ...(color ? { color } : {}) }]
  }))
}

export async function shownTraits(container: MedusaContainer, ids: string[]): Promise<Map<string, ShownTraits>> {
  if (!ids.length) { return new Map() }
  const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "product",
    fields: ["id", "metadata", "collection.handle", "categories.handle", "categories.parent_category_id"], filters: { id: ids } })
  return traitsOf(data as TraitProduct[])
}

/**
 * The products a verified answer showed, in reply order, each with its lowest verified price from the turn's tool
 * lease (never from model output). An answer without products leaves the saved list unchanged (undefined here), so a
 * policy question in between does not lose what "cái thứ 2" refers to.
 */
export function shownFrom(result: Pick<ChatResult, "productIds">, quotes: VariantQuote[], currency: string,
  traits: ReadonlyMap<string, ShownTraits> = new Map()): ChatResult["nextState"]["shown"] {
  if (!result.productIds.length) { return undefined }
  return result.productIds.slice(0, 10).map((productId) => {
    const priced = quotes.filter((q) => q.productId === productId && q.amount !== null && q.currency === currency)
    const low = priced.reduce<VariantQuote | null>((a, q) => (!a || Number(q.amount) < Number(a.amount) ? q : a), null)
    return { productId, amount: low?.amount ?? null, currency, ...traits.get(productId) }
  })
}
