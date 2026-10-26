import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, MedusaError } from "@medusajs/framework/utils"
import { createShippingOptionsWorkflow, updateRegionsWorkflow } from "@medusajs/medusa/core-flows"

/** Shipping options of the demo store, in Vietnamese; flat prices in USD (the store currency). */
export const DEMO_SHIPPING = [
  { name: "Giao hàng tiêu chuẩn", label: "Tiêu chuẩn", description: "Giao trong 3-5 ngày.", code: "standard", amount: 5 },
  { name: "Giao hàng nhanh", label: "Nhanh", description: "Giao trong 24 giờ.", code: "express", amount: 12 },
] as const
export const DEMO_FULFILLMENT_SET = "Giao hàng từ kho demo"

export type CheckoutTarget = { regionId: string; locationId: string; shippingProfileId: string; countryCode: string }

/**
 * Makes the demo catalog's region checkout-ready: the manual fulfillment provider on the catalog warehouse, a service
 * zone for the region's country with the two shipping options, and the system payment provider on the region. The
 * starter seed only sets this up for its own Europe region and default shipping profile, which the catalog products do
 * not use. Idempotent: a second run changes nothing. Returns what it created.
 */
export async function setupDemoCheckout(container: MedusaContainer, target: CheckoutTarget) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const fulfillment = container.resolve(Modules.FULFILLMENT)
  const created: string[] = []

  const { data: [location] } = await query.graph({ entity: "stock_location", filters: { id: target.locationId },
    fields: ["id", "fulfillment_providers.id", "fulfillment_sets.id", "fulfillment_sets.name"] })
  if (!location) { throw new MedusaError(MedusaError.Types.NOT_FOUND, "catalog stock location not found") }
  if (!location.fulfillment_providers?.some((p: { id: string } | null) => p?.id === "manual_manual")) {
    await link.create({ [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" } })
    created.push("fulfillment provider link")
  }
  if (!location.fulfillment_sets?.some((s: { name: string } | null) => s?.name === DEMO_FULFILLMENT_SET)) {
    const set = await fulfillment.createFulfillmentSets({ name: DEMO_FULFILLMENT_SET, type: "shipping",
      service_zones: [{ name: target.countryCode.toUpperCase(), geo_zones: [{ country_code: target.countryCode, type: "country" }] }] })
    await link.create({ [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
      [Modules.FULFILLMENT]: { fulfillment_set_id: set.id } })
    await createShippingOptionsWorkflow(container).run({ input: DEMO_SHIPPING.map((s) => ({
      name: s.name, price_type: "flat" as const, provider_id: "manual_manual", service_zone_id: set.service_zones[0].id,
      shipping_profile_id: target.shippingProfileId, type: { label: s.label, description: s.description, code: s.code },
      prices: [{ currency_code: "usd", amount: s.amount }, { region_id: target.regionId, amount: s.amount }],
      rules: [{ attribute: "enabled_in_store", value: "true", operator: "eq" as const },
        { attribute: "is_return", value: "false", operator: "eq" as const }],
    })) })
    created.push("service zone and shipping options")
  }

  const { data: [region] } = await query.graph({ entity: "region", filters: { id: target.regionId },
    fields: ["id", "payment_providers.id"] })
  if (!region) { throw new MedusaError(MedusaError.Types.NOT_FOUND, "catalog region not found") }
  if (!region.payment_providers?.some((p: { id: string } | null) => p?.id === "pp_system_default")) {
    await updateRegionsWorkflow(container).run({ input: { selector: { id: region.id },
      update: { payment_providers: ["pp_system_default"] } } })
    created.push("payment provider")
  }
  return created
}
