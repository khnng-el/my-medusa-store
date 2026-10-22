import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { z } from "@medusajs/framework/zod"
import { IdSchema } from "../contracts"
import type { ChatResult } from "../contracts"
import type { SessionView } from "../../../modules/ai-conversation/contracts"
import type { PythonEnvelope } from "./client"
import type { Authority, VectorAuthority } from "./contracts"
import { sameWireValue } from "./contracts"
import { validToken } from "./http"
import { AiError } from "../errors"
import type { MemoryEnvelope } from "../memory/contracts"

const digest = z.string().regex(/^[a-f0-9]{64}$/)
const epoch = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
const serverId = z.string().regex(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/)
export const BindingSchema = z.strictObject({ sessionId: IdSchema, ownerDigest: digest, salesDigest: digest,
  sessionRevision: z.number().int().min(0).max(60), sessionExpiresAt: epoch,
  configurationId: z.enum(["B0", "B1", "B2"]), promptVersion: IdSchema, runtimeVersion: IdSchema })
const proofSchema = z.strictObject({ binding: BindingSchema, issuedAt: epoch, expiresAt: epoch, signature: digest })
const intentSchema = z.strictObject({ requestKey: digest, inputDigest: digest })
export const ExecutionSchema = z.strictObject({ version: z.literal("checkpoint-execution-v1"), purpose: z.literal("execute"),
  leaseId: IdSchema, traceId: IdSchema, intent: intentSchema, policyGeneration: z.string().regex(/^pysnap_[a-f0-9]{64}$/),
  proof: proofSchema, signature: digest })
export const DeletionSchema = z.strictObject({ version: z.literal("checkpoint-deletion-v1"), purpose: z.literal("delete"),
  proof: proofSchema, signature: digest })
const usageSchema = z.strictObject({ modelCalls: z.number().int().min(0).max(4), toolCalls: z.number().int().min(0).max(6),
  retries: z.number().int().min(0).max(1) })
export const ReceiptSchema = z.strictObject({ version: z.literal("checkpoint-receipt-v1"), runId: serverId, threadId: serverId,
  leaseId: IdSchema, traceId: IdSchema, bindingDigest: digest, sessionRevision: z.number().int().min(0).max(60),
  intent: intentSchema, startedAt: epoch, deadlineAt: epoch, attemptUsage: usageSchema, usage: usageSchema,
  resultDigest: digest, signature: digest })
export type ExecutionEnvelope = z.infer<typeof ExecutionSchema>
export type DeletionEnvelope = z.infer<typeof DeletionSchema>
export type ResultReceipt = z.infer<typeof ReceiptSchema>
type Binding = z.infer<typeof BindingSchema>

export function canonical(value: unknown): string {
  const sort = (item: unknown): unknown => Array.isArray(item) ? item.map(sort) :
    item && typeof item === "object" ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([key, entry]) => [key, sort(entry)])) : item
  return JSON.stringify(sort(JSON.parse(JSON.stringify(value))))
}
export const sha256 = (value: unknown): string => createHash("sha256").update(canonical(value)).digest("hex")
export const signCheckpoint = (value: unknown, key: string): string => createHmac("sha256", key).update(canonical(value)).digest("hex")
const matches = (a: string, b: string): boolean => /^[a-f0-9]{64}$/.test(a) && timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"))

export function checkpointFromEnv(env: NodeJS.ProcessEnv = process.env): { key: string; runtimeVersion: string } | null {
  const mode = env.AI_PYTHON_CHECKPOINT_MODE ?? "off"
  if (mode === "off") { return null }
  const key = env.AI_CHECKPOINT_AUTHORITY_KEY, runtimeVersion = env.AI_CHECKPOINT_RUNTIME_VERSION
  if (mode !== "postgres" || !validToken(key) || key === env.AI_SERVICE_TOKEN || key === env.AI_MEDUSA_TOOL_TOKEN ||
    !runtimeVersion || !/^py_rt_[a-f0-9]{64}$/.test(runtimeVersion)) { throw new AiError("configuration") }
  return { key, runtimeVersion }
}
export function resolveBinding(session: SessionView, runtimeVersion: string, key: string): Binding {
  return BindingSchema.parse({ sessionId: session.id, ownerDigest: createHmac("sha256", key)
    .update(`checkpoint-owner-v1:${session.id}`).digest("hex"), salesDigest: sha256(session.sales),
    sessionRevision: session.revision, sessionExpiresAt: new Date(session.expiresAt).getTime(),
    configurationId: session.configurationId, promptVersion: session.promptVersion, runtimeVersion })
}
export function bindingDigest(binding: Binding): string {
  const { sessionRevision, ...scope } = binding
  return sha256(scope)
}
function proof(binding: Binding, issuedAt: number, expiresAt: number, key: string) {
  if (expiresAt <= issuedAt || expiresAt - issuedAt > 20000 || expiresAt > binding.sessionExpiresAt) { throw new AiError("auth") }
  return { binding, issuedAt, expiresAt, signature: signCheckpoint({ version: "checkpoint-authority-v1", binding, issuedAt, expiresAt }, key) }
}
export function issueExecution(input: { session: SessionView; authority: Authority; chat: PythonEnvelope["chat"];
  requestId: string; policyGeneration: string; vectorAuthority?: VectorAuthority; memory?: MemoryEnvelope; runtimeVersion: string; key: string }): ExecutionEnvelope {
  const { traceId, ...chat } = input.chat
  const payload = { version: "checkpoint-execution-v1", purpose: "execute", leaseId: input.authority.leaseId, traceId,
    intent: { requestKey: signCheckpoint({ version: "checkpoint-request-v1", sessionId: input.session.id, requestId: input.requestId }, input.key),
      inputDigest: sha256({ chat, policyGeneration: input.policyGeneration, vectorAuthority: input.vectorAuthority ?? null,
        ...(input.memory ? { memory: input.memory } : {}) }) },
    policyGeneration: input.policyGeneration,
    proof: proof(resolveBinding(input.session, input.runtimeVersion, input.key), input.authority.issuedAt, input.authority.expiresAt, input.key) }
  return ExecutionSchema.parse({ ...payload, signature: signCheckpoint(payload, input.key) })
}
export function issueDeletion(session: SessionView, runtimeVersion: string, key: string, now = Date.now()): DeletionEnvelope {
  const payload = { version: "checkpoint-deletion-v1", purpose: "delete",
    proof: proof(resolveBinding(session, runtimeVersion, key), now, Math.min(now + 20000, new Date(session.expiresAt).getTime()), key) }
  return DeletionSchema.parse({ ...payload, signature: signCheckpoint(payload, key) })
}
function verifyProof(scope: z.infer<typeof proofSchema>, key: string, now: number): void {
  if (scope.issuedAt > now || scope.expiresAt <= now || scope.expiresAt - scope.issuedAt > 20000 ||
    scope.expiresAt > scope.binding.sessionExpiresAt ||
    !matches(scope.signature, signCheckpoint({ version: "checkpoint-authority-v1", binding: scope.binding,
      issuedAt: scope.issuedAt, expiresAt: scope.expiresAt }, key))) { throw new AiError("auth") }
}
export function verifyExecution(value: unknown, key: string, now = Date.now()): ExecutionEnvelope {
  const parsed = ExecutionSchema.safeParse(value)
  if (!parsed.success) { throw new AiError("auth") }
  const { signature, ...payload } = parsed.data
  if (!matches(signature, signCheckpoint(payload, key))) { throw new AiError("auth") }
  verifyProof(payload.proof, key, now)
  return parsed.data
}
export function verifyDeletion(value: unknown, key: string, now = Date.now()): DeletionEnvelope {
  const parsed = DeletionSchema.safeParse(value)
  if (!parsed.success) { throw new AiError("auth") }
  const { signature, ...payload } = parsed.data
  if (!matches(signature, signCheckpoint(payload, key))) { throw new AiError("auth") }
  verifyProof(payload.proof, key, now)
  return parsed.data
}
export function verifyReceipt(value: unknown, execution: ExecutionEnvelope, result: ChatResult, key: string,
  leaseSequence: number, now = Date.now()): ResultReceipt {
  const parsed = ReceiptSchema.safeParse(value)
  if (!parsed.success) { throw new AiError("invalid_response") }
  const receipt = parsed.data, { signature, ...payload } = receipt
  const { usage, ...core } = result
  const current = { modelCalls: usage.modelCalls, toolCalls: usage.toolCalls, retries: usage.retries }
  if (!matches(signature, signCheckpoint(payload, key)) || receipt.leaseId !== execution.leaseId || receipt.traceId !== execution.traceId ||
    receipt.bindingDigest !== bindingDigest(execution.proof.binding) || receipt.sessionRevision !== execution.proof.binding.sessionRevision ||
    !sameWireValue(receipt.intent, execution.intent) || !sameWireValue(receipt.usage, current) || receipt.resultDigest !== sha256(core) ||
    receipt.startedAt > execution.proof.issuedAt || receipt.deadlineAt > receipt.startedAt + 20000 || receipt.deadlineAt <= now ||
    receipt.deadlineAt > execution.proof.expiresAt || receipt.deadlineAt > execution.proof.binding.sessionExpiresAt ||
    usage.totalMs + 1000 < now - receipt.startedAt || receipt.usage.toolCalls - receipt.attemptUsage.toolCalls !== leaseSequence ||
    receipt.usage.modelCalls < receipt.attemptUsage.modelCalls || receipt.usage.retries < receipt.attemptUsage.retries) {
    throw new AiError("invalid_response")
  }
  return receipt
}
