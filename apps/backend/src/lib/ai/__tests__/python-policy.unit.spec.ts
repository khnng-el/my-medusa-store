import { mkdtemp, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { buildPolicySnapshot, loadPolicySnapshot, attestPolicy, assertPolicyFresh } from "../python-bridge/policy-snapshot"
import { validatePythonResult } from "../python-bridge/client"
import { LeaseRegistry } from "../python-bridge/lease"

const document = { sourceId: "policy", documentId: "returns", version: "v1", text: "Đổi trả trong 14 ngày.", demo: true }
const registry = { version: "policy-snapshot-v1", scopes: [{ salesChannelId: "sc_test", locale: "vi", documents: [document] }] }
const sales = { regionId: "reg_test", salesChannelId: "sc_test", currency: "VND" }
const session = { id: "session", revision: 0, sales, configurationId: "B1" as const, promptVersion: "test",
  expiresAt: new Date(Date.now() + 100000), state: { conditions: null, history: [] } }
const makeLease = () => {
  const leases = new LeaseRegistry()
  const authority = leases.issue(session, { capability: "private" }, "trace_test", buildPolicySnapshot(registry, "sc_test"))
  return leases.get(authority.leaseId)
}

describe("Python policy snapshot authority", () => {
  it("matches the independently calculated Python golden and rejects unknown scope", () => {
    const snapshot = buildPolicySnapshot(registry, "sc_test")
    expect(snapshot.generation).toBe("pysnap_2c6641c599869f9438441859bd8e97ae9b579a5e4c2959350a11b6fc3ff42f34")
    expect(snapshot.passages).toEqual([{ sourceId: "policy", version: "v1", demo: true,
      passageId: "pypassage_cf7a0b0c1394d2c5446349438711ca1e", text: document.text }])
    expect(() => buildPolicySnapshot(registry, "other")).toThrow("configuration")
    expect(() => buildPolicySnapshot({ ...registry, scopes: [...registry.scopes, ...registry.scopes] }, "sc_test")).toThrow()
  })

  it("sorts source IDs as tuples even when one is a prefix of another", () => {
    const build = (documents: Array<typeof document>) => buildPolicySnapshot({ ...registry,
      scopes: [{ ...registry.scopes[0], documents }] }, "sc_test")
    const docs = [{ ...document, sourceId: "a-" }, { ...document, sourceId: "a" }]
    expect(build(docs).passages.map((p) => p.sourceId)).toEqual(["a", "a-"])
    expect(build(docs).generation).toBe(build([...docs].reverse()).generation)
  })

  it("attests only IDs in the pinned generation, without trusting caller text", () => {
    const lease = makeLease()
    const snapshot = lease.policy!
    const passageId = snapshot.passages[0].passageId
    expect(() => attestPolicy(lease, { generation: "forged", passageIds: [passageId] })).toThrow("invalid_tool")
    expect(() => attestPolicy(lease, { generation: snapshot.generation, passageIds: ["foreign"] })).toThrow("invalid_tool")
    expect(attestPolicy(lease, { generation: snapshot.generation, passageIds: [passageId] })).toEqual(snapshot.passages)
    expect(lease.passages).toEqual(snapshot.passages)
    expect(() => attestPolicy(lease, { generation: snapshot.generation, passageIds: [] })).toThrow("invalid_tool")
  })

  it("rejects unattested, changed-version or missing-text citations at commit", () => {
    const lease = makeLease()
    const snapshot = lease.policy!
    const passage = snapshot.passages[0]
    const result = { traceId: "trace_test", reply: document.text, productIds: [],
      citations: [{ passageId: passage.passageId, sourceId: passage.sourceId, version: passage.version }],
      nextState: { conditions: null, history: [] }, usage: { modelCalls: 3, toolCalls: 1, retries: 0, totalMs: 10, inputTokens: null, outputTokens: null, costUsd: null } }
    expect(() => validatePythonResult(result, lease)).toThrow("invalid_response")
    attestPolicy(lease, { generation: snapshot.generation, passageIds: [passage.passageId] })
    lease.sequence = 1
    expect(validatePythonResult(result, lease).citations).toHaveLength(1)
    expect(() => validatePythonResult({ ...result, reply: "Invented policy" }, lease)).toThrow("invalid_response")
    expect(() => validatePythonResult({ ...result, citations: [{ ...result.citations[0], version: "v2" }] }, lease)).toThrow("invalid_response")
  })

  it("rechecks freshness and detects update/delete before a commit", async () => {
    const dir = await mkdtemp(join(tmpdir(), "medusa-policy-unit-")), file = join(dir, "policy.json")
    try {
      await writeFile(file, JSON.stringify(registry))
      const snapshot = await loadPolicySnapshot(file, "sc_test")
      await expect(assertPolicyFresh(snapshot, file)).resolves.toBeUndefined()
      await writeFile(file, JSON.stringify({ ...registry, scopes: [{ ...registry.scopes[0], documents: [] }] }))
      await expect(assertPolicyFresh(snapshot, file)).rejects.toThrow("invalid_response")
      await writeFile(file, JSON.stringify({ ...registry, scopes: [{ ...registry.scopes[0], documents: [{ ...document, version: "v2" }] }] }))
      await expect(assertPolicyFresh(snapshot, file)).rejects.toThrow("invalid_response")
      await writeFile(file, "x".repeat(2000001))
      await expect(loadPolicySnapshot(file, "sc_test")).rejects.toThrow("configuration")
    } finally { await rm(dir, { recursive: true, force: true }) }
  })
})
