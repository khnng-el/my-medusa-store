import { randomUUID } from "node:crypto"
import { AiError } from "../errors"
import { TurnTransportError } from "./contracts"
import { publicTurnAdmission } from "./admission"
import { AdmissionUnavailable, createRedisClient, loadAdmissionMode, SharedAdmission } from "./shared-admission"
import type { AdmissionMode, Rule } from "./shared-admission"

export type TurnLease = { release: () => Promise<void> }

// Ceilings: 20/min per principal and 120/min global match the process-local limiter;
// concurrency is bounded per principal and across the fleet.
const TURN_RATE = { principal: 20, global: 120 }
const TURN_ACTIVE = { principal: 2, global: 16 }
const SESSION_RATE = { customer: 10, ip: 20, global: 60 }
const LEASE_TTL_MS = 120_000

type Shared = Pick<SharedAdmission, "admit" | "acquire" | "release">

export function createAdmissionGate(options: { mode: AdmissionMode; shared: Shared | null }) {
  const { mode, shared } = options
  const guarded = async <T>(work: (limiter: Shared) => Promise<T>): Promise<T> => {
    if (!shared) {
      throw new AiError("configuration")
    }
    try {
      return await work(shared)
    } catch (error) {
      if (error instanceof AdmissionUnavailable || (error as Error)?.name === "AdmissionUnavailable") {
        throw new AiError("configuration")
      }
      throw error
    }
  }
  return {
    async admitTurn(principal: string): Promise<TurnLease> {
      if (!publicTurnAdmission.admit(principal)) {
        throw new TurnTransportError("TURN_RATE_LIMIT")
      }
      if (mode === "local") {
        return { release: async () => undefined }
      }
      const rate: Rule[] = [
        { key: `turn:${principal}`, limit: TURN_RATE.principal },
        { key: "turn:global", limit: TURN_RATE.global },
      ]
      const active: Rule[] = [
        { key: `turn:${principal}`, limit: TURN_ACTIVE.principal },
        { key: "turn:global", limit: TURN_ACTIVE.global },
      ]
      const leaseId = randomUUID()
      return guarded(async (limiter) => {
        if (!(await limiter.admit(rate))) {
          throw new TurnTransportError("TURN_RATE_LIMIT")
        }
        if (!(await limiter.acquire(active, leaseId, LEASE_TTL_MS))) {
          throw new TurnTransportError("TURN_RATE_LIMIT")
        }
        let released = false
        return {
          release: async () => {
            if (!released) {
              released = true
              await limiter.release(active, leaseId)
            }
          },
        }
      })
    },
    async admitSession(who: { customerId?: string; ip: string }): Promise<void> {
      if (mode === "local") {
        return
      }
      const rules: Rule[] = [
        who.customerId
          ? { key: `sc:customer:${who.customerId}`, limit: SESSION_RATE.customer }
          : { key: `sc:ip:${who.ip}`, limit: SESSION_RATE.ip },
        { key: `sc:ip:${who.ip}`, limit: SESSION_RATE.ip },
        { key: "sc:global", limit: SESSION_RATE.global },
      ].filter((rule, index, all) => all.findIndex((other) => other.key === rule.key) === index)
      await guarded(async (limiter) => {
        if (!(await limiter.admit(rules))) {
          throw new TurnTransportError("TURN_RATE_LIMIT")
        }
      })
    },
  }
}

let cached: ReturnType<typeof createAdmissionGate> | undefined
// Lazily built from process env so tests and local dev keep the process-local default.
export function admissionGate(env: Record<string, string | undefined> = process.env) {
  if (!cached) {
    const mode = loadAdmissionMode(env)
    const url = env.AI_ADMISSION_REDIS_URL
    cached = createAdmissionGate({
      mode,
      shared: mode === "redis" && url ? new SharedAdmission(createRedisClient(url)) : null,
    })
  }
  return cached
}
