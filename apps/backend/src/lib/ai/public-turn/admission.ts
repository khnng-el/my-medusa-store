import { performance } from "node:perf_hooks"

// Process-local admission only. Durable execution charges remain in Medusa.
export class TurnAdmission {
  private window = -1
  private total = 0
  private principals = new Map<string, number>()
  constructor(private readonly clock: () => number = () => performance.now()) {}
  admit(principal: string): boolean {
    const window = Math.floor(this.clock() / 60000)
    if (window !== this.window) {
      this.window = window
      this.total = 0
      this.principals.clear()
    }
    const count = this.principals.get(principal) ?? 0
    if (this.total >= 120 || count >= 20 || (!count && this.principals.size >= 2048)) {
      return false
    }
    this.total++
    this.principals.set(principal, count + 1)
    return true
  }
}
export const publicTurnAdmission = new TurnAdmission()
