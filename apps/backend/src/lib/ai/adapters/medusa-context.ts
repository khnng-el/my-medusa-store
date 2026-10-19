import type { MedusaContainer } from "@medusajs/framework/types"
import type { RunContext } from "../contracts"
import { MedusaCatalog } from "./medusa-catalog"
import { MedusaCommerce } from "./medusa-commerce"

export function createMedusaContext(
  container: MedusaContainer, runtime: Omit<RunContext, "catalog" | "commerce">
): RunContext {
  return { ...runtime, catalog: new MedusaCatalog(container), commerce: new MedusaCommerce(container) }
}
