import { createHmac } from "node:crypto"
import { z } from "@medusajs/framework/zod"
import { AmountSchema, IdSchema } from "../contracts"
import { AiError } from "../errors"

export const MEMORY_RETENTION_MS = 30 * 86400000
const revision = z.number().int().min(0).max(2147483646)
const timestamp = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
const sizes = z.enum(["XS", "S", "M", "L", "XL", "XXL"])
const colors = z.enum(["black", "white", "blue", "red", "green", "yellow", "pink", "purple", "brown", "gray", "beige"])
const categories = z.enum(["shirt", "t-shirt", "trousers", "jeans", "dress", "skirt", "jacket", "shoes", "accessories"])
const uniqueValues = <T extends z.ZodTypeAny>(value: T) => z.array(value).min(1).max(6).refine((items) => new Set(items).size === items.length)

export const PreferenceValuesSchema = z.strictObject({
  sizes: uniqueValues(sizes).optional(), colors: uniqueValues(colors).optional(), categories: uniqueValues(categories).optional(),
  budget: z.strictObject({ amount: AmountSchema.refine((value) => /[1-9]/.test(value)),
    currency: z.enum(["VND", "USD", "EUR", "GBP"]) }).optional(),
})
export type PreferenceValues = z.infer<typeof PreferenceValuesSchema>
export const PreferenceProvenanceSchema = z.strictObject({ source: z.literal("customer-settings"), sourceTurn: z.null(),
  eventId: z.string().uuid(), consentVersion: z.literal("shopping-consent-v1"), consentedAt: timestamp, recordedAt: timestamp })
export const MemorySnapshotSchema = z.strictObject({ subject: z.string().regex(/^aipref_[a-f0-9]{64}$/), revision,
  enabled: z.boolean(), expiresAt: timestamp.nullable(), preferences: PreferenceValuesSchema.nullable(),
  provenance: PreferenceProvenanceSchema.nullable(),
}).superRefine((value, context) => {
  const valid = value.enabled ? value.preferences !== null && value.provenance !== null && value.expiresAt !== null &&
    value.revision > 0 && value.provenance.consentedAt <= value.provenance.recordedAt &&
    value.provenance.recordedAt < value.expiresAt && value.expiresAt - value.provenance.recordedAt <= MEMORY_RETENTION_MS :
    value.preferences === null && value.provenance === null && value.expiresAt === null
  if (!valid) { context.addIssue({ code: "custom", message: "Invalid memory lifecycle" }) }
})
export type MemorySnapshot = z.infer<typeof MemorySnapshotSchema>
export const MemoryEnvelopeSchema = z.strictObject({ version: z.literal("shopping-memory-v1"), snapshot: MemorySnapshotSchema.nullable() })
export type MemoryEnvelope = z.infer<typeof MemoryEnvelopeSchema>
export const MemoryAuthoritySchema = z.strictObject({ version: z.literal("shopping-memory-check-v1"),
  leaseId: IdSchema, traceId: IdSchema, memoryDigest: z.string().regex(/^[a-f0-9]{64}$/) })
export type MemoryAuthorityRequest = z.infer<typeof MemoryAuthoritySchema>
export const PreferenceChangeSchema = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("enable"), expectedVersion: revision, consent: z.literal(true),
    preferences: PreferenceValuesSchema, ttlDays: z.number().int().min(1).max(30).default(7) }),
  z.strictObject({ operation: z.literal("replace"), expectedVersion: revision,
    preferences: PreferenceValuesSchema, ttlDays: z.number().int().min(1).max(30).default(7) }),
  z.strictObject({ operation: z.literal("disable"), expectedVersion: revision }),
])
export const PreferenceDeleteSchema = z.strictObject({ expectedVersion: revision })
export type PreferenceChange = z.infer<typeof PreferenceChangeSchema> | { operation: "delete"; expectedVersion: number }
export class MemoryError extends Error {
  constructor(public readonly code: "MEMORY_UNAUTHORIZED" | "MEMORY_CONFLICT" | "MEMORY_CONSENT_REQUIRED" | "MEMORY_UNAVAILABLE") {
    super(code)
    this.name = "MemoryError"
  }
}
export function memoryFromEnv(env: NodeJS.ProcessEnv = process.env): { key: string } | null {
  const mode = env.AI_PYTHON_MEMORY_MODE ?? "off"
  if (mode === "off") { return null }
  const key = env.AI_MEMORY_SUBJECT_KEY ?? ""
  if (mode !== "medusa" || !/^[\x21-\x7e]{32,512}$/.test(key) ||
    [env.AI_SERVICE_TOKEN, env.AI_MEDUSA_TOOL_TOKEN, env.AI_CHECKPOINT_AUTHORITY_KEY].includes(key)) { throw new AiError("configuration") }
  return { key }
}
export function preferenceSubject(customerId: string, channelId: string, key: string): string {
  IdSchema.parse(customerId)
  IdSchema.parse(channelId)
  if (!/^[\x21-\x7e]{32,512}$/.test(key)) { throw new AiError("configuration") }
  return "aipref_" + createHmac("sha256", key).update(JSON.stringify(["shopping-subject-v1", customerId, channelId])).digest("hex")
}
export function assertMemoryCurrent(value: unknown, now = Date.now()): void {
  const parsed = MemoryEnvelopeSchema.safeParse(value)
  if (!parsed.success) { throw new AiError("auth") }
  const snapshot = parsed.data.snapshot
  if (snapshot?.enabled && (snapshot.expiresAt! <= now || snapshot.provenance!.recordedAt > now + 1000)) { throw new AiError("auth") }
}
