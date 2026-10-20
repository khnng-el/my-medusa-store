import fs from "node:fs"
import path from "node:path"
import { RecordingProvider } from "../evaluation-diagnostics"
import { summarizePilot } from "../evaluation-pilot"
import { runScenario } from "../evaluation-runner"
import { EvalCaseSchema } from "../evaluation"
import { AiError } from "../errors"
import { COORDINATOR_PROMPT } from "../prompts/coordinator"
import type { ModelRequest, ModelResponse } from "../contracts"
import { context, jsonResponse, route, toolResponse, searchCall, quoteCall, answer } from "./agent-test-utils"

const request = (over: Partial<ModelRequest> = {}): ModelRequest => ({
  messages: [{ role: "system", content: "S".repeat(500) + " very long private system prompt" },
    { role: "user", content: "U".repeat(1000) }],
  tools: [{ name: "catalog_search", description: "Search the catalog with a very long description", parameters: { type: "object" } }], ...over,
})
const response = (over: Partial<ModelResponse> = {}): ModelResponse => ({ model: "m", content: "C".repeat(1500), toolCalls: [],
  finishReason: "stop", usage: { inputTokens: 1, outputTokens: 2 }, ...over })
const signal = () => new AbortController().signal

describe("RecordingProvider keeps bounded, sanitized model exchanges", () => {
  it("records the head of the system prompt, tool names, truncated last input and truncated output, and passes the response through unchanged", async () => {
    const inner = { complete: async () => response({ finishReason: "tool_calls", content: "x".repeat(2000),
      toolCalls: [{ id: "c1", name: "catalog_search", arguments: { terms: ["t".repeat(900)] } }] }) }
    const recorder = new RecordingProvider(inner)
    const out = await recorder.complete(request(), signal())
    expect(out.toolCalls[0].id).toBe("c1")
    const [entry] = recorder.exchanges()
    expect(entry.systemHead.length).toBeLessThanOrEqual(60)
    expect(entry.tools).toEqual(["catalog_search"])
    expect(entry.lastRole).toBe("user")
    expect(entry.last.length).toBeLessThanOrEqual(700)
    expect(entry.outcome).toMatchObject({ finishReason: "tool_calls" })
    const outcome = entry.outcome as { content: string; toolCalls: Array<{ name: string; arguments: string }> }
    expect(outcome.content.length).toBeLessThanOrEqual(900)
    expect(outcome.toolCalls[0].name).toBe("catalog_search")
    expect(outcome.toolCalls[0].arguments.length).toBeLessThanOrEqual(400)
    expect(JSON.stringify(entry)).not.toContain("very long private system prompt")
    expect(JSON.stringify(entry)).not.toContain("very long description")
  })

  it("records a safe error code and rethrows the same error", async () => {
    const recorder = new RecordingProvider({ complete: async () => { throw new AiError("rate_limit") } })
    await expect(recorder.complete(request(), signal())).rejects.toThrow("rate_limit")
    expect(recorder.exchanges()[0].outcome).toEqual({ error: "rate_limit" })
    const generic = new RecordingProvider({ complete: async () => { throw new Error("socket secret-key-123") } })
    await expect(generic.complete(request(), signal())).rejects.toThrow()
    expect(JSON.stringify(generic.exchanges())).not.toContain("secret-key-123")
    expect(generic.exchanges()[0].outcome).toEqual({ error: "network" })
  })

  it("keeps only the most recent eight exchanges", async () => {
    const recorder = new RecordingProvider({ complete: async () => response({ content: "ok" }) })
    for (let i = 0; i < 11; i++) { await recorder.complete(request({ messages: [{ role: "user", content: `m${i}` }] }), signal()) }
    expect(recorder.exchanges()).toHaveLength(8)
    expect(recorder.exchanges()[0].last).toBe("m3")
  })
})

describe("runScenario attaches diagnostics only to turns that did not pass", () => {
  const firstCase = () => EvalCaseSchema.parse(JSON.parse(fs.readFileSync(
    path.resolve(process.cwd(), "../../ai-evals/cases/dev.jsonl"), "utf8").split("\n")[0]))

  it("adds the recorded exchanges to an errored turn", async () => {
    const failing = context([jsonResponse(route), toolResponse([searchCall]), jsonResponse({ done: true })]).provider
    const record = await runScenario(firstCase(), () => failing, "B1")
    const turn = record.turns[0] as { errorCode: string | null; diagnostics?: Array<{ outcome: unknown }> }
    expect(turn.errorCode).not.toBeNull()
    expect(turn.diagnostics!.length).toBeGreaterThan(0)
    const stored = JSON.stringify(turn.diagnostics)
    expect(COORDINATOR_PROMPT.length).toBeGreaterThan(140)
    expect(stored).not.toContain(COORDINATOR_PROMPT.slice(80, 140))
    expect((turn.diagnostics as unknown as Array<{ systemHead: string }>).every((e) => e.systemHead.length <= 60)).toBe(true)
  })

  it("adds them to a turn that ran but failed a hard constraint", async () => {
    const wrong = context([toolResponse([searchCall]), toolResponse([quoteCall]), jsonResponse({ reply: "Không có sản phẩm.", productIds: [], citations: [] })]).provider
    const record = await runScenario(firstCase(), () => wrong, "B0")
    const turn = record.turns[0] as { errorCode: string | null; hardConstraints: { passed: boolean }; diagnostics?: unknown[] }
    expect(turn.errorCode).toBeNull()
    expect(turn.hardConstraints.passed).toBe(false)
    expect(turn.diagnostics!.length).toBe(3)
  })

  it("does not add diagnostics to a passing turn", async () => {
    const good = context([toolResponse([searchCall]), toolResponse([quoteCall]), jsonResponse(answer)]).provider
    const record = await runScenario(firstCase(), () => good, "B0")
    const turn = record.turns[0] as { hardConstraints: { passed: boolean }; diagnostics?: unknown }
    expect(turn.hardConstraints.passed).toBe(true)
    expect(turn.diagnostics).toBeUndefined()
  })
})

describe("summarizePilot aggregates repeated runs per configuration", () => {
  const rec = (caseId: string, pass: boolean, code: string | null = null, calls = 3) => ({
    caseId, family: `fam-${caseId}`, hardConstraintsPassed: pass,
    turns: [{ errorCode: code, usage: { modelCalls: calls }, hardConstraints: code ? null : { passed: pass } }],
  })
  const run = (runId: string, configurationId: "B0" | "B1" | "B2", records: ReturnType<typeof rec>[]) => ({ runId, configurationId, records })

  it("reports pass rates, call counts and the cases whose outcome flips between runs", () => {
    const summary = summarizePilot([
      run("r1", "B1", [rec("a", true), rec("b", false, "invalid_output", 2), rec("c", false)]),
      run("r2", "B1", [rec("a", true), rec("b", true), rec("c", false)]),
    ])
    const b1 = summary.configurations.B1!
    expect(b1.runs).toBe(2)
    expect(b1.perRun).toEqual([{ runId: "r1", cases: 3, pass: 1, error: 1, modelCalls: 8 }, { runId: "r2", cases: 3, pass: 2, error: 0, modelCalls: 9 }])
    expect(b1.meanPassRate).toBeCloseTo(0.5, 5)
    expect(b1.minPassRate).toBeCloseTo(1 / 3, 5)
    expect(b1.maxPassRate).toBeCloseTo(2 / 3, 5)
    expect(b1.unstableCases).toEqual(["b"])
    expect(b1.outcomes.b).toEqual(["error:invalid_output", "pass"])
    expect(b1.outcomes.c).toEqual(["fail", "fail"])
    expect(b1.instabilityMeasured).toBe(true)
  })

  it("says instability cannot be judged from a single run and handles several configurations", () => {
    const summary = summarizePilot([run("x", "B0", [rec("a", true)]), run("y", "B2", [rec("a", false)])])
    expect(summary.configurations.B0!.instabilityMeasured).toBe(false)
    expect(summary.configurations.B0!.unstableCases).toEqual([])
    expect(summary.configurations.B2!.meanPassRate).toBe(0)
    expect(summary.configurations.B1).toBeUndefined()
  })

  it("refuses to treat runs of different prompt versions as repeats of one configuration", () => {
    const a = { ...run("r1", "B1", [rec("a", true)]), promptHash: "h1" }
    const b = { ...run("r2", "B1", [rec("a", false)]), promptHash: "h2" }
    expect(() => summarizePilot([a, b])).toThrow("mixed_prompt_versions")
    expect(summarizePilot([a, { ...b, promptHash: "h1" }]).configurations.B1!.runs).toBe(2)
  })

  it("refuses runs that disagree about the case set within a configuration", () => {
    expect(() => summarizePilot([run("r1", "B0", [rec("a", true)]), run("r2", "B0", [rec("b", true)])])).toThrow("case_set_mismatch")
  })
})
