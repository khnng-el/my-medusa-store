import { MetadataObserver, metadataConfig, telemetryTraceId, telemetryBoundaryId } from "../telemetry/metadata"

it("defaults off and rejects cloud or credential-bearing endpoints", () => {
  expect(metadataConfig({ LANGFUSE_SECRET_KEY: "ambient" })).toBeNull()
  for (const url of ["https://cloud.langfuse.com", "http://localhost:13090", "http://u:p@127.0.0.1:13090", "http://127.0.0.1:13090?secret"]) {
    expect(metadataConfig({ AI_TELEMETRY_MODE: "metadata", AI_LANGFUSE_URL: url, AI_LANGFUSE_PUBLIC_KEY: "p", AI_LANGFUSE_SECRET_KEY: "s" })).toBeNull()
  }
})

it("exports one safe Medusa hierarchy with correlation and no arbitrary payload", async () => {
  const bodies: any[] = []
  const observer = new MetadataObserver({ url: "http://127.0.0.1:13090", publicKey: "p", secretKey: "s" }, async (_url, options) => {
    bodies.push(JSON.parse(String(options?.body)))
    return new Response("{}", { status: 200 })
  })
  const trace = observer.start("server-trace")
  const dispatch = trace.begin("dispatch")
  trace.end("dispatch", dispatch)
  trace.event("validation", { code: "invalid_response", status: "error", message: "secret", customerId: "customer", model: "raw-secret-model" })
  trace.finish()
  await observer.drain()
  const spans = bodies[0].resourceSpans[0].scopeSpans[0].spans
  expect(spans).toHaveLength(3)
  expect(spans.every((s: any) => s.traceId === telemetryTraceId("server-trace"))).toBe(true)
  expect(spans.find((s: any) => s.name === "medusa.dispatch").parentSpanId).toBe(telemetryBoundaryId("server-trace", "turn"))
  const raw = JSON.stringify(bodies)
  expect(raw).toContain("data")
  expect(raw).toContain("unknown")
  for (const secret of ["secret", "customer", "raw-secret-model"]) expect(raw).not.toContain(secret)
})

it("bounds exporter rejection and overflow without surfacing errors", async () => {
  let calls = 0
  const observer = new MetadataObserver({ url: "http://127.0.0.1:13090", publicKey: "p", secretKey: "s" }, async () => { calls++; throw new Error("private exception") })
  for (let n = 0; n < 50; n++) observer.start(`generated-${n}`).finish()
  await observer.drain()
  expect(calls).toBeLessThanOrEqual(33)
  expect(observer.snapshot().exporter.dropped).toBeGreaterThan(0)
  expect(JSON.stringify(observer.snapshot())).not.toContain("private")
})

it("reports metric count/window and nullable zero-sample percentiles", async () => {
  const observer = new MetadataObserver(null)
  expect(observer.snapshot().metrics).toMatchObject({ sampleCount: 0, p95Ms: null, errorRate: null, windowSeconds: 300 })
  observer.start("random").finish()
  expect(observer.snapshot().metrics).toMatchObject({ sampleCount: 1, errorRate: 0, costState: "unknown" })
})

it("drains an uncooperative fetch within the timeout and never retries", async () => {
  let calls = 0
  const observer = new MetadataObserver({ url: "http://127.0.0.1:13090", publicKey: "p", secretKey: "s", timeoutMs: 10 }, async () => {
    calls++
    return await new Promise<Response>(() => {})
  })
  observer.start("random").finish()
  await observer.drain()
  expect(calls).toBe(1)
  expect(observer.snapshot().exporter.exporter_timeout).toBe(1)
})

it("exports a final span enqueued while the idle worker promise is settling", async () => {
  for (let depth = 1; depth <= 12; depth++) {
    let deliveries = 0
    let observer: MetadataObserver
    observer = new MetadataObserver({ url: "http://127.0.0.1:13090", publicKey: "p", secretKey: "s" }, async () => {
      deliveries++
      if (deliveries === 1) {
        const enqueue = (remaining: number) => queueMicrotask(() => {
          if (remaining) { enqueue(remaining - 1) }
          else { observer.start("second-server-trace").finish() }
        })
        enqueue(depth)
      }
      return new Response(null, { status: 200 })
    })
    observer.start("first-server-trace").finish()
    await observer.drain()
    await new Promise((done) => setImmediate(done))
    await observer.drain()
    expect(deliveries).toBe(2)
  }
})

it("links committed replay to its previous server trace without duplicating dispatch", async () => {
  const bodies: any[] = []
  const observer = new MetadataObserver({ url: "http://127.0.0.1:13090", publicKey: "p", secretKey: "s" }, async (_url, options) => {
    bodies.push(JSON.parse(String(options?.body)))
    return new Response("{}", { status: 200 })
  })
  const replay = observer.start("fresh-server-id")
  replay.link("previous-server-id")
  replay.event("replay", { replayed: true })
  replay.finish({ modelCalls: 0, toolCalls: 0, retries: 0 })
  await observer.drain()
  const spans = bodies[0].resourceSpans[0].scopeSpans[0].spans
  expect(spans.find((s: any) => s.name === "medusa.turn").links).toHaveLength(1)
  const rootAttributes = Object.fromEntries(spans.find((s: any) => s.name === "medusa.turn").attributes.map((a: any) => [a.key, a.value.stringValue]))
  expect(rootAttributes["langfuse.observation.metadata.replayOfTraceId"]).toBe(telemetryTraceId("previous-server-id"))
  expect(rootAttributes["langfuse.observation.metadata.replayOfSpanId"]).toBe(telemetryBoundaryId("previous-server-id", "turn"))
  expect(spans.some((s: any) => s.name === "medusa.dispatch")).toBe(false)
  expect(JSON.stringify(bodies)).not.toContain("previous-server-id")
})

it("derives replay reference metadata only from the first trusted link, never caller attributes", async () => {
  const bodies: any[] = []
  const observer = new MetadataObserver({ url: "http://127.0.0.1:13090", publicKey: "p", secretKey: "s" }, async (_url, options) => {
    bodies.push(JSON.parse(String(options?.body)))
    return new Response("{}", { status: 200 })
  })
  observer.start("unlinked").finish({ replayOfTraceId: "a".repeat(32), replayOfSpanId: "b".repeat(16) })
  const replay = observer.start("linked")
  replay.link("first-trusted-server-id")
  replay.link("ignored-server-id")
  replay.finish({ replayOfTraceId: "a".repeat(32), replayOfSpanId: "b".repeat(16) })
  replay.link("after-finish-id")
  await observer.drain()
  const roots = bodies.map((b) => b.resourceSpans[0].scopeSpans[0].spans[0])
  const references = (root: any) => Object.fromEntries(root.attributes.filter((a: any) => a.key.includes("replayOf")).map((a: any) => [a.key, a.value.stringValue]))
  expect(references(roots[0])).toEqual({})
  expect(references(roots[1])).toEqual({
    "langfuse.observation.metadata.replayOfTraceId": telemetryTraceId("first-trusted-server-id"),
    "langfuse.observation.metadata.replayOfSpanId": telemetryBoundaryId("first-trusted-server-id", "turn"),
  })
  for (const raw of ["first-trusted-server-id", "ignored-server-id", "after-finish-id", "a".repeat(32), "b".repeat(16)]) {
    expect(JSON.stringify(bodies)).not.toContain(raw)
  }
})
