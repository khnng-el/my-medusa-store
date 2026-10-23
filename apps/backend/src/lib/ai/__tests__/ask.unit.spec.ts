import { askTurn } from "../ask"
import { AiError } from "../errors"
import { jsonResponse, route } from "./agent-test-utils"
import type { AiProvider, ModelResponse } from "../contracts"

const scripted = (responses: ModelResponse[]): AiProvider => ({ complete: async () => {
  const next = responses.shift()
  if (!next) { throw new AiError("invalid_response") }
  return next
} })
const state = { conditions: null, history: [] }

describe("askTurn answers one demo turn with the provider it is given", () => {
  it("returns the reply and the next state for a clarify turn", async () => {
    const plan = { ...route, branch: "clarify", conditionsUpdate: {}, clarification: "Bạn cần tìm gì?" }
    const outcome = await askTurn({ message: "Xin chào", configurationId: "B1", provider: scripted([jsonResponse(plan)]), state, turn: 1 })
    expect(outcome.ok).toBe(true)
    if (outcome.ok) {
      expect(outcome.result.reply).toContain("Bạn cần tìm gì?")
      expect(outcome.modelCalls).toBe(1)
      expect(outcome.result.nextState.history.length).toBeGreaterThan(0)
    }
  })

  it("reports a safe error code instead of throwing when the provider fails", async () => {
    const outcome = await askTurn({ message: "Xin chào", configurationId: "B2", provider: scripted([]), state, turn: 1 })
    expect(outcome).toEqual({ ok: false, errorCode: expect.any(String), trace: expect.any(Array) })
  })
})
