import { z } from "@medusajs/framework/zod"
import type { BudgetController, ModelResponse, Usage } from "./contracts"
import { AiError } from "./errors"

const configSchema = z.strictObject({
  maxModelCalls: z.number().int().min(1).max(4).default(4),
  maxToolCalls: z.number().int().min(1).max(6).default(6),
  maxRetries: z.number().int().min(0).max(1).default(1),
  deadlineMs: z.number().int().min(1).max(20000).default(20000),
})
export type BudgetConfig = z.input<typeof configSchema>

export class Budget implements BudgetController {
  private readonly config
  private readonly startedAt: number
  readonly deadlineAt: number
  private modelCalls = 0
  private toolCalls = 0
  private retries = 0
  private usages = 0
  private inputTokens: number | null = 0
  private outputTokens: number | null = 0

  constructor(config: BudgetConfig = {}, private readonly now = Date.now) {
    const parsed = configSchema.safeParse(config)
    if (!parsed.success) {
      throw new AiError("invalid_input")
    }
    this.config = parsed.data
    this.startedAt = now()
    this.deadlineAt = this.startedAt + this.config.deadlineMs
  }

  remainingMs(): number {
    return Math.max(0, this.deadlineAt - this.now())
  }

  private check(count: number, maximum: number): void {
    if (!this.remainingMs()) {
      throw new AiError("timeout")
    }
    if (count >= maximum) {
      throw new AiError("budget_exceeded")
    }
  }

  takeModel(): void {
    this.check(this.modelCalls, this.config.maxModelCalls)
    this.modelCalls++
  }

  takeTool(): void {
    this.check(this.toolCalls, this.config.maxToolCalls)
    this.toolCalls++
  }

  takeRetry(): void {
    this.check(this.retries, this.config.maxRetries)
    this.retries++
  }

  addUsage(usage: ModelResponse["usage"]): void {
    this.usages++
    this.inputTokens = this.inputTokens === null || usage.inputTokens === null
      ? null : this.inputTokens + usage.inputTokens
    this.outputTokens = this.outputTokens === null || usage.outputTokens === null
      ? null : this.outputTokens + usage.outputTokens
  }

  summary(): Usage {
    return {
      inputTokens: this.usages === this.modelCalls && this.modelCalls > 0 ? this.inputTokens : null,
      outputTokens: this.usages === this.modelCalls && this.modelCalls > 0 ? this.outputTokens : null,
      modelCalls: this.modelCalls, toolCalls: this.toolCalls, retries: this.retries,
      totalMs: Math.max(0, this.now() - this.startedAt), costUsd: null,
    }
  }
}
