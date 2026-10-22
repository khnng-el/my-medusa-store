import { createHash } from "node:crypto"
import { isAbsolute } from "node:path"
import { z } from "@medusajs/framework/zod"
import { IdSchema, PolicyPassageSchema } from "../contracts"
import { AiError } from "../errors"
import { withWriterLock } from "../knowledge/writer-lock"
import type { PolicySnapshot } from "./policy-snapshot"
import type { VectorAuthority } from "./contracts"
import { sameWireValue } from "./contracts"

export const PYTHON_E5_MODEL_ID = "e5small_761b726dd34fb83930e26aab4e9ac3899aa1fa78_q8_ort1232_tok0221_np234_mean_l2_p512_v1"
const PROTOCOL = "python-knowledge-v1"
const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex")
const pointId = (v: unknown) => {
  const d = hash(v).slice(0, 32)
  return `${d.slice(0, 8)}-${d.slice(8, 12)}-${d.slice(12, 16)}-${d.slice(16, 20)}-${d.slice(20)}`
}
const scopeSchema = z.strictObject({ salesChannelId: IdSchema, locale: z.literal("vi") })
const manifestSchema = z.strictObject({ protocol: z.literal(PROTOCOL), generation: z.string().regex(/^pyidx_[a-f0-9]{64}$/),
  policyGeneration: z.string().regex(/^pysnap_[a-f0-9]{64}$/), scope: scopeSchema, modelId: IdSchema,
  dimension: z.literal(384), passageCount: z.number().int().min(0).max(500),
  documents: z.array(z.strictObject({ sourceId: IdSchema, documentId: IdSchema, version: IdSchema, demo: z.boolean(), contentHash: z.string().regex(/^[a-f0-9]{64}$/) })).max(50),
  passages: z.array(PolicyPassageSchema).max(500) })
export type PythonManifest = z.infer<typeof manifestSchema>

export function buildPythonManifest(snapshot: PolicySnapshot, modelId = PYTHON_E5_MODEL_ID): PythonManifest {
  const identity = [snapshot.generation, modelId, 384,
    snapshot.documents.map((d) => [d.sourceId, d.documentId, d.version, d.demo, d.contentHash]),
    snapshot.passages.map((p) => [p.passageId, p.sourceId, p.version, p.demo, p.text])]
  return manifestSchema.parse({ protocol: PROTOCOL, generation: `pyidx_${hash(identity)}`, policyGeneration: snapshot.generation,
    scope: snapshot.scope, modelId, dimension: 384, passageCount: snapshot.passages.length, documents: snapshot.documents, passages: snapshot.passages })
}

export class PythonVectorAuthority {
  private readonly url: string
  constructor(private readonly config: { url: string; collection: string; lockRoot: string }, private readonly fetcher: typeof fetch = fetch) {
    try {
      const url = new URL(config.url)
      if (url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname) || !url.port || Number(url.port) < 1024 ||
        url.username || url.password || url.pathname !== "/" || url.search || url.hash || !isAbsolute(config.lockRoot) ||
        !/^ai_py_knowledge_(test_\d{14}_[a-f0-9]{8}|demo_[a-z][a-z0-9_]{0,40})$/.test(config.collection)) { throw new AiError("configuration") }
      this.url = `http://127.0.0.1:${url.port}`
    } catch { throw new AiError("configuration") }
  }
  writerKey(scope: { salesChannelId: string; locale: "vi" }): string {
    const parsed = scopeSchema.parse(scope)
    return JSON.stringify([PROTOCOL, this.url, this.config.collection, parsed.salesChannelId, "vi"])
  }
  withLock<T>(scope: { salesChannelId: string; locale: "vi" }, action: () => Promise<T>): Promise<T> {
    return withWriterLock(this.writerKey(scope), action, this.config.lockRoot)
  }
  private async request(path: string, body?: unknown): Promise<any> {
    try {
      const response = await this.fetcher(`${this.url}${path}`, { method: body ? "POST" : "GET", signal: AbortSignal.timeout(2000),
        redirect: "error", ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) })
      if (!response.ok || !response.body) { await response.body?.cancel(); throw new AiError("upstream") }
      const reader = response.body.getReader(), chunks: Uint8Array[] = []
      let size = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) { break }
        size += value.length
        if (size > 2000000) { await reader.cancel(); throw new AiError("invalid_response") }
        chunks.push(value)
      }
      return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)))
    } catch (error) {
      if (error instanceof AiError) { throw error }
      throw new AiError("upstream")
    }
  }
  async assertFresh(snapshot: PolicySnapshot, authority?: VectorAuthority): Promise<PythonManifest> {
    const service = await this.request("/")
    if (service?.version !== "1.16.3") { throw new AiError("configuration") }
    const info = await this.request(`/collections/${this.config.collection}`)
    if (info?.status !== "ok" || !sameWireValue(info.result?.config?.params?.vectors, { size: 384, distance: "Cosine" })) { throw new AiError("configuration") }
    const ids = [pointId([PROTOCOL, "owner"]), pointId([PROTOCOL, "manifest", snapshot.scope.salesChannelId, "vi"])]
    const reply = await this.request(`/collections/${this.config.collection}/points`, { ids, with_payload: true, with_vector: false })
    if (reply?.status !== "ok" || !Array.isArray(reply.result) || reply.result.length !== 2) { throw new AiError("invalid_response") }
    const owner = reply.result.find((p: any) => p.id === ids[0])?.payload
    if (!sameWireValue(owner, { kind: "owner", protocol: PROTOCOL, collection: this.config.collection, dimension: 384 })) { throw new AiError("configuration") }
    const payload = reply.result.find((p: any) => p.id === ids[1])?.payload
    const manifest = manifestSchema.safeParse(payload?.manifest)
    const expected = buildPythonManifest(snapshot)
    if (payload?.kind !== "manifest" || !manifest.success || !sameWireValue(manifest.data, expected) ||
      (authority && (authority.indexGeneration !== expected.generation || authority.policyGeneration !== snapshot.generation || authority.modelId !== expected.modelId))) {
      throw new AiError("invalid_response")
    }
    return manifest.data
  }
}

export function vectorFromEnv(): { mode: "vector" | "vector-fallback"; vector: PythonVectorAuthority } | null {
  const mode = process.env.AI_PYTHON_RETRIEVAL_MODE ?? "bm25"
  if (mode === "bm25") { return null }
  if (mode !== "vector" && mode !== "vector-fallback") { throw new AiError("configuration") }
  return { mode, vector: new PythonVectorAuthority({ url: process.env.AI_PYTHON_QDRANT_URL ?? "",
    collection: process.env.AI_PYTHON_QDRANT_COLLECTION ?? "", lockRoot: process.env.AI_PYTHON_KNOWLEDGE_LOCK_ROOT ?? "" }) }
}
