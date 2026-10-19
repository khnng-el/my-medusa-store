import { randomUUID } from "node:crypto"
import { Context } from "@medusajs/framework/types"
import { EntityManager } from "@medusajs/framework/mikro-orm/knex"
import { LockMode } from "@medusajs/framework/mikro-orm/core"
import { z } from "@medusajs/framework/zod"
import { IdSchema } from "../../lib/ai/contracts"
import {
  MemoryError,
  MemorySnapshot,
  MemorySnapshotSchema,
  PreferenceChange,
  memoryFromEnv,
  preferenceSubject,
} from "../../lib/ai/memory/contracts"

export type PreferenceRow = {
  id: string
  sales_channel_id: string
  revision: number
  enabled: boolean
  preferences: Record<string, unknown> | null
  provenance: Record<string, unknown> | null
  expires_at: Date | null
  deleted_at?: Date | null
}
export type PreferenceIdentity = { customerId?: string; salesChannelId: string; allowedSalesChannelIds: string[] }
export interface PreferenceCrud {
  listAiPreferences(
    filter: { id?: string },
    config: Record<string, unknown>,
    context: Context<EntityManager>,
  ): Promise<PreferenceRow[]>
  createAiPreferences(value: PreferenceRow, context: Context<EntityManager>): Promise<PreferenceRow>
  updateAiPreferences(
    value: Partial<PreferenceRow> & { id: string },
    context: Context<EntityManager>,
  ): Promise<PreferenceRow>
}
const IdentitySchema = z.strictObject({
  customerId: IdSchema,
  salesChannelId: IdSchema,
  allowedSalesChannelIds: z.array(IdSchema).max(100),
})
export function resolvePreferenceIdentity(value: PreferenceIdentity): { subject: string; channel: string } {
  const parsed = IdentitySchema.safeParse(value)
  if (!parsed.success || !parsed.data.allowedSalesChannelIds.includes(parsed.data.salesChannelId)) {
    throw new MemoryError("MEMORY_UNAUTHORIZED")
  }
  const config = memoryFromEnv()
  if (!config) {
    throw new MemoryError("MEMORY_UNAVAILABLE")
  }
  return {
    subject: preferenceSubject(parsed.data.customerId, parsed.data.salesChannelId, config.key),
    channel: parsed.data.salesChannelId,
  }
}
export async function initializePreference(
  service: PreferenceCrud,
  subject: string,
  channel: string,
  context: Context<EntityManager>,
): Promise<void> {
  if ((await service.listAiPreferences({ id: subject }, {}, context)).length) {
    return
  }
  try {
    await service.createAiPreferences(
      {
        id: subject,
        sales_channel_id: channel,
        revision: 0,
        enabled: false,
        preferences: null,
        provenance: null,
        expires_at: null,
      },
      context,
    )
  } catch {
    if (!(await service.listAiPreferences({ id: subject }, {}, context)).length) {
      throw new MemoryError("MEMORY_UNAVAILABLE")
    }
  }
}
export async function lockedPreference(
  subject: string,
  channel: string,
  context: Context<EntityManager>,
): Promise<PreferenceRow> {
  const row = await context.transactionManager!.findOne<PreferenceRow>(
    "AiPreference",
    { id: subject, deleted_at: null },
    { lockMode: LockMode.PESSIMISTIC_WRITE, refresh: true },
  )
  if (!row || row.sales_channel_id !== channel) {
    throw new MemoryError("MEMORY_UNAUTHORIZED")
  }
  return row
}
export function preferenceSnapshot(row: PreferenceRow): MemorySnapshot {
  const result = MemorySnapshotSchema.safeParse({
    subject: row.id,
    revision: row.revision,
    enabled: row.enabled,
    preferences: row.preferences,
    provenance: row.provenance,
    expiresAt: row.expires_at ? new Date(row.expires_at).getTime() : null,
  })
  if (!result.success) {
    throw new MemoryError("MEMORY_UNAVAILABLE")
  }
  return result.data
}
export async function clearPreference(
  service: PreferenceCrud,
  row: PreferenceRow,
  context: Context<EntityManager>,
): Promise<PreferenceRow> {
  if (!Number.isInteger(row.revision) || row.revision < 0 || row.revision >= 2147483646) {
    throw new MemoryError("MEMORY_UNAVAILABLE")
  }
  return service.updateAiPreferences(
    { id: row.id, revision: row.revision + 1, enabled: false, preferences: null, provenance: null, expires_at: null },
    context,
  )
}
export async function expirePreference(
  service: PreferenceCrud,
  row: PreferenceRow,
  context: Context<EntityManager>,
): Promise<PreferenceRow> {
  if (row.enabled && row.expires_at && new Date(row.expires_at).getTime() <= Date.now()) {
    return clearPreference(service, row, context)
  }
  return row
}
export async function changePreference(
  service: PreferenceCrud,
  original: PreferenceRow,
  change: PreferenceChange,
  context: Context<EntityManager>,
): Promise<PreferenceRow> {
  const row = await expirePreference(service, original, context)
  const before = preferenceSnapshot(row)
  if (before.revision !== change.expectedVersion) {
    throw new MemoryError("MEMORY_CONFLICT")
  }
  if (change.operation === "delete" || change.operation === "disable") {
    return clearPreference(service, row, context)
  }
  if (change.operation === "replace" && !before.enabled) {
    throw new MemoryError("MEMORY_CONSENT_REQUIRED")
  }
  if (before.revision >= 2147483646) {
    throw new MemoryError("MEMORY_UNAVAILABLE")
  }
  const now = Date.now()
  // The locked managed row must replace the JSON snapshot before Medusa's
  // generated CRUD deep-merges it. Omitted settings withdraw previous values.
  row.preferences = structuredClone(change.preferences)
  return service.updateAiPreferences(
    {
      id: row.id,
      revision: row.revision + 1,
      enabled: true,
      preferences: change.preferences,
      expires_at: new Date(now + change.ttlDays * 86400000),
      provenance: {
        source: "customer-settings",
        sourceTurn: null,
        eventId: randomUUID(),
        consentVersion: "shopping-consent-v1",
        consentedAt: change.operation === "enable" ? now : before.provenance!.consentedAt,
        recordedAt: now,
      },
    },
    context,
  )
}
