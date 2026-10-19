import fs from "node:fs"
import path from "node:path"
import { runScenario, runEvaluation } from "../evaluation-runner"
import policies from "../fixtures/policies.json"
import { EvalCaseSchema } from "../evaluation"
import { context, jsonResponse, route, toolResponse, searchCall, quoteCall, answer, advice } from "./agent-test-utils"

const firstCase = () => EvalCaseSchema.parse(JSON.parse(fs.readFileSync(
  path.resolve(process.cwd(), "../../ai-evals/cases/dev.jsonl"), "utf8"
).split("\n")[0]))

describe("dev runner selects the same B0/B1/B2 application paths", () => {
  it("executes B1 with real fixture evidence and the shared four-attempt ceiling", async () => {
    const provider = context([jsonResponse(route), toolResponse([searchCall]), toolResponse([quoteCall]), jsonResponse(advice)]).provider
    const record = await runScenario(firstCase(), () => provider, "B1")
    expect(record.hardConstraintsPassed).toBe(true)
    expect(record.configurationId).toBe("B1")
    expect(record.turns[0].usage).toMatchObject({ modelCalls: 4, toolCalls: 2 })
    expect(record.turns[0].evidence).toMatchObject({ quotes: [expect.objectContaining({ amount: "29.99" })] })
  })

  it("executes B2 without the Advisor call, under the same ceiling, counting failures in the denominator", async () => {
    const provider = context([jsonResponse(route), toolResponse([searchCall]), toolResponse([quoteCall])]).provider
    const record = await runScenario(firstCase(), () => provider, "B2")
    expect(record.hardConstraintsPassed).toBe(true)
    expect(record.configurationId).toBe("B2")
    expect(record.turns[0].usage).toMatchObject({ modelCalls: 3, toolCalls: 2 })
    expect(record.turns[0].trace).toEqual(expect.arrayContaining([
      expect.objectContaining({ stage: "validation", status: "ok", configurationId: "B2", adviceStatus: "selected" }),
    ]))
    expect(JSON.stringify(record.turns[0].trace)).not.toContain('"agent":"advisor"')
    const failed = await runScenario(firstCase(), () => context([]).provider, "B2")
    expect(failed.hardConstraintsPassed).toBe(false)
    expect(failed.turns[0].errorCode).toBe("invalid_response")
  })

  it("keeps B0 default and counts model failures in the denominator", async () => {
    const provider = context([toolResponse([searchCall]), toolResponse([quoteCall]), jsonResponse(answer)]).provider
    const record = await runScenario(firstCase(), () => provider)
    expect(record.configurationId).toBe("B0")
    expect(record.hardConstraintsPassed).toBe(true)
    expect(record.turns[0].trace).toEqual(expect.arrayContaining([
      expect.objectContaining({ stage: "model", configurationId: "B0", promptVersion: "b0-v2" }),
    ]))
    const failed = await runScenario(firstCase(), () => context([]).provider, "B1")
    expect(failed.hardConstraintsPassed).toBe(false)
    expect(failed.attemptedTurns).toBe(1)
    expect(failed.turns[0].errorCode).toBe("invalid_response")
  })

  it.each([["--configuration", "B3"], ["--configuration"], ["--held-out"],
    ["--offline-smoke", "--validate"]])("rejects invalid/held-out CLI arguments %j", async (...args) => {
    await expect(runEvaluation(args)).rejects.toMatchObject({ code: "configuration" })
  })

  it.each(["B0", "B1", "B2"] as const)("uses the same policy retrieval for %s", async (configurationId) => {
    const item = EvalCaseSchema.parse(JSON.parse(fs.readFileSync(
      path.resolve(process.cwd(), "../../ai-evals/cases/dev.jsonl"), "utf8"
    ).split("\n")[4]))
    const citation = { passageId: "fixture-policy-return", sourceId: "fixture-policy", version: "p01-policies-v1" }
    const responses = [toolResponse([{ id: "policy_1", name: "knowledge_retrieve", arguments: { query: "đổi trả", limit: 3 } }]),
      jsonResponse({ reply: "Theo chính sách demo đổi trả trong14 ngày, chưa sử dụng và còn nhãn.", productIds: [], citations: [citation] })]
    if (configurationId !== "B0") {
      responses[1] = jsonResponse({ version: "support-evidence-v1", status: "supported", claims: [{ text: policies.passages[0].text, citation }] })
      responses.unshift(jsonResponse({ ...route, branch: "policy", conditionsUpdate: {}, policyQuery: "đổi trả" }))
    }
    const record = await runScenario(item, () => context(responses).provider, configurationId)
    expect(record.hardConstraintsPassed).toBe(true)
    expect(record.turns[0].evidence).toMatchObject({ passages: expect.arrayContaining([expect.objectContaining(citation)]) })
    expect(record.turns[0].usage).toMatchObject({ modelCalls: configurationId === "B0" ? 2 : 3, toolCalls: 1 })
  })
})
