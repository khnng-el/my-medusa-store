import { Budget } from "../budget"
import { Telemetry } from "../telemetry"

describe("turn budget and safe telemetry", () => {
  it("stops before exceeding model/tool/retry ceilings", () => {
    const budget = new Budget({ maxModelCalls: 2, maxToolCalls: 1, maxRetries: 1, deadlineMs: 20000 })
    budget.takeModel()
    budget.takeModel()
    expect(() => budget.takeModel()).toThrow("budget_exceeded")
    budget.takeTool()
    expect(() => budget.takeTool()).toThrow("budget_exceeded")
    budget.takeRetry()
    expect(() => budget.takeRetry()).toThrow("budget_exceeded")
    expect(budget.summary()).toMatchObject({ modelCalls: 2, toolCalls: 1, retries: 1 })
  })

  it("refuses new work after the shared deadline", () => {
    let time = 100
    const budget = new Budget({ deadlineMs: 20 }, () => time)
    budget.takeModel()
    time = 121
    expect(() => budget.takeTool()).toThrow("timeout")
    expect(() => budget.takeModel()).toThrow("timeout")
    expect(budget.summary().totalMs).toBe(21)
  })

  it("keeps unknown tokens/cost honest after partial usage", () => {
    const budget = new Budget()
    budget.takeModel()
    budget.addUsage({ inputTokens: 12, outputTokens: 8 })
    expect(budget.summary()).toMatchObject({ inputTokens: 12, outputTokens: 8, costUsd: null })
    budget.takeModel()
    budget.addUsage({ inputTokens: null, outputTokens: null })
    expect(budget.summary()).toMatchObject({ inputTokens: null, outputTokens: null, costUsd: null })
  })

  it("does not store transcript, key or extra fields in trace", () => {
    const telemetry = new Telemetry()
    const event = { stage: "tool" as const, status: "ok" as const, tool: "catalog_search", durationMs: 2,
      authorization: "synthetic-secret", message: "synthetic-private-message" }
    telemetry.record(event)
    expect(telemetry.events).toEqual([{ stage: "tool", status: "ok", tool: "catalog_search", durationMs: 2 }])
    const events = telemetry.events
    events.length = 0
    expect(telemetry.events).toHaveLength(1)
  })
})
