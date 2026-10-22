import { randomBytes } from "node:crypto"
import type { Credentials, SessionView } from "../../../modules/ai-conversation/contracts"
import type { PolicyPassage, ProductFact, ProductQuery, SalesContext, VariantQuote } from "../contracts"
import type { PolicySnapshot } from "./policy-snapshot"
import { AiError } from "../errors"
import type { Authority, ToolRequest, VectorAuthority } from "./contracts"
import { sameWireValue } from "./contracts"
import type { ExecutionEnvelope } from "./checkpoint"
import type { MemoryEnvelope } from "../memory/contracts"
import type { TurnClaim } from "../execution/contracts"

export type ToolLease = { authority: Authority; traceId: string; sessionId: string; revision: number;
  credentials: Credentials; sales: SalesContext; sequence: number; query: ProductQuery | null;
  facts: ProductFact[]; quotes: VariantQuote[]; policy: PolicySnapshot | null; policyAttested: boolean; passages: PolicyPassage[];
  vectorAuthority?: VectorAuthority; execution?: ExecutionEnvelope; memory?: MemoryEnvelope; reservation?: TurnClaim }

export class LeaseRegistry {
  private readonly leases = new Map<string, ToolLease>()
  constructor(private readonly now: () => number = Date.now) {}
  private prune(): void {
    for (const [key, lease] of this.leases) {
      if (lease.authority.expiresAt <= this.now()) { this.leases.delete(key) }
    }
  }
  issue(session: SessionView, credentials: Credentials, traceId: string, policy: PolicySnapshot | null = null,
    vectorAuthority?: VectorAuthority, memory?: MemoryEnvelope, deadlineAt?: number): Authority {
    this.prune()
    if (this.leases.size >= 1000 || [...this.leases.values()].some((l) => l.sessionId === session.id)) {
      throw new AiError("budget_exceeded")
    }
    const issuedAt = this.now()
    const expiresAt = Math.min(issuedAt + 20000, new Date(session.expiresAt).getTime(), deadlineAt ?? Infinity)
    if (!Number.isFinite(expiresAt) || expiresAt <= issuedAt) { throw new AiError("auth") }
    const authority = { leaseId: randomBytes(32).toString("base64url"), issuedAt, expiresAt }
    this.leases.set(authority.leaseId, { authority: { ...authority }, traceId, sessionId: session.id,
      revision: session.revision, credentials: structuredClone(credentials), sales: structuredClone(session.sales),
      sequence: 0, query: null, facts: [], quotes: [], policy: policy ? structuredClone(policy) : null,
      policyAttested: false, passages: [], ...(vectorAuthority ? { vectorAuthority: structuredClone(vectorAuthority) } : {}),
      ...(memory ? { memory: structuredClone(memory) } : {}) })
    return authority
  }
  get(id: string): ToolLease {
    this.prune()
    const lease = this.leases.get(id)
    if (!lease) { throw new AiError("auth") }
    return lease
  }
  consume(id: string, traceId: string, sequence: number): ToolLease {
    const lease = this.get(id)
    if (lease.traceId !== traceId || !Number.isInteger(sequence) || sequence !== lease.sequence + 1) {
      throw new AiError("auth")
    }
    if (sequence > 6) { throw new AiError("budget_exceeded") }
    lease.sequence = sequence
    return lease
  }
  revoke(id: string): void { this.leases.delete(id) }
  revokeSession(sessionId: string): void {
    for (const [id, lease] of this.leases) { if (lease.sessionId === sessionId) { this.leases.delete(id) } }
  }
}

export function assertToolAuthority(lease: ToolLease, input: Pick<ToolRequest, "tool" | "arguments">): void {
  if (input.tool === "catalog_search") {
    const query = input.arguments as ProductQuery
    if (query.maxBudget && query.maxBudget.currency !== lease.sales.currency) { throw new AiError("currency_mismatch") }
    if (lease.query && !sameWireValue(lease.query, query)) { throw new AiError("invalid_tool") }
    lease.query = structuredClone(query)
  } else if (input.tool === "catalog_get") {
    const { productIds: ids, trustedQuery } = input.arguments as { productIds: string[]; trustedQuery: ProductQuery }
    if (trustedQuery.terms.length || Object.keys(trustedQuery.attributes).length || trustedQuery.maxBudget ||
      ids.some((id) => !trustedQuery.productIds.includes(id)) ||
      (lease.query && !sameWireValue(lease.query, trustedQuery))) {
      throw new AiError("invalid_tool")
    }
    lease.query ??= structuredClone(trustedQuery)
  } else if (input.tool === "commerce_quote") {
    const args = input.arguments as { variantIds: string[]; quantity: number }
    if (!lease.query || args.quantity !== (lease.query.quantity ?? 1) ||
      args.variantIds.some((id) => !lease.facts.some((f) => f.variantIds.includes(id)))) {
      throw new AiError("invalid_tool")
    }
  }
}
