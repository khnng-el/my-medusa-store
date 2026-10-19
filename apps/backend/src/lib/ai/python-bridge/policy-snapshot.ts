import { createHash } from "node:crypto"
import { lstat, open } from "node:fs/promises"
import { constants } from "node:fs"
import { isAbsolute } from "node:path"
import { z } from "@medusajs/framework/zod"
import { IdSchema, PolicyPassageSchema } from "../contracts"
import type { PolicyPassage } from "../contracts"
import { AiError } from "../errors"
import type { ToolLease } from "./lease"

const documentSchema = z.strictObject({ sourceId: IdSchema, documentId: IdSchema, version: IdSchema,
  text: z.string().trim().min(1).max(12000), demo: z.boolean() })
const registrySchema = z.strictObject({ version: z.literal("policy-snapshot-v1"), scopes: z.array(z.strictObject({
  salesChannelId: IdSchema, locale: z.literal("vi"), documents: z.array(documentSchema).max(50),
})).max(100) })
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex")
export type PolicyDocumentRef = { sourceId: string; documentId: string; version: string; demo: boolean; contentHash: string }
export type PolicySnapshot = { generation: string; scope: { salesChannelId: string; locale: "vi" }; passages: PolicyPassage[]; documents: PolicyDocumentRef[] }

export function buildPolicySnapshot(value: unknown, channel: string): PolicySnapshot {
  const parsed = registrySchema.safeParse(value)
  if (!parsed.success || new Set(parsed.data.scopes.map((s) => s.salesChannelId)).size !== parsed.data.scopes.length) {
    throw new AiError("configuration")
  }
  const selected = parsed.data.scopes.find((s) => s.salesChannelId === channel)
  if (!selected) { throw new AiError("configuration") }
  const docs = selected.documents.sort((a, b) => {
    if (a.sourceId !== b.sourceId) { return a.sourceId < b.sourceId ? -1 : 1 }
    const left = a.documentId, right = b.documentId
    return left < right ? -1 : left > right ? 1 : 0
  })
  if (new Set(docs.map((d) => `${d.sourceId}/${d.documentId}`)).size !== docs.length) { throw new AiError("configuration") }
  const sources = new Map<string, string>()
  const passages: PolicyPassage[] = []
  for (const doc of docs) {
    const version = JSON.stringify([doc.version, doc.demo])
    if (sources.has(doc.sourceId) && sources.get(doc.sourceId) !== version) { throw new AiError("configuration") }
    sources.set(doc.sourceId, version)
    const letters = Array.from(doc.text)
    for (let start = 0; start < letters.length; start += 600) {
      const text = letters.slice(start, start + 600).join("").trim()
      if (text) { passages.push(PolicyPassageSchema.parse({ sourceId: doc.sourceId, version: doc.version, demo: doc.demo,
        passageId: `pypassage_${hash([doc.sourceId, doc.documentId, start / 600]).slice(0, 32)}`, text })) }
    }
  }
  if (passages.length > 500) { throw new AiError("configuration") }
  return { scope: { salesChannelId: channel, locale: "vi" }, passages,
    documents: docs.map((d) => ({ sourceId: d.sourceId, documentId: d.documentId, version: d.version, demo: d.demo, contentHash: hash(d.text) })),
    generation: `pysnap_${hash([channel, "vi", docs.map((d) => [d.sourceId, d.documentId, d.version, d.demo, d.text])])}` }
}

export async function loadPolicySnapshot(path: string, channel: string): Promise<PolicySnapshot> {
  try {
    if (!isAbsolute(path) || path.split("/").some((p) => p.startsWith(".env"))) { throw new AiError("configuration") }
    const stat = await lstat(path)
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 2000000) { throw new AiError("configuration") }
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW)
    try {
      const body = Buffer.alloc(2000001)
      const { bytesRead } = await file.read(body, 0, body.length, 0)
      if (bytesRead > 2000000) { throw new AiError("configuration") }
      const raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body.subarray(0, bytesRead)), (key, item) => {
        if (["__proto__", "constructor", "prototype"].includes(key)) { throw new AiError("configuration") }
        return item
      })
      return buildPolicySnapshot(raw, channel)
    } finally { await file.close() }
  } catch { throw new AiError("configuration") }
}

export async function assertPolicyFresh(snapshot: PolicySnapshot, path: string): Promise<void> {
  const current = await loadPolicySnapshot(path, snapshot.scope.salesChannelId)
  if (current.generation !== snapshot.generation) { throw new AiError("invalid_response") }
}

export function attestPolicy(lease: ToolLease, input: { generation: string; passageIds: string[]; indexGeneration?: string }): PolicyPassage[] {
  if (!lease.policy || lease.policyAttested || lease.policy.scope.salesChannelId !== lease.sales.salesChannelId ||
    lease.policy.generation !== input.generation ||
    (lease.vectorAuthority?.indexGeneration !== input.indexGeneration) ||
    input.passageIds.some((id) => !lease.policy!.passages.some((p) => p.passageId === id))) {
    throw new AiError("invalid_tool")
  }
  const passages = input.passageIds.map((id) => lease.policy!.passages.find((p) => p.passageId === id)!)
  lease.passages = structuredClone(passages)
  lease.policyAttested = true
  return structuredClone(passages)
}
