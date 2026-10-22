import { z } from "@medusajs/framework/zod"
import type { TraceCollector, TraceEvent } from "./contracts"
import { AiError } from "./errors"
import { AiErrorCodeSchema } from "./errors"
import { IdSchema } from "./contracts"

const eventSchema = z.object({
  stage: z.enum(["model", "tool", "validation", "routing", "handoff"]),
  status: z.enum(["ok", "error"]), durationMs: z.number().nonnegative(),
  tool: z.enum(["catalog_search", "catalog_get", "commerce_quote", "knowledge_retrieve"]).optional(),
  model: z.string().max(128).regex(/^(deepseek-[a-zA-Z0-9.-]+|scripted-offline|(?:alitp-intl|cx|ag)\/[a-z0-9.-]+)$/i).optional(),
  agent: z.enum(["coordinator", "product", "advisor", "support"]).optional(),
  promptVersion: z.enum(["b0-v1", "b0-v2", "b0-v3", "coordinator-v1", "coordinator-v2", "coordinator-v3", "coordinator-v4", "product-v1", "product-v2", "product-v3",
    "advisor-v1", "advisor-v2", "advisor-v3", "advisor-v4", "support-v1", "support-v2"]).optional(),
  configurationId: z.enum(["B0", "B1", "B2"]).optional(),
  branch: z.enum(["clarify", "product", "policy", "combined"]).optional(),
  code: AiErrorCodeSchema.optional(),
  sender: z.enum(["coordinator", "product", "advisor", "support"]).optional(),
  traceId: IdSchema.optional(), taskId: IdSchema.optional(),
  parentTaskId: IdSchema.nullable().optional(),
  handoffVersion: z.literal("ai-handoff-v1").optional(),
  semanticVersion: z.literal("commerce-semantics-v2").optional(),
  handoffStatus: z.enum(["ok", "empty", "error"]).optional(),
  factCount: z.number().int().min(0).max(20).optional(),
  quoteCount: z.number().int().min(0).max(20).optional(),
  passageCount: z.number().int().min(0).max(8).optional(),
  supportStatus: z.enum(["supported", "partial", "insufficient", "no-source"]).optional(),
  claimCount: z.number().int().min(0).max(8).optional(),
  adviceStatus: z.enum(["selected", "no-match", "insufficient"]).optional(),
  selectionCount: z.number().int().min(0).max(10).optional(),
})

export class Telemetry implements TraceCollector {
  private readonly items: TraceEvent[] = []

  record(event: TraceEvent): void {
    const parsed = eventSchema.safeParse(event)
    if (!parsed.success) {
      throw new AiError("invalid_input")
    }
    this.items.push(parsed.data)
  }

  get events(): TraceEvent[] {
    return this.items.map((event) => ({ ...event }))
  }
}
