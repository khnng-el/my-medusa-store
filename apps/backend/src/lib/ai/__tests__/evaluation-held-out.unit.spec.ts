import fs from "node:fs"
import path from "node:path"
import { assertHeldOutAllowed } from "../evaluation-held-out"

const repo = path.resolve(process.cwd(), "../..")
const read = (rel: string) => fs.readFileSync(path.join(repo, rel), "utf8")
const frozen = () => JSON.parse(read("ai-evals/manifests/protocol/evaluation-protocol-v1.frozen.json"))
const texts = () => ({ devText: read("ai-evals/cases/dev.jsonl"), heldText: read("ai-evals/cases/held-out.jsonl"),
  memoryText: read("ai-evals/cases/memory-dev.jsonl") })
const base = () => ({ protocol: frozen(), texts: texts(), configurationId: "B1" as const, promptVersion: "b1-pl12-v2",
  model: "alitp-intl/deepseek-v4.1-flash", generation: { temperature: 0.2, maxOutputTokens: 1536 },
  ceilings: { modelAttempts: 4, toolCalls: 6, deadlineMs: 20000 }, existingHeldOutRuns: [] as Array<{ configurationId: string }> })

describe("held-out runs are gated by the frozen protocol", () => {
  it("allows exactly the frozen settings", () => {
    expect(assertHeldOutAllowed(base()).status).toBe("frozen")
  })

  it("refuses a draft, a tampered protocol, other settings and a third run per configuration", () => {
    const draft = { ...base(), protocol: { ...frozen(), status: "draft" } }
    expect(() => assertHeldOutAllowed(draft)).toThrow("configuration")
    const tampered = frozen(); tampered.shared.generation.temperature = 0.9
    expect(() => assertHeldOutAllowed({ ...base(), protocol: tampered })).toThrow("configuration")
    expect(() => assertHeldOutAllowed({ ...base(), model: "other/model" })).toThrow("configuration")
    expect(() => assertHeldOutAllowed({ ...base(), promptVersion: "b1-other" })).toThrow("configuration")
    expect(() => assertHeldOutAllowed({ ...base(), generation: { temperature: 0.3, maxOutputTokens: 1536 } })).toThrow("configuration")
    expect(() => assertHeldOutAllowed({ ...base(), ceilings: { modelAttempts: 4, toolCalls: 6, deadlineMs: 30000 } })).toThrow("configuration")
    expect(() => assertHeldOutAllowed({ ...base(), texts: { ...texts(), heldText: texts().heldText + "\n" } })).toThrow("configuration")
    const two = [{ configurationId: "B1" }, { configurationId: "B1" }, { configurationId: "B0" }]
    expect(() => assertHeldOutAllowed({ ...base(), existingHeldOutRuns: two })).toThrow("configuration")
    expect(assertHeldOutAllowed({ ...base(), configurationId: "B2", promptVersion: "b2-pl12-v2", existingHeldOutRuns: two }).status).toBe("frozen")
  })
})
