import { createHash } from "node:crypto"
import { BigNumber, ContainerRegistrationKeys, Modules, QueryContext } from "@medusajs/framework/utils"
import type { IRegionModuleService, ISalesChannelModuleService, MedusaContainer } from "@medusajs/framework/types"
import { AmountSchema, EvidenceRefSchema, IdsSchema, ProductFactSchema, SalesContextSchema } from "../contracts"
import type { ProductFact, SalesContext } from "../contracts"
import { AiError } from "../errors"
import { normalizeText } from "./fixture-common"

type CalculatedPrice = { calculated_amount: unknown; raw_calculated_amount?: { value: string | number } | null
  currency_code: string | null; is_calculated_price_tax_inclusive?: boolean }
export type MedusaVariant = { id: string; manage_inventory?: boolean; allow_backorder?: boolean
  options?: { value: string; option: { title: string } }[]; calculated_price?: CalculatedPrice | null }
export type MedusaProduct = { id: string; title: string; description?: string | null
  metadata?: Record<string, unknown> | null; variants: MedusaVariant[] }

export async function readMedusa<T>(operation: () => Promise<T>): Promise<T> {
  try { return await operation() }
  catch (error) {
    if (error instanceof AiError) { throw error }
    throw new AiError("upstream")
  }
}

export function unitAmount(price: CalculatedPrice | null | undefined, currency: string): string | null {
  if (!price || price.calculated_amount == null) { return null }
  if (price.currency_code?.toUpperCase() !== currency) { throw new AiError("invalid_output") }
  if (price.is_calculated_price_tax_inclusive) { return null }
  const raw = price.raw_calculated_amount?.value ?? price.calculated_amount
  if (typeof raw !== "string" && typeof raw !== "number") { throw new AiError("invalid_output") }
  try {
    const decimal = new BigNumber(raw).bigNumber?.toFixed()
    if (!AmountSchema.safeParse(decimal).success) { throw new AiError("invalid_output") }
    return decimal!
  } catch { throw new AiError("invalid_output") }
}

export function evidence(kind: "product" | "variant", id: string, demo: boolean, content: unknown) {
  return EvidenceRefSchema.parse({ sourceId: `medusa_${kind}_${id}`, demo,
    version: `sha256_${createHash("sha256").update(JSON.stringify(content)).digest("hex")}`,
    observedAt: new Date().toISOString() })
}

export function variantAttributes(product: MedusaProduct, variant: MedusaVariant): ProductFact["attributes"] {
  const explicit = product.metadata?.ai_attributes ?? {}
  if (!explicit || typeof explicit !== "object" || Array.isArray(explicit)) { throw new AiError("invalid_output") }
  const base = ProductFactSchema.shape.attributes.safeParse(
    Object.fromEntries(Object.entries(explicit).map(([key, value]) => [normalizeText(key), value]))
  )
  if (!base.success) { throw new AiError("invalid_output") }
  const attributes = base.data
  for (const option of variant.options ?? []) { attributes[normalizeText(option.option.title)] = option.value }
  const parsed = ProductFactSchema.shape.attributes.safeParse(attributes)
  if (!parsed.success) { throw new AiError("invalid_output") }
  return parsed.data
}

export function productFact(product: MedusaProduct, variants: MedusaVariant[], sales: SalesContext): ProductFact {
  const rows = variants.map((variant) => variantAttributes(product, variant))
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))].sort()
  const attributes = Object.fromEntries(keys.map((key) => [key,
    rows.every((row) => row[key] === rows[0][key]) ? rows[0][key] ?? null : null]))
  const fact = { productId: product.id, title: product.title, variantIds: variants.map((v) => v.id), attributes }
  const parsed = ProductFactSchema.safeParse({ ...fact,
    evidence: evidence("product", product.id, product.metadata?.ai_source === "ai-smoke-fixture", { ...fact, sales }) })
  if (!parsed.success) { throw new AiError("invalid_output") }
  return parsed.data
}

export class MedusaReader {
  readonly query
  constructor(private readonly container: MedusaContainer) {
    this.query = container.resolve(ContainerRegistrationKeys.QUERY)
  }

  async verifyContext(input: SalesContext): Promise<SalesContext> {
    const parsed = SalesContextSchema.safeParse(input)
    if (!parsed.success) { throw new AiError("invalid_input") }
    const sales = parsed.data
    await readMedusa(async () => {
      const [regions, channels] = await Promise.all([
        this.container.resolve<IRegionModuleService>(Modules.REGION).listRegions({ id: sales.regionId }),
        this.container.resolve<ISalesChannelModuleService>(Modules.SALES_CHANNEL)
          .listSalesChannels({ id: sales.salesChannelId, is_disabled: false }),
      ])
      if (!regions.length || !channels.length) { throw new AiError("invalid_input") }
      if (regions[0].currency_code.toUpperCase() !== sales.currency) { throw new AiError("currency_mismatch") }
    })
    return sales
  }

  async products(sales: SalesContext, quantity: number, ids: string[], skip: number, take = 50):
    Promise<{ products: MedusaProduct[]; scanned: number }> {
    return readMedusa(async () => {
      const { data: candidates } = await this.query.graph({ entity: "product", fields: ["id"],
        filters: { status: "published", ...(ids.length ? { id: ids } : {}) },
        pagination: { skip, take, order: { id: "ASC" } } })
      if (!candidates.length) { return { products: [], scanned: 0 } }
      const { data: links } = await this.query.graph({ entity: "product_sales_channel", fields: ["product_id"],
        filters: { product_id: candidates.map((p) => p.id), sales_channel_id: sales.salesChannelId },
        pagination: { take } })
      if (!links.length) { return { products: [], scanned: candidates.length } }
      const { data } = await this.query.graph({ entity: "product",
        fields: ["id", "title", "description", "metadata", "variants.id", "variants.manage_inventory",
          "variants.allow_backorder", "variants.options.value", "variants.options.option.title", "variants.calculated_price.*"],
        filters: { status: "published", id: links.map((link) => link.product_id) },
        pagination: { take, order: { id: "ASC" } },
        context: { variants: { calculated_price: QueryContext({ region_id: sales.regionId,
          currency_code: sales.currency.toLowerCase(), quantity }) } },
      })
      return { products: data as unknown as MedusaProduct[], scanned: candidates.length }
    })
  }

  async parentIds(ids: string[]): Promise<string[]> {
    return readMedusa(async () => {
      const { data } = await this.query.graph({ entity: "variant", fields: ["id", "product_id"], filters: { id: ids },
        pagination: { take: 20 } })
      const parsed = IdsSchema.safeParse([...new Set(data.map((v) => v.product_id))])
      if (!parsed.success) { throw new AiError("invalid_output") }
      return parsed.data
    })
  }
}
