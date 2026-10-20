import { createHash, randomBytes } from "node:crypto"
import { runtimeConfiguration } from "../runtime-configuration"

// Telemetry must never break a turn: an invalid deployment setting already fails the turn itself.
function activeConfiguration(): "B1" | "B2" {
  try { return runtimeConfiguration().configurationId } catch { return "B1" }
}

export type MetadataConfig = { url: string; publicKey: string; secretKey: string; timeoutMs?: number }
type Span = Record<string, unknown>
const stages = new Set(["dispatch", "validation", "commit", "replay", "request", "reservation"])
const codes = new Set(["invalid_input", "currency_mismatch", "budget_exceeded", "timeout", "auth", "rate_limit", "network", "upstream", "invalid_response", "truncated", "invalid_tool", "invalid_output", "configuration"])
const numbers = new Set(["durationMs", "modelCalls", "toolCalls", "retries", "inputTokens", "outputTokens"])

export const telemetryTraceId = (correlation: string) => createHash("sha256").update(`ai-trace-v1:${correlation}`).digest("hex").slice(0, 32)
export const telemetryBoundaryId = (correlation: string, stage: string) => createHash("sha256").update(`ai-span-v1:${correlation}:${stage}`).digest("hex").slice(0, 16)

export function metadataConfig(env: NodeJS.ProcessEnv): MetadataConfig | null {
  if (env.AI_TELEMETRY_MODE !== "metadata") { return null }
  try {
    const url = new URL(env.AI_LANGFUSE_URL ?? "")
    const publicKey = env.AI_LANGFUSE_PUBLIC_KEY ?? "", secretKey = env.AI_LANGFUSE_SECRET_KEY ?? ""
    if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port || url.username || url.password || url.search || url.hash ||
      url.pathname !== "/" || [publicKey, secretKey].some((v) => !/^[\x21-\x7e]{1,512}$/.test(v))) { return null }
    return { url: url.origin, publicKey, secretKey }
  } catch { return null }
}

function attributes(stage: string, data: Record<string, unknown>) {
  const safe: Record<string, string | number | boolean> = { stage, role: "coordinator", configurationId: activeConfiguration(), runtimeVersion: "medusa-2.19-pl09", costState: "unknown" }
  if (data.status === "ok" || data.status === "error") { safe.status = data.status }
  if (typeof data.code === "string" && codes.has(data.code)) {
    safe.code = data.code
    safe.errorGroup = data.code === "auth" ? "auth" : data.code === "invalid_input" ? "input" : stage === "validation" ? "data" : "runtime"
  }
  for (const key of numbers) {
    const value = data[key]
    if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1e9) { safe[key] = value }
  }
  safe.usageState = typeof safe.inputTokens === "number" && typeof safe.outputTokens === "number" ? "known" : "unknown"
  if (typeof data.replayed === "boolean") { safe.replayed = data.replayed }
  return Object.entries(safe).map(([key, value]) => ({ key: `langfuse.observation.metadata.${key}`, value: {
    [typeof value === "number" ? "doubleValue" : typeof value === "boolean" ? "boolValue" : "stringValue"]: value,
  } }))
}

export class MetadataTurn {
  private readonly started = performance.now()
  private readonly wall = Date.now()
  private readonly spans: Span[] = []
  private finished = false
  private links: { traceId: string; spanId: string }[] = []
  constructor(private readonly owner: MetadataObserver, private readonly correlation: string) {}
  link(previousCorrelation: string) {
    if (!this.finished && this.links.length < 1) {
      this.links.push({ traceId: telemetryTraceId(previousCorrelation), spanId: telemetryBoundaryId(previousCorrelation, "turn") })
    }
  }
  begin(stage: string) { return { start: Date.now(), monotonic: performance.now(), id: telemetryBoundaryId(this.correlation, stage) } }
  end(stage: string, start: ReturnType<MetadataTurn["begin"]>, metadata: Record<string, unknown> = {}) {
    if (!stages.has(stage) || this.finished || this.spans.length >= 32) { return }
    this.spans.push(this.span(`medusa.${stage}`, start.id, start.start, Date.now(), {
      ...metadata, durationMs: performance.now() - start.monotonic,
    }, telemetryBoundaryId(this.correlation, "turn")))
  }
  event(stage: string, metadata: Record<string, unknown> = {}) {
    const start = this.begin(stage)
    start.id = randomBytes(8).toString("hex")
    this.end(stage, start, metadata)
  }
  private span(name: string, id: string, start: number, end: number, metadata: Record<string, unknown>, parent?: string): Span {
    return { name, traceId: telemetryTraceId(this.correlation), spanId: id, ...(parent ? { parentSpanId: parent } : {}), kind: 1,
      startTimeUnixNano: String(BigInt(start) * 1000000n), endTimeUnixNano: String(BigInt(end) * 1000000n),
      attributes: [...attributes(name.split(".")[1], metadata), { key: "langfuse.observation.type", value: { stringValue: "span" } }],
      status: { code: metadata.status === "error" ? 2 : 1 } }
  }
  finish(metadata: Record<string, unknown> = {}) {
    if (this.finished) { return }
    this.finished = true
    const durationMs = performance.now() - this.started
    this.owner.addSample(durationMs, metadata.status === "error")
    const root = this.span("medusa.turn", telemetryBoundaryId(this.correlation, "turn"), this.wall, Date.now(), { ...metadata, durationMs })
    if (this.links.length) {
      root.links = this.links
      const reference = this.links[0]
      const rootAttributes = root.attributes as { key: string; value: Record<string, unknown> }[]
      rootAttributes.push(
        { key: "langfuse.observation.metadata.replayOfTraceId", value: { stringValue: reference.traceId } },
        { key: "langfuse.observation.metadata.replayOfSpanId", value: { stringValue: reference.spanId } },
      )
    }
    this.spans.push(root)
    this.owner.submit(this.spans)
  }
}

export class MetadataObserver {
  private queue: string[] = []
  private worker: Promise<void> | null = null
  private counters: Record<string, number> = {}
  private samples: { time: number; duration: number; error: boolean }[] = []
  constructor(private readonly config: MetadataConfig | null, private readonly fetcher: typeof fetch = fetch) {}
  start(correlation: string) { return new MetadataTurn(this, correlation) }
  addSample(duration: number, error: boolean) {
    this.samples.push({ time: Date.now(), duration, error })
    if (this.samples.length > 256) { this.samples.shift() }
  }
  private count(key: string) { this.counters[key] = (this.counters[key] ?? 0) + 1 }
  submit(spans: Span[]) {
    if (!this.config) { return }
    try {
      const body = JSON.stringify({ resourceSpans: [{ resource: { attributes: [
        { key: "service.name", value: { stringValue: "medusa-ai-backend" } },
        { key: "service.version", value: { stringValue: "2.19-pl09" } },
      ] }, scopeSpans: [{ scope: { name: "medusa.ai.metadata", version: "1" }, spans }] }] })
      if (this.queue.length >= 32 || Buffer.byteLength(body) > 131072) { this.count("dropped"); return }
      this.queue.push(body)
      this.pump()
    } catch { this.count("dropped") }
  }
  private pump() {
    if (!this.worker && this.queue.length) {
      this.worker = this.consume().finally(() => { this.worker = null
        this.pump() })
    }
  }
  private async consume() {
    const config = this.config
    if (!config) { return }
    while (this.queue.length) {
      const body = this.queue.shift()!
      const controller = new AbortController()
      let timer: ReturnType<typeof setTimeout> | undefined
      try {
        const timeout = new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => { controller.abort(); reject(new Error("EXPORT_TIMEOUT")) }, Math.max(1, Math.min(1000, config.timeoutMs ?? 1000)))
        })
        const deliver = async () => {
          const response = await this.fetcher(`${config.url}/api/public/otel/v1/traces`, { method: "POST", redirect: "error",
            headers: { "Content-Type": "application/json", Authorization: `Basic ${Buffer.from(`${config.publicKey}:${config.secretKey}`).toString("base64")}` },
            body, signal: controller.signal })
          await response.body?.cancel()
          return response.status
        }
        const status = await Promise.race([deliver(), timeout])
        this.count(status === 200 ? "exported" : "exporter_rejected")
      } catch { this.count(controller.signal.aborted ? "exporter_timeout" : "exporter_unavailable") }
      finally { if (timer) { clearTimeout(timer) } }
    }
  }
  async drain() { while (this.worker) { await this.worker } }
  snapshot() {
    const end = Date.now()
    this.samples = this.samples.filter((s) => s.time >= end - 300000)
    const sorted = this.samples.map((s) => s.duration).sort((a, b) => a - b), n = sorted.length
    return { exporter: { ...this.counters }, metrics: { sampleCount: n, windowSeconds: 300, windowStart: end - 300000, windowEnd: end, maxSamples: 256,
      p50Ms: n ? sorted[Math.ceil(n * .5) - 1] : null, p95Ms: n ? sorted[Math.ceil(n * .95) - 1] : null,
      errorRate: n ? this.samples.filter((s) => s.error).length / n : null, costState: "unknown" } }
  }
}

let instance: MetadataObserver | null = null
export function metadataObserver(): MetadataObserver {
  instance ??= new MetadataObserver(metadataConfig(process.env))
  return instance
}
