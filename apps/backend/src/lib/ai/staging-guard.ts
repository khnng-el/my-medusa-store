import { MedusaError } from "@medusajs/framework/utils"

export type StagingTarget = { databaseUrl: string; owner: string; marker: string | null }

// The fixture may only touch the owned compose database: host "postgres", database "medusa_staging",
// and a database-level marker "pl10:<project>" written for this exact compose project (PL10-S1/S2 namespaces).
export function assertStagingTarget(target: StagingTarget): void {
  const refuse = (): never => {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "staging target refused")
  }
  let url: URL
  try {
    url = new URL(target.databaseUrl)
  } catch {
    return refuse()
  }
  if (url.hostname !== "postgres" || url.pathname !== "/medusa_staging") {
    refuse()
  }
  if (!/^pl10s[12][a-z0-9]+$/.test(target.owner) || target.marker !== `pl10:${target.owner}`) {
    refuse()
  }
}
