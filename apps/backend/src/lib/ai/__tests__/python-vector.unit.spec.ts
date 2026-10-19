import { buildPolicySnapshot, attestPolicy } from "../python-bridge/policy-snapshot"
import { LeaseRegistry } from "../python-bridge/lease"

const registry = { version: "policy-snapshot-v1", scopes: [{ salesChannelId: "channel", locale: "vi",
  documents: [{ sourceId: "policy", documentId: "returns", version: "v1", text: "Đổi trả trong 14 ngày.", demo: true }] }] }
const snapshot = buildPolicySnapshot(registry, "channel")

describe("Python vector authority", () => {
  it("matches Python manifest digest independently of JSON object order", () => {
    const { buildPythonManifest } = require("../python-bridge/vector-authority")
    const manifest = buildPythonManifest(snapshot, "test_model_v1")
    expect(manifest.generation).toBe("pyidx_7f932b1c95dae6bed842bea820a3caf9a397bf79790de250ec870b31b6308b90")
    expect(manifest.passages).toEqual(snapshot.passages)
  })

  it("uses the same lock key as Python, normalizes localhost and forbids TS namespaces", () => {
    const { PythonVectorAuthority } = require("../python-bridge/vector-authority")
    const vector = new PythonVectorAuthority({ url: "http://localhost:6333", collection: "ai_py_knowledge_demo_main", lockRoot: "/private/tmp/locks" })
    expect(vector.writerKey(snapshot.scope)).toBe('["python-knowledge-v1","http://127.0.0.1:6333","ai_py_knowledge_demo_main","channel","vi"]')
    expect(() => new PythonVectorAuthority({ url: "http://127.0.0.1:6333", collection: "ai_knowledge_demo_main", lockRoot: "/private/tmp/locks" })).toThrow("configuration")
  })

  it("binds attestation to the lease index generation", () => {
    const leases = new LeaseRegistry()
    const session = { id: "session", revision: 0, sales: { regionId: "region", salesChannelId: "channel", currency: "VND" },
      configurationId: "B1" as const, promptVersion: "test", expiresAt: new Date(Date.now() + 100000), state: { conditions: null, history: [] } }
    const authority = leases.issue(session, { capability: "private" }, "trace", snapshot)
    const lease = leases.get(authority.leaseId)
    Object.assign(lease, { vectorAuthority: { mode: "vector", indexGeneration: "pyidx_" + "a".repeat(64), policyGeneration: snapshot.generation, modelId: "test_model_v1" } })
    const args = { generation: snapshot.generation, passageIds: [snapshot.passages[0].passageId] }
    expect(() => attestPolicy(lease, args)).toThrow("invalid_tool")
    expect(() => attestPolicy(lease, { ...args, indexGeneration: "forged" } as any)).toThrow("invalid_tool")
    expect(attestPolicy(lease, { ...args, indexGeneration: "pyidx_" + "a".repeat(64) } as any)).toEqual(snapshot.passages)
  })

  it.each(["owner", "manifest", "dimension", "service", "total-outage"])("independently rejects corrupt %s", async (fault) => {
    const { PythonVectorAuthority, buildPythonManifest } = require("../python-bridge/vector-authority")
    const manifest = buildPythonManifest(snapshot)
    const fetcher = jest.fn(async (url: string, init: RequestInit) => {
      if (fault === "total-outage") { throw new TypeError("unreachable") }
      if (url.endsWith("/")) { return Response.json({ version: fault === "service" ? "other" : "1.16.3" }) }
      if (!init.body) { return Response.json({ status: "ok", result: { config: { params: { vectors: { size: fault === "dimension" ? 3 : 384, distance: "Cosine" } } } } }) }
      const ids = JSON.parse(String(init.body)).ids
      return Response.json({ status: "ok", result: [{ id: ids[0], payload: { kind: "owner", protocol: "python-knowledge-v1",
        collection: fault === "owner" ? "foreign" : "ai_py_knowledge_demo_main", dimension: 384 } },
      { id: ids[1], payload: { kind: "manifest", manifest: fault === "manifest" ? { ...manifest, passageCount: 0 } : manifest } }] })
    })
    const vector = new PythonVectorAuthority({ url: "http://127.0.0.1:6333", collection: "ai_py_knowledge_demo_main", lockRoot: "/private/tmp/locks" }, fetcher)
    await expect(vector.assertFresh(snapshot)).rejects.toThrow()
  })
})
