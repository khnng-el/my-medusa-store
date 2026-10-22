import path from "node:path"
import { loadEnv } from "@medusajs/framework/utils"
import { gatewayFromEnv, loadGatewayEnv } from "../lib/ai/gateway-provider"
import type { ModelRequest, ModelResponse } from "../lib/ai/contracts"

// Three real calls through the configured gateway: plain JSON, a tool call, and a follow-up with a tool result.
// Prints only sanitized facts (codes, finish reasons, whether usage was reported, which model the gateway says it
// served). Never prints the key, prompts or response text. Every call is counted in the persistent ledger.
async function main(): Promise<void> {
  loadEnv("development", process.cwd())
  const env = { ...process.env, ...loadGatewayEnv(path.join(process.cwd(), ".env.gateway")) }
  const ledgerFile = path.resolve(process.cwd(), "../../ai-evals/budget/gateway-ledger.jsonl")
  const gateway = gatewayFromEnv(env, ledgerFile)
  const echo = { name: "echo", description: "Echo text back to the caller", parameters: { type: "object",
    properties: { text: { type: "string" } }, required: ["text"] } }
  const probes: Array<{ name: string; request: ModelRequest; check: (r: ModelResponse) => boolean }> = [
    { name: "plain-json", request: { tools: [], messages: [{ role: "system", content: "Reply with a JSON object {\"ok\": true} and nothing else." },
        { role: "user", content: "ping" }] },
      check: (r) => r.finishReason === "stop" && (() => { try { return JSON.parse(r.content ?? "").ok === true } catch { return false } })() },
    { name: "tool-call", request: { tools: [echo], messages: [{ role: "system", content: "You must call the echo tool with text \"hi\"." },
        { role: "user", content: "go" }] },
      check: (r) => r.finishReason === "tool_calls" && r.toolCalls.length === 1 && r.toolCalls[0].name === "echo" &&
        typeof (r.toolCalls[0].arguments as { text?: unknown }).text === "string" },
    { name: "tool-result-followup", request: { tools: [echo], messages: [{ role: "system", content: "After the tool result, reply with JSON {\"done\": true}." },
        { role: "user", content: "go" },
        { role: "assistant", content: "", toolCalls: [{ id: "call_smoke1", name: "echo", arguments: { text: "hi" } }] },
        { role: "tool", content: JSON.stringify({ echoed: "hi" }), toolCallId: "call_smoke1" }] },
      check: (r) => r.finishReason === "stop" && (() => { try { return JSON.parse(r.content ?? "").done === true } catch { return false } })() },
  ]
  const results: Array<Record<string, unknown>> = []
  for (const probe of probes) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 60000)
    try {
      const response = await gateway.complete(probe.request, controller.signal)
      results.push({ probe: probe.name, ok: probe.check(response), finishReason: response.finishReason,
        usageReported: response.usage.inputTokens !== null && response.usage.outputTokens !== null, toolCalls: response.toolCalls.length })
    } catch (error) {
      results.push({ probe: probe.name, ok: false, error: error instanceof Error ? error.message : "unknown" })
    } finally { clearTimeout(timer) }
  }
  const summary = { requestedModel: gateway.requestedModel, reportedModels: gateway.reportedModels(), ledger: gateway.ledgerStatus(), results }
  console.log(JSON.stringify(summary, null, 2))
  process.exitCode = results.every((r) => r.ok === true) ? 0 : 1
}

main().catch((error) => { console.error(`gateway smoke failed: ${error instanceof Error ? error.message : "unknown"}`); process.exitCode = 2 })
