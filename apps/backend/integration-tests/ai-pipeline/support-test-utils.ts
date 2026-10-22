import { Budget } from "../../src/lib/ai/budget"
import { Telemetry } from "../../src/lib/ai/telemetry"
import { FixtureCatalog } from "../../src/lib/ai/adapters/fixture-catalog"
import { FixtureCommerce } from "../../src/lib/ai/adapters/fixture-commerce"
import { FixtureKnowledge } from "../../src/lib/ai/adapters/fixture-knowledge"
import { AiError } from "../../src/lib/ai/errors"
import type { AiProvider, ModelResponse, PolicyPassage, RunContext } from "../../src/lib/ai/contracts"

export const json = (value: unknown): ModelResponse => ({ model: "scripted-offline", content: JSON.stringify(value),
  toolCalls: [], finishReason: "stop", usage: { inputTokens: null, outputTokens: null } })
export const tools = (toolCalls: ModelResponse["toolCalls"]): ModelResponse => ({ ...json(null), content: null, toolCalls, finishReason: "tool_calls" })
export const cite = (passage: PolicyPassage) => ({ passageId: passage.passageId, sourceId: passage.sourceId, version: passage.version })
export const grounded = (passages: PolicyPassage[], status = "supported") => ({ version: "support-evidence-v1", status,
  claims: passages.map((passage) => ({ text: passage.text, citation: cite(passage) })) })
export function sequence(responses: ModelResponse[]): AiProvider {
  return { complete: async () => {
    const response = responses.shift()
    if (!response) { throw new AiError("invalid_response") }
    return response
  } }
}
export function policyScript(query: string, choose: (passages: PolicyPassage[]) => unknown = (passages) => grounded(passages)) {
  let step = 0
  return { complete: async (request: any): Promise<ModelResponse> => {
    if (step++ === 0) { return tools([{ id: "support_retrieve", name: "knowledge_retrieve", arguments: { query, limit: 3 } }]) }
    const passages = JSON.parse(request.messages.at(-1).content) as PolicyPassage[]
    return json(choose(passages))
  } }
}
export function supportContext(channel: string, provider: AiProvider): RunContext {
  return { traceId: "support-acceptance", configurationId: "B1", state: { conditions: null, history: [] },
    sales: { regionId: "fixture-region", salesChannelId: channel, currency: "USD" }, provider,
    catalog: new FixtureCatalog(), commerce: new FixtureCommerce(), knowledge: new FixtureKnowledge(),
    budget: new Budget(), telemetry: new Telemetry() }
}
