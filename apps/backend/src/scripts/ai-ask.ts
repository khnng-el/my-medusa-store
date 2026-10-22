import path from "node:path"
import readline from "node:readline"
import { loadEnv } from "@medusajs/framework/utils"
import { askTurn } from "../lib/ai/ask"
import type { AskConfiguration } from "../lib/ai/ask"
import type { ConversationState } from "../lib/ai/contracts"
import { gatewayFromEnv, loadGatewayEnv } from "../lib/ai/gateway-provider"

// Demo: ask the agent about the 24-product demo catalog through the configured gateway. Every model call is counted in
// the persistent ledger and stops at the cap. Usage: ai:ask [--configuration B0|B1|B2] ["one question"]  (no question: interactive)
async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((arg) => arg !== "--")
  let configurationId: AskConfiguration = "B2"
  const rest: string[] = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--configuration") {
      const value = args[++i]
      if (value !== "B0" && value !== "B1" && value !== "B2") { throw new Error("configuration must be B0, B1 or B2") }
      configurationId = value
    } else { rest.push(args[i]) }
  }
  loadEnv("development", process.cwd())
  const env = { ...process.env, ...loadGatewayEnv(path.join(process.cwd(), ".env.gateway")) }
  const gateway = gatewayFromEnv(env, path.resolve(process.cwd(), "../../ai-evals/budget/gateway-ledger.jsonl"))
  let state: ConversationState = { conditions: null, history: [] }
  let turn = 0
  const ask = async (message: string): Promise<void> => {
    const outcome = await askTurn({ message, configurationId, provider: gateway, state, turn: ++turn })
    if (!outcome.ok) { console.log(`[lỗi: ${outcome.errorCode}]`); return }
    state = outcome.result.nextState
    console.log(`\n${outcome.result.reply}\n(${configurationId}, ${outcome.modelCalls} lần gọi model; sổ còn ${gateway.ledgerStatus().remaining})\n`)
  }
  if (rest.length) { await ask(rest.join(" ")); return }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "Bạn: " })
  console.log(`Hỏi về 24 sản phẩm demo (cấu hình ${configurationId}). Dòng trống để thoát.`)
  rl.prompt()
  for await (const line of rl) {
    if (!line.trim()) { break }
    await ask(line.trim())
    rl.prompt()
  }
}

main().catch((error) => { console.error(`ai:ask failed: ${error instanceof Error ? error.message : "unknown"}`); process.exitCode = 1 })
