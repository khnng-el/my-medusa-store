import { checkProtocol, ProtocolSchema } from "./evaluation-protocol"
import type { Protocol } from "./evaluation-protocol"
import { AiError } from "./errors"

export const HELD_OUT_MIN_REMAINING_CALLS = 24

type Input = {
  protocol: unknown
  texts: { devText: string; heldText: string; memoryText?: string }
  configurationId: "B0" | "B1" | "B2"
  promptVersion: string
  model: string
  generation: { temperature: number; maxOutputTokens: number }
  ceilings: { modelAttempts: number; toolCalls: number; deadlineMs: number }
  existingHeldOutRuns: ReadonlyArray<{ configurationId: string }>
}

/**
 * Held-out may only run against a frozen, hash-verified protocol, with exactly the frozen model, generation settings,
 * ceilings and prompt label, and never more than the frozen number of runs per configuration (failed runs are not retried).
 */
export function assertHeldOutAllowed(input: Input): Protocol {
  const parsed = ProtocolSchema.safeParse(input.protocol)
  if (!parsed.success || parsed.data.status !== "frozen") { throw new AiError("configuration") }
  const protocol = parsed.data
  const check = checkProtocol(protocol, { ...input.texts, runs: [] })
  if (check.errors.length || check.pending.length) { throw new AiError("configuration") }
  const shared = protocol.shared
  if (shared.model !== input.model ||
    shared.generation?.temperature !== input.generation.temperature ||
    shared.generation?.maxOutputTokens !== input.generation.maxOutputTokens ||
    shared.ceilings?.maxModelCalls !== input.ceilings.modelAttempts ||
    shared.ceilings?.maxToolCalls !== input.ceilings.toolCalls ||
    shared.ceilings?.deadlineMs !== input.ceilings.deadlineMs ||
    protocol.perConfig[input.configurationId].promptVersion !== input.promptVersion) {
    throw new AiError("configuration")
  }
  const used = input.existingHeldOutRuns.filter((run) => run.configurationId === input.configurationId).length
  if (used >= protocol.runs.heldOutRunsPerConfiguration) { throw new AiError("configuration") }
  return protocol
}
