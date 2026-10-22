import fs from "node:fs"
import path from "node:path"
import { loadEnv } from "@medusajs/framework/utils"
import { gatewayFromEnv, loadGatewayEnv } from "/Users/ngockhanh/Documents/my-medusa-store/apps/backend/src/lib/ai/gateway-provider"
import { runScenario } from "/Users/ngockhanh/Documents/my-medusa-store/apps/backend/src/lib/ai/evaluation-runner"
import { EvalCaseSchema } from "/Users/ngockhanh/Documents/my-medusa-store/apps/backend/src/lib/ai/evaluation"
import type { AiProvider, ModelRequest, ModelResponse } from "/Users/ngockhanh/Documents/my-medusa-store/apps/backend/src/lib/ai/contracts"

// Diagnostic only: re-runs chosen dev cases and records what the model saw and returned (outside the repo).
async function main() {
  loadEnv("development", process.cwd())
  const [config, caseId, out] = process.argv.slice(2)
  const env = { ...process.env, ...loadGatewayEnv(path.join(process.cwd(), ".env.gateway")) }
  const gateway = gatewayFromEnv(env, path.resolve(process.cwd(), "../../ai-evals/budget/gateway-ledger.jsonl"))
  const log: unknown[] = []
  const recording: AiProvider = { complete: async (request: ModelRequest, signal: AbortSignal): Promise<ModelResponse> => {
    const last = request.messages[request.messages.length - 1]
    const entry: Record<string, unknown> = { systemHead: request.messages[0].content.slice(0, 50), nMessages: request.messages.length,
      tools: request.tools.map((t) => t.name), lastRole: last.role, last: last.content.slice(0, 700) }
    try {
      const r = await gateway.complete(request, signal)
      entry.finish = r.finishReason; entry.content = (r.content ?? "").slice(0, 900); entry.toolCalls = r.toolCalls
      log.push(entry); return r
    } catch (e) { entry.error = e instanceof Error ? e.message : "unknown"; log.push(entry); throw e }
  } }
  const item = fs.readFileSync(path.resolve(process.cwd(), "../../ai-evals/cases/dev.jsonl"), "utf8").trim().split("\n")
    .map((l) => EvalCaseSchema.parse(JSON.parse(l))).find((c) => c.id === caseId)!
  const record = await runScenario(item, () => recording, config as "B0" | "B1" | "B2")
  const turns = record.turns.map((t) => ({ index: t.index, errorCode: t.errorCode, usage: t.usage, hard: t.hardConstraints,
    trace: (t.trace as Array<Record<string, unknown>>).filter((e) => e.status === "error" || e.stage === "routing") }))
  fs.writeFileSync(out, JSON.stringify({ config, caseId, message: item.turns[0].message, turns, calls: log }, null, 2))
  console.log(`${config} ${caseId}: ${record.hardConstraintsPassed ? "pass" : "not-pass"} ledger=${JSON.stringify(gateway.ledgerStatus())}`)
}
main().catch((e) => { console.error("diag failed:", e instanceof Error ? e.message : "unknown"); process.exitCode = 1 })
