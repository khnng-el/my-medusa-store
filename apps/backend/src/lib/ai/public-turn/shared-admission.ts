import Redis from "ioredis"
import { MedusaError } from "@medusajs/framework/utils"

export type Rule = { key: string; limit: number }
export type AdmissionMode = "local" | "redis"
export interface EvalClient {
  eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<unknown>
}

export class AdmissionUnavailable extends Error {
  constructor() {
    super("admission unavailable")
    this.name = "AdmissionUnavailable"
  }
}

// All scripts read Redis TIME so concurrent workers share one clock. Every check runs before any write.
const ADMIT = `
local win = math.floor(tonumber(redis.call('TIME')[1]) / tonumber(ARGV[1]))
for i = 1, #KEYS do
  local k = KEYS[i] .. ':' .. win
  if tonumber(redis.call('GET', k) or '0') >= tonumber(ARGV[i + 2]) then return 0 end
end
for i = 1, #KEYS do
  local k = KEYS[i] .. ':' .. win
  redis.call('INCR', k)
  redis.call('EXPIRE', k, tonumber(ARGV[2]))
end
return 1`

const ACQUIRE = `
local t = redis.call('TIME')
local now = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)
for i = 1, #KEYS do
  redis.call('ZREMRANGEBYSCORE', KEYS[i], '-inf', now)
  if redis.call('ZCARD', KEYS[i]) >= tonumber(ARGV[i + 2]) then return 0 end
end
for i = 1, #KEYS do
  redis.call('ZADD', KEYS[i], now + tonumber(ARGV[1]), ARGV[2])
  redis.call('PEXPIRE', KEYS[i], tonumber(ARGV[1]))
end
return 1`

const RELEASE = `
for i = 1, #KEYS do redis.call('ZREM', KEYS[i], ARGV[1]) end
return 1`

export class SharedAdmission {
  constructor(
    private readonly client: EvalClient,
    private readonly prefix = "ai:adm",
  ) {}

  private async run(script: string, keys: string[], args: (string | number)[]): Promise<number> {
    let reply: unknown
    try {
      reply = await this.client.eval(script, keys.length, ...keys, ...args)
    } catch {
      throw new AdmissionUnavailable()
    }
    if (reply !== 0 && reply !== 1) {
      throw new AdmissionUnavailable()
    }
    return reply
  }

  async admit(rules: Rule[], windowSeconds = 60): Promise<boolean> {
    if (!rules.length) {
      return true
    }
    if (rules.some((rule) => rule.limit < 1)) {
      return false
    }
    const keys = rules.map((rule) => `${this.prefix}:w:${rule.key}`)
    return (await this.run(ADMIT, keys, [windowSeconds, windowSeconds * 2, ...rules.map((r) => r.limit)])) === 1
  }

  async acquire(rules: Rule[], leaseId: string, ttlMs: number): Promise<boolean> {
    if (!rules.length) {
      return true
    }
    if (rules.some((rule) => rule.limit < 1)) {
      return false
    }
    const keys = rules.map((rule) => `${this.prefix}:c:${rule.key}`)
    return (await this.run(ACQUIRE, keys, [ttlMs, leaseId, ...rules.map((r) => r.limit)])) === 1
  }

  // Best effort: an unreleased slot expires with its lease TTL.
  async release(rules: Rule[], leaseId: string): Promise<void> {
    if (!rules.length) {
      return
    }
    try {
      await this.client.eval(RELEASE, rules.length, ...rules.map((r) => `${this.prefix}:c:${r.key}`), leaseId)
    } catch {
      // lease TTL bounds the leak
    }
  }
}

export function loadAdmissionMode(env: Record<string, string | undefined>): AdmissionMode {
  const mode = env.AI_ADMISSION_MODE ?? "local"
  if (mode !== "local" && mode !== "redis") {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "invalid AI_ADMISSION_MODE")
  }
  return mode
}

type ConnectionLike = {
  status: string
  once(event: "ready", listener: () => void): unknown
  off(event: "ready", listener: () => void): unknown
  eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<unknown>
}

// Commands never queue offline (a queued command could run late and leak a slot), so a command issued
// while the socket is still connecting waits a bounded time for "ready" and otherwise fails.
export class ReadyGuardedClient implements EvalClient {
  constructor(
    private readonly connection: ConnectionLike,
    private readonly readyWaitMs = 500,
  ) {}

  async eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<unknown> {
    if (this.connection.status !== "ready") {
      await new Promise<void>((resolve, reject) => {
        const onReady = () => { clearTimeout(timer); resolve() }
        const timer = setTimeout(() => { this.connection.off("ready", onReady); reject(new AdmissionUnavailable()) }, this.readyWaitMs)
        this.connection.once("ready", onReady)
      })
    }
    return this.connection.eval(script, numKeys, ...args)
  }
}

// Fail fast: no offline queue, no per-command retries, short command timeout.
export function createRedisClient(url: string): EvalClient {
  const client = new Redis(url, {
    commandTimeout: 500,
    connectTimeout: 1000,
    maxRetriesPerRequest: 0,
    enableOfflineQueue: false,
    retryStrategy: (attempt) => Math.min(attempt * 200, 2000),
  })
  client.on("error", () => undefined)
  return new ReadyGuardedClient(client as unknown as ConnectionLike)
}
