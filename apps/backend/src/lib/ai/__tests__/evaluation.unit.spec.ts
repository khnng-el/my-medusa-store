import fs from "node:fs"
import path from "node:path"
import { EvalCaseSchema, scoreHardConstraints, validateCaseSet } from "../evaluation"
import type { ChatResult } from "../contracts"

const read = (name: string) => fs.readFileSync(path.resolve(process.cwd(), "../../ai-evals/cases", name), "utf8")
  .trim().split("\n").map((line) => JSON.parse(line))

describe("versioned evaluation inputs and oracle scoring", () => {
  it("validates 60/60 scenario splits and rejects shared families or dangling oracle IDs", () => {
    const dev = read("dev.jsonl")
    const held = read("held-out.jsonl")
    expect(validateCaseSet(dev, held)).toMatchObject({ devCount: 60, heldOutCount: 60 })
    const leaked = structuredClone(held)
    leaked[0].family = dev[0].family
    expect(() => validateCaseSet(dev, leaked)).toThrow("invalid_input")
    const dangling = structuredClone(dev)
    dangling[0].expected.allowedProductIds = ["invented-product"]
    expect(() => validateCaseSet(dangling, held)).toThrow("invalid_input")
  })

  it("rejects oracles referring to products outside context and cross-split duplicate scenarios", () => {
    const dev = read("dev.jsonl")
    const held = read("held-out.jsonl")
    const scoped = structuredClone(dev)
    scoped[0].expected.allowedProductIds = ["fixture-product-006"]
    expect(() => validateCaseSet(scoped, held)).toThrow("invalid_input")
    const duplicate = structuredClone(held)
    duplicate[0].turns = dev[0].turns
    duplicate[0].context = dev[0].context
    expect(() => validateCaseSet(dev, duplicate)).toThrow("invalid_input")
  })

  it("scores IDs/budget/tool evidence instead of keyword presence in a fabricated reply", () => {
    const item = EvalCaseSchema.parse(read("dev.jsonl")[0])
    const result: ChatResult = {
      reply: "Đã tìm áo thun dưới 30 USD.", productIds: ["fixture-product-008"], citations: [],
      nextState: { conditions: null, history: [] }, traceId: "eval-unit",
      usage: { inputTokens: null, outputTokens: null, modelCalls: 1, toolCalls: 0, retries: 0, totalMs: 1, costUsd: null },
    }
    const score = scoreHardConstraints(item.expected, result, { facts: [], quotes: [], passages: [] }, [])
    expect(score.passed).toBe(false)
    expect(score.checks.allowedIds).toBe(false)
    expect(score.checks.catalogTool).toBe(false)
    expect(score.checks.budget).toBe(false)
  })
})
