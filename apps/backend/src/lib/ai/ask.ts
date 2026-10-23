import { FixtureCatalog } from "./adapters/fixture-catalog"
import { FixtureCommerce } from "./adapters/fixture-commerce"
import { FixtureKnowledge } from "./adapters/fixture-knowledge"
import { runBaseline } from "./baseline"
import { Budget } from "./budget"
import type { AiProvider, CatalogProvider, ChatResult, CommerceProvider, ConversationState, KnowledgeProvider, SalesContext } from "./contracts"
import { AiError } from "./errors"
import { runMultiAgent } from "./orchestrator"
import { runMultiAgentNoAdvisor } from "./orchestrator-b2"
import { Telemetry } from "./telemetry"

export type AskConfiguration = "B0" | "B1" | "B2"
const EXECUTORS = { B0: runBaseline, B1: runMultiAgent, B2: runMultiAgentNoAdvisor } as const
export const DEMO_SALES: SalesContext = { regionId: "fixture-region", salesChannelId: "fixture-channel", currency: "USD" }

/**
 * One conversational turn for demos, over the 24-product demo fixture unless other adapters (and their sales context) are
 * given, such as the real catalog in Medusa. The caller owns the provider (and its call cap).
 */
export async function askTurn(input: {
  message: string; configurationId: AskConfiguration; provider: AiProvider; state: ConversationState; turn: number
  adapters?: { catalog: CatalogProvider; commerce: CommerceProvider; knowledge: KnowledgeProvider; sales: SalesContext }
}): Promise<{ ok: true; result: ChatResult; modelCalls: number } | { ok: false; errorCode: string; trace: Telemetry["events"] }> {
  const catalog = input.adapters?.catalog ?? new FixtureCatalog(), commerce = input.adapters?.commerce ?? new FixtureCommerce()
  const knowledge = input.adapters?.knowledge ?? new FixtureKnowledge()
  const budget = new Budget()
  const telemetry = new Telemetry()
  try {
    const result = await EXECUTORS[input.configurationId](input.message, {
      traceId: `ask-turn-${input.turn}`, configurationId: input.configurationId, state: input.state, sales: input.adapters?.sales ?? DEMO_SALES,
      provider: input.provider, budget, telemetry, catalog, commerce, knowledge,
    })
    return { ok: true, result, modelCalls: budget.summary().modelCalls }
  } catch (error) {
    return { ok: false, errorCode: error instanceof AiError ? error.code : "invalid_output", trace: telemetry.events }
  }
}
