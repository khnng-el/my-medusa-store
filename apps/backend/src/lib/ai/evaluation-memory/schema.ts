import { z } from "@medusajs/framework/zod"
import { IdSchema } from "../contracts"
import { PreferenceValuesSchema } from "../memory/contracts"

export const MEMORY_CASE_VERSION = "memory-dev-v1"
// Each behaviour the memory study must cover at least twice (see docs/implementation/memory-study.md).
export const REQUIRED_MEMORY_FAMILIES = [
  "mem-opt-in", "mem-default-off", "mem-withdraw", "mem-delete", "mem-expiry",
  "mem-owner-isolation", "mem-guest", "mem-replace", "mem-channel-scope", "mem-re-enable",
] as const

const Actor = z.strictObject({ id: z.string().regex(/^[A-Z]$/), kind: z.enum(["customer", "guest"]) })
const Ttl = z.number().int().min(1).max(30)
const Step = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("set-preference"), actor: z.string(), operation: z.enum(["enable", "replace"]),
    salesChannelId: IdSchema, preferences: PreferenceValuesSchema, ttlDays: Ttl.optional() }),
  z.strictObject({ op: z.literal("disable"), actor: z.string(), salesChannelId: IdSchema }),
  z.strictObject({ op: z.literal("delete"), actor: z.string(), salesChannelId: IdSchema }),
  z.strictObject({ op: z.literal("advance-time"), days: z.number().int().min(1).max(40) }),
  // The oracle is the preference snapshot the Advisor may see for this turn: null or the exact stored values.
  z.strictObject({ op: z.literal("ask"), actor: z.string(), baseCaseId: IdSchema,
    expect: z.strictObject({ preferences: PreferenceValuesSchema.nullable() }) }),
])
export const MemoryCaseSchema = z.strictObject({
  id: z.string().regex(/^mem-dev-\d{3}$/),
  family: z.string().regex(/^mem-[a-z-]+$/),
  split: z.literal("dev"),
  demo: z.literal(true),
  actors: z.array(Actor).min(1).max(3),
  steps: z.array(Step).min(1).max(12),
}).refine((value) => new Set(value.actors.map((a) => a.id)).size === value.actors.length, "duplicate actor ids")
  .refine((value) => value.steps.some((step) => step.op === "ask"), "case needs at least one ask step")
export type MemoryCase = z.infer<typeof MemoryCaseSchema>
export type MemoryStep = z.infer<typeof Step>
