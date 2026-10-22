import { z } from "@medusajs/framework/zod"

export const PROTOCOL_VERSION = "eval-protocol-v1"
const Sha256 = z.string().regex(/^[a-f0-9]{64}$/)
const Retained = z.literal(true)

export const ProtocolSchema = z.strictObject({
  protocolVersion: z.literal(PROTOCOL_VERSION),
  status: z.enum(["draft", "frozen"]),
  frozenAt: z.string().datetime().optional(),
  protocolSha256: Sha256.optional(),
  caseSets: z.strictObject({ devSha256: Sha256, heldOutSha256: Sha256, devCount: z.number().int(), heldOutCount: z.number().int() }),
  // B0/B1 never drop a component; B2 drops exactly the separate Advisor. The validator is always kept.
  configurations: z.strictObject({
    B0: z.strictObject({ kind: z.literal("single-agent"), removed: z.tuple([]), validatorRetained: Retained }),
    B1: z.strictObject({ kind: z.literal("multi-agent"), removed: z.tuple([]), validatorRetained: Retained }),
    B2: z.strictObject({ kind: z.literal("multi-agent-ablation"), removed: z.tuple([z.literal("advisor-agent")]), validatorRetained: Retained }),
  }),
  // Everything that must be identical across B0/B1/B2 lives here once; only prompts differ per configuration.
  shared: z.strictObject({
    model: z.string().min(1).nullable(),
    generation: z.strictObject({ temperature: z.number().min(0).max(2), maxOutputTokens: z.number().int().positive() }).nullable(),
    retrievalVersion: z.string().min(1),
    memoryPolicy: z.string().min(1),
    toolContractVersion: z.string().min(1).nullable(),
    ceilings: z.strictObject({ maxModelCalls: z.number().int().positive(), maxToolCalls: z.number().int().positive(), deadlineMs: z.number().int().positive() }).nullable(),
    pricing: z.strictObject({ verified: z.boolean(), source: z.string().min(1).nullable() }).nullable(),
    dataSha256: z.strictObject({ products: Sha256, policies: Sha256 }),
  }),
  perConfig: z.strictObject({
    B0: z.strictObject({ promptVersion: z.string().min(1).nullable() }),
    B1: z.strictObject({ promptVersion: z.string().min(1).nullable() }),
    B2: z.strictObject({ promptVersion: z.string().min(1).nullable() }),
  }),
  runs: z.strictObject({ heldOutRunsPerConfiguration: z.number().int().min(1), scenariosPerRun: z.number().int().positive(), minimumTotalRuns: z.number().int().positive() }),
  statistics: z.strictObject({
    confidence: z.number().min(0.8).max(0.999), intervalMethod: z.literal("wilson"),
    comparisonMethod: z.literal("paired-cluster-bootstrap"), clusterBy: z.literal("family"),
    resamples: z.number().int().min(1000), seed: z.string().min(1),
  }),
  audit: z.strictObject({ minHumanAuditRate: z.number().min(0.2).max(1), seed: z.string().min(1).nullable() }),
  studies: z.strictObject({
    retrieval: z.strictObject({ version: z.string().min(1), split: z.literal("dev"), protocolManifest: z.string().min(1),
      fixed: z.array(z.string()), varies: z.array(z.string()) }),
    memory: z.strictObject({ version: z.string().min(1), split: z.literal("dev"), fixed: z.array(z.string()),
      varies: z.array(z.string()), cases: z.strictObject({ version: z.string().min(1), count: z.number().int().positive(), sha256: Sha256 }).nullable() }),
  }),
  readiness: z.strictObject({ b2Implemented: z.boolean(), liveProviderPilotDone: z.boolean(), humanRubricAvailable: z.boolean(), allEngineeringGatesVerified: z.boolean() }),
  heldOutPolicy: z.strictObject({ executedBeforeFreeze: z.literal(false), tuneOnHeldOut: z.literal(false) }),
})
export type Protocol = z.infer<typeof ProtocolSchema>
