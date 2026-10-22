import { z } from "@medusajs/framework/zod"
import { ChatResultSchema } from "../contracts"
import type { ChatResult, ConversationState, SalesContext } from "../contracts"
import { AiError, AiErrorCodeSchema } from "../errors"
import { validateChatResult } from "../validation"
import type { Authority, VectorAuthority } from "./contracts"
import { sameWireValue } from "./contracts"
import { validToken } from "./http"
import type { ToolLease } from "./lease"
import { ReceiptSchema, verifyReceipt } from "./checkpoint"
import type { ExecutionEnvelope, ResultReceipt, DeletionEnvelope } from "./checkpoint"
import type { MemoryEnvelope } from "../memory/contracts"
import { runtimeConfiguration } from "../runtime-configuration"

export type PythonEnvelope = { version: "python-medusa-v1"; authority: Authority; vectorAuthority?: VectorAuthority; execution?: ExecutionEnvelope; memory?: MemoryEnvelope;
  chat: { version: "python-chat-v1"; message: string; traceId: string; sales: SalesContext; state: ConversationState } }

export function fixedBaseUrl(value: string): string {
  try {
    const url = new URL(value)
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      !url.hostname || url.search || url.hash || !["", "/"].includes(url.pathname) ||
      (url.protocol === "http:" && !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))) {
      throw new AiError("configuration")
    }
    return url.origin
  } catch { throw new AiError("configuration") }
}

function parseResult(value: unknown, traceId: string): ChatResult {
  const parsed = ChatResultSchema.safeParse(value)
  if (!parsed.success || parsed.data.traceId !== traceId || parsed.data.usage.modelCalls > 4 ||
    parsed.data.usage.toolCalls > 6 || parsed.data.usage.retries > 1 || parsed.data.usage.totalMs > 21000) {
    throw new AiError("invalid_response")
  }
  return parsed.data
}

const NativeResultSchema = z.strictObject({ result: ChatResultSchema, receipt: ReceiptSchema })
export type NativeResult = { result: ChatResult; receipt: ResultReceipt }

export function validatePythonResult(value: unknown, lease: ToolLease, execution?: ExecutionEnvelope, key?: string): ChatResult {
  const native = execution ? NativeResultSchema.safeParse(value) : null
  if (execution && (!native?.success || !key)) { throw new AiError("invalid_response") }
  const result = parseResult(native?.success ? native.data.result : value, lease.traceId)
  if (execution && key && native?.success) { verifyReceipt(native.data.receipt, execution, result, key, lease.sequence) }
  if ((result.citations.length && !lease.policyAttested) || (!execution && result.usage.toolCalls !== lease.sequence) ||
    (lease.query && !sameWireValue(result.nextState.conditions, lease.query))) { throw new AiError("invalid_response") }
  if (result.citations.some((c) => !lease.passages.some((p) => p.passageId === c.passageId &&
    p.sourceId === c.sourceId && p.version === c.version && result.reply.includes(p.text)))) { throw new AiError("invalid_response") }
  try {
    validateChatResult({ reply: result.reply, productIds: result.productIds, citations: result.citations },
      lease.facts, lease.passages, lease.quotes, result.nextState.conditions)
  } catch { throw new AiError("invalid_response") }
  return result
}

export function callPython(envelope: PythonEnvelope & { execution?: undefined }, baseUrl: string, token: string, fetcher?: typeof fetch): Promise<ChatResult>
export function callPython(envelope: PythonEnvelope, baseUrl: string, token: string, fetcher?: typeof fetch): Promise<ChatResult | NativeResult>
export async function callPython(envelope: PythonEnvelope, baseUrl: string, token: string,
  fetcher: typeof fetch = fetch): Promise<ChatResult | NativeResult> {
  const url = fixedBaseUrl(baseUrl)
  if (!validToken(token)) { throw new AiError("configuration") }
  const ms = envelope.authority.expiresAt - Date.now()
  if (ms <= 0) { throw new AiError("auth") }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.min(20000, ms))
  try {
    const response = await fetcher(`${url}/internal/v1/medusa-chat`, { method: "POST", redirect: "error",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json",
        "x-ai-configuration": runtimeConfiguration().configurationId },
      body: JSON.stringify(envelope), signal: controller.signal })
    if (response.status >= 300 && response.status < 400) { throw new AiError("upstream") }
    const reader = response.body?.getReader()
    if (!reader) { throw new AiError("invalid_response") }
    const chunks: Uint8Array[] = []
    let size = 0
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) { break }
        size += value.length
        if (size > 131072) { throw new AiError("invalid_response") }
        chunks.push(value)
      }
    } finally { await reader.cancel() }
    let raw: unknown
    try { raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks))) }
    catch { throw new AiError("invalid_response") }
    if (response.status !== 200) {
      const error = z.strictObject({ errorCode: AiErrorCodeSchema }).safeParse(raw)
      throw new AiError(error.success ? error.data.errorCode : "upstream")
    }
    if (envelope.execution) {
      const native = NativeResultSchema.safeParse(raw)
      if (!native.success) { throw new AiError("invalid_response") }
      return { result: parseResult(native.data.result, envelope.chat.traceId), receipt: native.data.receipt }
    }
    return parseResult(raw, envelope.chat.traceId)
  } catch (error) {
    if (controller.signal.aborted) { throw new AiError("timeout") }
    if (error instanceof AiError) { throw error }
    throw new AiError("network")
  } finally { clearTimeout(timer) }
}

export async function deletePythonCheckpoints(envelope: DeletionEnvelope, baseUrl: string, token: string): Promise<void> {
  const url = fixedBaseUrl(baseUrl)
  if (!validToken(token)) { throw new AiError("configuration") }
  const ms = Math.min(5000, envelope.proof.expiresAt - Date.now())
  if (ms <= 0) { throw new AiError("auth") }
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), ms)
  try {
    const response = await fetch(`${url}/internal/v1/checkpoint-delete`, { method: "POST", redirect: "error",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(envelope), signal: controller.signal })
    const reader = response.body?.getReader()
    if (!reader || response.status !== 200) { throw new AiError("upstream") }
    const chunks: Uint8Array[] = []
    let size = 0
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) { break }
        size += value.length
        if (size > 4096) { throw new AiError("invalid_response") }
        chunks.push(value)
      }
    } finally { await reader.cancel() }
    const parsed = z.strictObject({ status: z.literal("deleted") }).safeParse(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks))))
    if (!parsed.success) { throw new AiError("invalid_response") }
  } catch (error) {
    if (error instanceof AiError) { throw error }
    throw new AiError(controller.signal.aborted ? "timeout" : "network")
  } finally { clearTimeout(timer) }
}
