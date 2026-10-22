import { PassThrough } from "node:stream"
import type { MedusaRequest } from "@medusajs/framework/http"
import { SessionError } from "../../../modules/ai-conversation/contracts"
import { TurnError } from "../execution/contracts"
import { AiError } from "../errors"

const contracts = () => require("../public-turn/contracts")
const admission = () => require("../public-turn/admission")
const reader = () => require("../public-turn/body")
const body = { requestId: "request_one", expectedRevision: 0, message: "  tìm áo  " }

describe("public Python turn boundary", () => {
  it("accepts only three client fields and trims message before replay comparison", () => {
    expect(contracts().PublicTurnBodySchema.parse(body)).toEqual({ ...body, message: "tìm áo" })
    for (const extra of [
      "customerId",
      "allowedSalesChannelIds",
      "sales",
      "capability",
      "history",
      "threadId",
      "runId",
      "quota",
      "fence",
      "contextDigest",
      "nextState",
      "__proto__",
    ]) {
      expect(
        contracts().PublicTurnBodySchema.safeParse(
          JSON.parse(JSON.stringify(body).replace(/}$/, `,"${extra}":"spoof"}`)),
        ).success,
      ).toBe(false)
    }
    for (const patch of [
      { requestId: "" },
      { requestId: "x/y" },
      { expectedRevision: 61 },
      { expectedRevision: -1 },
      { expectedRevision: "0" },
      { message: " " },
      { message: "x".repeat(4001) },
    ]) {
      expect(contracts().PublicTurnBodySchema.safeParse({ ...body, ...patch }).success).toBe(false)
    }
  })
  it.each([
    [new SessionError("SESSION_UNAUTHORIZED"), 401, "SESSION_UNAUTHORIZED", false],
    [new SessionError("SESSION_EXPIRED"), 410, "SESSION_EXPIRED", false],
    [new SessionError("SESSION_REVISION_CONFLICT"), 409, "SESSION_REVISION_CONFLICT", false],
    [new SessionError("SESSION_REQUEST_CONFLICT"), 409, "SESSION_REQUEST_CONFLICT", false],
    [new SessionError("SESSION_LIMIT"), 429, "SESSION_LIMIT", false],
    [new TurnError("TURN_IN_FLIGHT"), 409, "TURN_IN_FLIGHT", true],
    [new TurnError("TURN_QUOTA"), 429, "TURN_QUOTA", false],
    [new TurnError("TURN_TERMINAL"), 409, "TURN_TERMINAL", false],
    [new TurnError("TURN_EXPIRED"), 410, "TURN_EXPIRED", false],
    [new AiError("configuration"), 503, "configuration", true],
    [new AiError("network"), 502, "network", true],
    [new AiError("timeout"), 504, "timeout", true],
    [new AiError("auth"), 401, "auth", false],
    [new AiError("budget_exceeded"), 429, "budget_exceeded", false],
    [{ name: "TurnError", code: "TURN_IN_FLIGHT", message: "private credential" }, 409, "TURN_IN_FLIGHT", true],
    [new Error("private credential and candidate"), 500, "TURN_INTERNAL_ERROR", true],
    [{ code: "SESSION_EXPIRED", message: "spoof" }, 500, "TURN_INTERNAL_ERROR", true],
    [{ code: "arbitrary", status: 200, input: "private" }, 500, "TURN_INTERNAL_ERROR", true],
  ])("maps safe errors without raw details %#", (error, status, code, retryable) => {
    expect(contracts().publicTurnError(error)).toMatchObject({ status, body: { code, retryable } })
    expect(Object.keys(contracts().publicTurnError(error).body).sort()).toEqual(["code", "retryable"])
  })
  it("projects a committed result without internal state, execution receipt or credentials", () => {
    const result = {
      reply: "ok",
      productIds: [],
      citations: [],
      traceId: "trace_one",
      usage: {
        inputTokens: null,
        outputTokens: null,
        modelCalls: 1,
        toolCalls: 0,
        retries: 0,
        totalMs: 1,
        costUsd: null,
      },
      nextState: { conditions: null, history: [] },
      receipt: "private",
      capability: "private",
    }
    expect(contracts().publicTurnResult({ result, revision: 1, replayed: false })).toEqual({
      result: { reply: "ok", productIds: [], citations: [], traceId: "trace_one", usage: result.usage },
      revision: 1,
      replayed: false,
    })
  })
  it("limits a trusted principal and global requests without unbounded key allocation", () => {
    let now = 0
    const limiter = new (admission().TurnAdmission)(() => now)
    for (let i = 0; i < 20; i++) {
      expect(limiter.admit("customer_one")).toBe(true)
    }
    expect(limiter.admit("customer_one")).toBe(false)
    for (let i = 0; i < 100; i++) {
      expect(limiter.admit(`guest_${i}`)).toBe(true)
    }
    expect(limiter.admit("new_principal")).toBe(false)
    now = 60000
    expect(limiter.admit("customer_one")).toBe(true)
    for (let window = 1; window < 30; window++) {
      now = window * 60000
      expect(limiter.admit(`unique_${window}`)).toBe(true)
    }
    expect(limiter.admit("customer_one")).toBe(true)
  })
  it("decodes bounded streamed JSON and rejects malformed UTF-8, media, encoding and oversized bytes", async () => {
    const read = async (bytes: Buffer, headers: Record<string, string> = {}) => {
      const stream = new PassThrough()
      Object.assign(stream, { headers: { "content-type": "application/json", ...headers } })
      const pending = reader().readTurnBody(stream as unknown as MedusaRequest)
      stream.end(bytes)
      return pending
    }
    expect(await read(Buffer.from(JSON.stringify(body)))).toEqual(body)
    for (const bytes of [Buffer.from("{"), Buffer.from([0xff]), Buffer.from("null")]) {
      if (bytes.toString() === "null") {
        expect(await read(bytes)).toBeNull()
      } else {
        await expect(read(bytes)).rejects.toMatchObject({ code: "TURN_INVALID_INPUT" })
      }
    }
    await expect(read(Buffer.alloc(16385, 32))).rejects.toMatchObject({ code: "TURN_BODY_TOO_LARGE" })
    await expect(read(Buffer.from("{}"), { "content-type": "text/plain" })).rejects.toMatchObject({
      code: "TURN_UNSUPPORTED_MEDIA",
    })
    await expect(read(Buffer.from("{}"), { "content-encoding": "gzip" })).rejects.toMatchObject({
      code: "TURN_UNSUPPORTED_MEDIA",
    })
    await expect(read(Buffer.from("{}"), { "content-length": "16385" })).rejects.toMatchObject({
      code: "TURN_BODY_TOO_LARGE",
    })
  })
  it("stops a slow body and frees stream listeners after timeout", async () => {
    jest.useFakeTimers()
    const stream = new PassThrough()
    Object.assign(stream, { headers: { "content-type": "application/json" } })
    try {
      const pending = reader().readTurnBody(stream as unknown as MedusaRequest)
      const check = expect(pending).rejects.toMatchObject({ code: "TURN_BODY_TIMEOUT" })
      await jest.advanceTimersByTimeAsync(5000)
      await check
      expect(stream.listenerCount("data")).toBe(0)
      expect(stream.listenerCount("aborted")).toBe(0)
    } finally {
      jest.useRealTimers()
      stream.end()
    }
  })
})
