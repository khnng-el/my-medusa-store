import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { checkReadiness } from "../../../../../lib/ai/readiness"

// Internal-only dependency probe. The edge gateway never routes /internal/*.
export async function GET(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  const result = await checkReadiness({
    database: async () => {
      const pg = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
      await pg.raw("select 1")
    },
  })
  res.status(result.status === "ready" ? 200 : 503).json(result)
}
