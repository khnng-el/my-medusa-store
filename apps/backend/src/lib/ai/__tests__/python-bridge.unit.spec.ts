import { LeaseRegistry, assertToolAuthority } from "../python-bridge/lease"
import { authorizeTool } from "../python-bridge/http"
import { ToolRequestSchema } from "../python-bridge/contracts"
import { runInNewContext } from "node:vm"
import { sameWireValue } from "../python-bridge/contracts"

const sales = { regionId: "reg_test", salesChannelId: "sc_test", currency: "VND" }
const session = { id: "aic_test", sales, revision: 0, configurationId: "B1" as const,
  promptVersion: "test", expiresAt: new Date(Date.now() + 100000), state: { conditions: null, history: [] } }
const credentials = { capability: "private-capability", allowedSalesChannelIds: ["sc_test"] }
const query = { terms: ["ao"], attributes: {}, maxBudget: null, quantity: 2, productIds: [], limit: 5 }
const make = (registry = new LeaseRegistry()) => ({ registry, authority: registry.issue(session, credentials, "trace_test") })

describe("Python bridge authority", () => {
  it("compares JSON authority values across loader realms without prototype identity", () => {
    const foreign = runInNewContext('({ regionId: "reg_test", salesChannelId: "sc_test", currency: "VND" })')
    expect(sameWireValue(foreign, sales)).toBe(true)
    expect(sameWireValue({ ...sales, currency: "USD" }, sales)).toBe(false)
  })
  it("authenticates server token with safe fail-closed configuration", () => {
    const token = "ephemeral-unit-token-32-characters-long"
    expect(() => authorizeTool(undefined, token)).toThrow("auth")
    expect(() => authorizeTool(`Bearer ${token}`, "short")).toThrow("configuration")
    expect(() => authorizeTool(`Bearer ${token}`, token)).not.toThrow()
  })
  it("never returns session capability, owner or scope in transport authority", () => {
    const { authority } = make()
    expect(Object.keys(authority).sort()).toEqual(["expiresAt", "issuedAt", "leaseId"])
    expect(JSON.stringify(authority)).not.toContain(credentials.capability)
  })
  it("accepts the serialized UTC expiry returned by a Medusa workflow", () => {
    const registry = new LeaseRegistry()
    const serialized = JSON.parse(JSON.stringify(session))
    const authority = registry.issue(serialized, credentials, "trace_serialized")
    expect(Number.isFinite(authority.expiresAt)).toBe(true)
    expect(authority.expiresAt).toBeLessThanOrEqual(Date.now() + 20000)
  })
  it("denies concurrent work on a session and releases on revoke", () => {
    const { registry, authority } = make()
    expect(() => registry.issue(session, credentials, "trace_other")).toThrow("budget_exceeded")
    registry.revoke(authority.leaseId)
    expect(() => registry.issue(session, credentials, "trace_other")).not.toThrow()
    expect(() => registry.consume(authority.leaseId, "trace_test", 1)).toThrow("auth")
  })
  it("binds trace, monotonic sequence, expiry and a six-tool ceiling", () => {
    let now = Date.now()
    const { registry, authority } = make(new LeaseRegistry(() => now))
    expect(() => registry.consume(authority.leaseId, "other", 1)).toThrow("auth")
    const first = registry.consume(authority.leaseId, "trace_test", 1)
    expect(first.sales).toEqual(sales)
    expect(() => registry.consume(authority.leaseId, "trace_test", 1)).toThrow("auth")
    for (let seq = 2; seq <= 6; seq++) { registry.consume(authority.leaseId, "trace_test", seq) }
    expect(() => registry.consume(authority.leaseId, "trace_test", 7)).toThrow("budget_exceeded")
    now += 20001
    expect(() => registry.consume(authority.leaseId, "trace_test", 8)).toThrow("auth")
  })
  it("rejects arbitrary scope, URL, owner, unknown tool and coercion", () => {
    const base = { version: "ai-tool-v1", leaseId: "unit", traceId: "trace_test", sequence: 1,
      tool: "catalog_search", arguments: query }
    expect(ToolRequestSchema.safeParse(base).success).toBe(true)
    for (const extra of [{ sales }, { callbackUrl: "http://evil.test" }, { ownerId: "other" },
      { sequence: "1" }, { tool: "write_catalog" }, { arguments: { ...query, quantity: true } }]) {
      expect(ToolRequestSchema.safeParse({ ...base, ...extra }).success).toBe(false)
    }
  })
  it("pins query quantity and only quotes previously read variants", () => {
    const { registry, authority } = make()
    const lease = registry.consume(authority.leaseId, "trace_test", 1)
    assertToolAuthority(lease, { tool: "catalog_search", arguments: query })
    lease.facts = [{ productId: "p1", variantIds: ["v1"], title: "Ao", attributes: {},
      evidence: { sourceId: "src1", version: "v1", demo: true, observedAt: "2026-10-07T00:00:00Z" } }]
    expect(() => assertToolAuthority(lease, { tool: "commerce_quote", arguments: { variantIds: ["foreign"], quantity: 2 } })).toThrow("invalid_tool")
    expect(() => assertToolAuthority(lease, { tool: "commerce_quote", arguments: { variantIds: ["v1"], quantity: 1 } })).toThrow("invalid_tool")
    expect(() => assertToolAuthority(lease, { tool: "commerce_quote", arguments: { variantIds: ["v1"], quantity: 2 } })).not.toThrow()
  })
  it("pins ID-only trusted query quantity rather than defaulting to one", () => {
    const { registry, authority } = make()
    const lease = registry.consume(authority.leaseId, "trace_test", 1)
    const trustedQuery = { ...query, terms: [], productIds: ["p1"], quantity: 2 }
    assertToolAuthority(lease, { tool: "catalog_get", arguments: { productIds: ["p1"], trustedQuery } })
    expect(lease.query?.quantity).toBe(2)
    expect(() => assertToolAuthority(lease, { tool: "catalog_get", arguments: { productIds: ["foreign"], trustedQuery } })).toThrow("invalid_tool")
  })
})
