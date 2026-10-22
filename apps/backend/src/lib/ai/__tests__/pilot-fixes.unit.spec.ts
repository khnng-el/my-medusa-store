import { parseAgentJson } from "../agent-model"
import { runBaseline } from "../baseline"
import { catalogDefinitions } from "../tools/catalog"
import { COORDINATOR_PROMPT, COORDINATOR_PROMPT_VERSION } from "../prompts/coordinator"
import { PRODUCT_PROMPT, PRODUCT_PROMPT_VERSION } from "../prompts/product"
import { BASELINE_PROMPT, BASELINE_PROMPT_VERSION } from "../prompts/baseline"
import { Telemetry } from "../telemetry"
import { context, jsonResponse, searchCall, quoteCall, toolResponse } from "./agent-test-utils"

describe("JSON replies wrapped in a single code fence are accepted, nothing looser", () => {
  it("unwraps one ``` or ```json fence around a JSON object", () => {
    expect(parseAgentJson("```json\n{\"a\":1}\n```")).toEqual({ a: 1 })
    expect(parseAgentJson("```\n{\"a\":1}\n```")).toEqual({ a: 1 })
    expect(parseAgentJson("  ```json\n{\"a\":1}\n```  \n")).toEqual({ a: 1 })
    expect(parseAgentJson("{\"a\":1}")).toEqual({ a: 1 })
  })

  it("still rejects prose around JSON, several fences, unclosed fences and hostile keys", () => {
    for (const bad of ["Đây là kết quả:\n{\"a\":1}", "```json\n{\"a\":1}\n``` thêm lời", "```json\n{\"a\":1}", "{\"a\":1}\n```",
      "```json\n```json\n{\"a\":1}\n```\n```", "```json\n{\"__proto__\":{\"x\":1}}\n```", "```js\n{\"a\":1}\n```", "", null]) {
      expect(() => parseAgentJson(bad)).toThrow("invalid_output")
    }
  })

  it("lets the B0 baseline accept a fenced final answer while still validating its content", async () => {
    const reply = { reply: "Dữ liệu demo: áo thun trắng, 29.99 USD cho 1 chiếc.", productIds: ["fixture-product-001"], citations: [] }
    const fenced = { ...jsonResponse({}), content: `\`\`\`json\n${JSON.stringify(reply)}\n\`\`\`` }
    const ctx = context([toolResponse([searchCall]), toolResponse([quoteCall]), fenced])
    ctx.configurationId = "B0"
    const result = await runBaseline("Tìm áo thun trắng dưới 30 USD", ctx)
    expect(result.productIds).toEqual(["fixture-product-001"])
    const invented = { ...jsonResponse({}), content: `\`\`\`json\n${JSON.stringify({ ...reply, productIds: ["invented"] })}\n\`\`\`` }
    const other = context([toolResponse([searchCall]), toolResponse([quoteCall]), invented])
    other.configurationId = "B0"
    await expect(runBaseline("Tìm áo thun trắng dưới 30 USD", other)).rejects.toMatchObject({ code: "invalid_output" })
  })
})

describe("catalog vocabulary guidance and prompt versions (PL12 dev iteration 1)", () => {
  it("bumps the prompt versions that changed and keeps telemetry able to record them", () => {
    expect([COORDINATOR_PROMPT_VERSION, PRODUCT_PROMPT_VERSION, BASELINE_PROMPT_VERSION]).toEqual(["coordinator-v4", "product-v3", "b0-v3"])
    const telemetry = new Telemetry()
    for (const promptVersion of [COORDINATOR_PROMPT_VERSION, PRODUCT_PROMPT_VERSION, BASELINE_PROMPT_VERSION]) {
      expect(() => telemetry.record({ stage: "model", status: "ok", durationMs: 1, promptVersion })).not.toThrow()
    }
  })

  it("tells every configuration, through the shared tool description, which attribute keys and values the catalog has", () => {
    const description = catalogDefinitions.find((tool) => tool.name === "catalog_search")!.description
    for (const needle of ["category", "color", "material", "size", "tiếng Việt", "không dịch", "mọi term"]) {
      expect(description).toContain(needle)
    }
  })

  it("gives the Coordinator and B0 the same extraction rules and tells Product that arguments are server-filled", () => {
    for (const prompt of [COORDINATOR_PROMPT, BASELINE_PROMPT]) {
      expect(prompt).toContain("không dịch")
      expect(prompt).toMatch(/color.*size.*material.*category|category.*color.*material.*size/s)
      expect(prompt).toContain("xanh")
    }
    expect(PRODUCT_PROMPT).toContain("server")
    expect(PRODUCT_PROMPT).not.toContain("arguments phải đúng trustedQuery")
    expect(PRODUCT_PROMPT).not.toContain('trả JSON {"done":true}')
  })
})
