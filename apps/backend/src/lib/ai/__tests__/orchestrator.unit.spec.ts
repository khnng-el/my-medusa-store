import { runMultiAgent } from "../orchestrator"
import { Budget } from "../budget"
import { AiError } from "../errors"
import { Telemetry } from "../telemetry"
import policies from "../fixtures/policies.json"
import { context, jsonResponse, route, query, toolResponse, searchCall, quoteCall, advice } from "./agent-test-utils"

const success = () => [jsonResponse(route), toolResponse([searchCall]), toolResponse([quoteCall]), jsonResponse(advice)]

describe("B1 bounded orchestration", () => {
  it("records correlated versioned handoffs with one routing authority", async () => {
    const ctx = context(success())
    await runMultiAgent("Tìm áo trắng", ctx)
    expect(ctx.telemetry.events.filter((event) => event.stage === "routing")).toHaveLength(1)
    const handoffs = ctx.telemetry.events.filter((event) => event.stage === "handoff")
    expect(handoffs).toEqual([
      expect.objectContaining({ agent: "product", sender: "coordinator", handoffVersion: "ai-handoff-v1",
        semanticVersion: "commerce-semantics-v2", handoffStatus: "ok", traceId: ctx.traceId,
        taskId: expect.any(String), factCount: 0, quoteCount: 0, passageCount: 0 }),
      expect.objectContaining({ agent: "advisor", sender: "product", handoffVersion: "ai-handoff-v1",
        semanticVersion: "commerce-semantics-v2", handoffStatus: "ok", traceId: ctx.traceId,
        taskId: expect.any(String), factCount: 1, quoteCount: 1, passageCount: 0 }),
    ])
    expect(new Set(handoffs.map((event) => event.taskId)).size).toBe(2)
    expect(handoffs[0].parentTaskId).toBeNull()
    expect(handoffs[1].parentTaskId).toBe(handoffs[0].taskId)
  })

  it("rejects conflicting versions from the same policy source before Advisor", async () => {
    const responses = success()
    responses[0] = jsonResponse({ ...route, branch: "combined", policyQuery: "đổi trả" })
    responses[3] = jsonResponse(advice)
    const ctx = context(responses)
    ctx.knowledge.retrieve = async () => [policies.passages[0], { ...policies.passages[1], version: "foreign-version" }]
    await expect(runMultiAgent("Tìm áo và đổi trả", ctx)).rejects.toMatchObject({ code: "invalid_output" })
    expect(ctx.budget.summary().modelCalls).toBe(3)
  })

  it("rejects ambiguous variant ownership before Advisor sees evidence", async () => {
    const ctx = context(success())
    const search = ctx.catalog.search.bind(ctx.catalog)
    ctx.catalog.search = async (input, sales) => {
      const facts = await search(input, sales)
      return [...facts, { ...facts[0], productId: "foreign_product" }]
    }
    await expect(runMultiAgent("Tìm áo trắng", ctx)).rejects.toMatchObject({ code: "invalid_output" })
    expect(ctx.budget.summary().modelCalls).toBe(3)
    expect(ctx.telemetry.events.some((event) => event.stage === "model" && event.agent === "advisor")).toBe(false)
  })

  it("traces a sanitized branch error without forwarding private adapter details", async () => {
    const ctx = context(success())
    ctx.catalog.search = async () => { throw new Error("private-upstream-payload") }
    await expect(runMultiAgent("Tìm áo", ctx)).rejects.toMatchObject({ code: "invalid_output" })
    const handoffs = ctx.telemetry.events.filter((event) => event.stage === "handoff")
    expect(handoffs.at(-1)).toMatchObject({ sender: "product", agent: "advisor", status: "error",
      handoffStatus: "error", code: "invalid_output", factCount: 0, quoteCount: 0,
      parentTaskId: handoffs[0].taskId })
    expect(JSON.stringify(ctx.telemetry.events)).not.toContain("private-upstream-payload")
    expect(ctx.budget.summary().modelCalls).toBe(2)
  })

  it("routes, retrieves and advises with four model calls and two real tools", async () => {
    const ctx = context(success())
    const result = await runMultiAgent("Áo thun trắng dưới 30 USD", ctx)
    expect(result.productIds).toEqual(["fixture-product-001"])
    expect(result.nextState.conditions).toEqual(query)
    expect(result.nextState.history.map((turn) => turn.role)).toEqual(["user", "assistant"])
    expect(result.usage).toMatchObject({ modelCalls: 4, toolCalls: 2, retries: 0, costUsd: null, inputTokens: null })
    expect(ctx.telemetry.events.filter((event) => event.stage === "model").map((event) => event.agent))
      .toEqual(["coordinator", "product", "product", "advisor"])
    expect(ctx.telemetry.events.every((event) => event.configurationId === "B1")).toBe(true)
    expect(ctx.telemetry.events.filter((event) => event.stage === "model").map((event) => event.promptVersion))
      .toEqual(["coordinator-v4", "product-v3", "product-v3", "advisor-v4"])
  })

  it("completes clarify without commerce or policy tools", async () => {
    const plan = { ...route, branch: "clarify", conditionsUpdate: {}, clarification: "Bạn cần tìm gì?" }
    const ctx = context([jsonResponse(plan)])
    const result = await runMultiAgent("Xin chào hoặc hỏi đổi trả", ctx)
    expect(result.productIds).toEqual([])
    expect(result.citations).toEqual([])
    expect(result.usage).toMatchObject({ modelCalls: 1, toolCalls: 0 })
  })

  it("grounds combined products and policy without exceeding four model calls", async () => {
    const responses = success()
    responses[0] = jsonResponse({ ...route, branch: "combined", policyQuery: "đổi trả" })
    const citation = { passageId: "fixture-policy-return", sourceId: "fixture-policy", version: "p01-policies-v1" }
    responses[3] = jsonResponse({ ...advice, policy: { version: "support-evidence-v1", status: "supported",
      claims: [{ text: policies.passages[0].text, citation }] } })
    const result = await runMultiAgent("Áo trắng và đổi trả", context(responses))
    expect(result.productIds).toEqual(["fixture-product-001"])
    expect(result.citations).toEqual([citation])
    expect(result.usage).toMatchObject({ modelCalls: 4, toolCalls: 3 })
  })

  it("runs Support policy-only decisions and source citation", async () => {
    const citation = { passageId: "fixture-policy-return", sourceId: "fixture-policy", version: "p01-policies-v1" }
    const ctx = context([jsonResponse({ ...route, branch: "policy", conditionsUpdate: {}, policyQuery: "đổi trả" }),
      toolResponse([{ id: "policy_1", name: "knowledge_retrieve", arguments: { query: "đổi trả", limit: 3 } }]),
      jsonResponse({ version: "support-evidence-v1", status: "supported", claims: [{ text: policies.passages[0].text, citation }] })])
    const result = await runMultiAgent("Đổi trả demo thế nào?", ctx)
    expect(result.citations).toEqual([citation])
    expect(result.usage).toMatchObject({ modelCalls: 3, toolCalls: 1 })
    expect(ctx.telemetry.events.filter((event) => event.stage === "model").map((event) => event.agent))
      .toEqual(["coordinator", "support", "support"])
  })

  it("rejects unstructured combined policy text even when passages exist", async () => {
    const responses = success()
    responses[0] = jsonResponse({ ...route, branch: "combined", policyQuery: "đổi trả" })
    responses[3] = jsonResponse({ ...advice, reply: "Đổi trả30ngày" })
    await expect(runMultiAgent("Áo trắng và đổi trả", context(responses))).rejects.toMatchObject({ code: "invalid_output" })
  })

  it("preserves product advice when combined policy retrieval has no source", async () => {
    const responses = success()
    responses[0] = jsonResponse({ ...route, branch: "combined", policyQuery: "giao tàu vũ trụ" })
    responses[3] = jsonResponse(advice)
    const result = await runMultiAgent("Áo trắng và giao tàu vũ trụ", context(responses))
    expect(result.productIds).toEqual(["fixture-product-001"])
    expect(result.citations).toEqual([])
    expect(result.usage).toMatchObject({ modelCalls: 4, toolCalls: 3 })
  })

  it("uses the same state update contract through a latest-color turn", async () => {
    const ctx = context([jsonResponse({ ...route, conditionsUpdate: { attributes: { color: ["đen"] } } }),
      jsonResponse({ done: true }), jsonResponse({ ...advice, status: "no-match", products: [] })])
    ctx.state.conditions = query
    const result = await runMultiAgent("Đổi sang đen", ctx)
    expect(result.nextState.conditions).toMatchObject({ attributes: { color: ["đen"] }, maxBudget: query.maxBudget })
    expect(ctx.state.conditions.attributes.color).toEqual(["trắng"])
  })

  it("retains only twelve turns and leaves trusted state unchanged on failure", async () => {
    const ctx = context(success())
    ctx.state.history = Array.from({ length: 12 }, (_, i) => ({ role: i % 2 ? "assistant" as const : "user" as const,
      content: `Turn ${i}` }))
    const original = structuredClone(ctx.state)
    const result = await runMultiAgent("Áo dưới 30 USD", ctx)
    expect(result.nextState.history).toHaveLength(12)
    expect(result.nextState.history[0].content).toBe("Turn 2")
    expect(ctx.state).toEqual(original)
    const failed = context([...success().slice(0, 3), jsonResponse({ ...advice, products: [{ ...advice.products[0], productId: "forged" }] })])
    await expect(runMultiAgent("Tìm áo", failed)).rejects.toMatchObject({ code: "invalid_output" })
    expect(failed.state).toEqual({ conditions: null, history: [] })
  })

  it("halts when shared budget leaves no attempt for Advisor; does not silently raise ceiling", async () => {
    const ctx = context(success())
    ctx.budget = new Budget({ maxModelCalls: 3 })
    await expect(runMultiAgent("Tìm áo", ctx)).rejects.toMatchObject({ code: "budget_exceeded" })
    expect(ctx.budget.summary()).toMatchObject({ modelCalls: 3, toolCalls: 2 })
  })

  it("counts Coordinator retry in whole-turn attempts and preserves safe failure trace", async () => {
    const ctx = context(success())
    const client = ctx.provider
    let first = true
    ctx.provider = { complete: async (request, signal) => {
      if (first) { first = false; throw new AiError("network") }
      return client.complete(request, signal)
    } }
    await expect(runMultiAgent("Tìm áo", ctx)).rejects.toMatchObject({ code: "budget_exceeded" })
    expect(ctx.budget.summary()).toMatchObject({ modelCalls: 4, retries: 1, toolCalls: 2 })
    expect(ctx.telemetry.events.at(-1)).toMatchObject({ status: "error", code: "budget_exceeded" })
  })

  it("enforces timeout and validates input/config before invoking a model", async () => {
    const ctx = context()
    ctx.provider.complete = () => new Promise(() => {})
    ctx.budget = new Budget({ deadlineMs: 40 })
    await expect(runMultiAgent("Tìm áo", ctx)).rejects.toMatchObject({ code: "timeout" })
    const wrong = context(success())
    wrong.configurationId = "B0"
    await expect(runMultiAgent("Tìm áo", wrong)).rejects.toMatchObject({ code: "configuration" })
    expect(wrong.budget.summary().modelCalls).toBe(0)
    await expect(runMultiAgent("x".repeat(2001), context(success()))).rejects.toMatchObject({ code: "invalid_input" })
  })

  it("keeps raw transcript/keys out of telemetry and rejects untrusted metadata", () => {
    const telemetry = new Telemetry()
    telemetry.record(Object.assign({ stage: "handoff" as const, status: "ok" as const, durationMs: 0,
      agent: "advisor" as const, promptVersion: "advisor-v1", configurationId: "B1" as const },
    { message: "private user", authorization: "secret" }))
    expect(JSON.stringify(telemetry.events)).not.toMatch(/private user|secret|authorization|message/)
    expect(() => telemetry.record({ stage: "model", status: "ok", durationMs: 0, promptVersion: "secret-as-version" }))
      .toThrow("invalid_input")
  })
})
