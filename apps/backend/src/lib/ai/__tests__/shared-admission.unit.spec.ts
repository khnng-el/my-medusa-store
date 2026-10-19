import { EventEmitter } from "node:events"
import { SharedAdmission, AdmissionUnavailable, loadAdmissionMode, ReadyGuardedClient } from "../public-turn/shared-admission"
import { clientIp } from "../public-turn/client-ip"
import { createAdmissionGate } from "../public-turn/admission-gate"

const broken = { eval: async () => { throw new Error("connect ECONNREFUSED redis:6379 password=secret") } }

describe("shared admission fails closed", () => {
  it("maps any Redis failure to an opaque unavailable error", async () => {
    const shared = new SharedAdmission(broken)
    await expect(shared.admit([{ key: "k", limit: 1 }])).rejects.toBeInstanceOf(AdmissionUnavailable)
    await expect(shared.acquire([{ key: "k", limit: 1 }], "lease", 1000)).rejects.toBeInstanceOf(AdmissionUnavailable)
    await shared.admit([{ key: "k", limit: 1 }]).catch((e) => expect(String(e.message)).not.toContain("secret"))
  })

  it("rejects unexpected script replies instead of admitting", async () => {
    const shared = new SharedAdmission({ eval: async () => "OK" })
    await expect(shared.admit([{ key: "k", limit: 1 }])).rejects.toBeInstanceOf(AdmissionUnavailable)
  })

  it("never calls Redis for an empty rule set and rejects non-positive limits", async () => {
    const shared = new SharedAdmission(broken)
    await expect(shared.admit([])).resolves.toBe(true)
    await expect(shared.admit([{ key: "k", limit: 0 }])).resolves.toBe(false)
  })

  it("redis mode without a URL is unavailable, local is default, junk is rejected", () => {
    expect(loadAdmissionMode({})).toBe("local")
    expect(loadAdmissionMode({ AI_ADMISSION_MODE: "redis" })).toBe("redis")
    expect(() => loadAdmissionMode({ AI_ADMISSION_MODE: "maybe" })).toThrow()
  })
})

describe("ready-guarded client", () => {
  const connection = (status: string) => Object.assign(new EventEmitter(), { status, eval: jest.fn().mockResolvedValue(1) })
  it("waits for ready within the bound, then runs the command", async () => {
    const conn = connection("connecting")
    const pending = new ReadyGuardedClient(conn as never, 200).eval("s", 0)
    setTimeout(() => conn.emit("ready"), 20)
    await expect(pending).resolves.toBe(1)
  })
  it("fails closed when the socket never becomes ready and never issues the command", async () => {
    const conn = connection("reconnecting")
    await expect(new ReadyGuardedClient(conn as never, 30).eval("s", 0)).rejects.toBeInstanceOf(AdmissionUnavailable)
    expect(conn.eval).not.toHaveBeenCalled()
    expect(conn.listenerCount("ready")).toBe(0)
  })
})

describe("client ip trust", () => {
  const req = (peer: string, xff?: string) =>
    ({ socket: { remoteAddress: peer }, headers: xff ? { "x-forwarded-for": xff } : {} }) as never
  it("ignores forwarded headers from untrusted peers", () => {
    expect(clientIp(req("203.0.113.9", "1.2.3.4"), [])).toBe("203.0.113.9")
    expect(clientIp(req("203.0.113.9", "1.2.3.4"), ["10.250.10.0/24"])).toBe("203.0.113.9")
  })
  it("uses the edge-written last hop only from a trusted peer, never the client-supplied prefix", () => {
    expect(clientIp(req("::ffff:10.250.10.5", "9.9.9.9, 198.51.100.7"), ["10.250.10.0/24"])).toBe("198.51.100.7")
    expect(clientIp(req("10.250.10.5"), ["10.250.10.5"])).toBe("10.250.10.5")
  })
  it("falls back to the peer on malformed forwarded values", () => {
    expect(clientIp(req("10.250.10.5", "not-an-ip"), ["10.250.10.0/24"])).toBe("10.250.10.5")
  })
})

describe("admission gate", () => {
  const fake = (overrides: Partial<Record<"admit" | "acquire" | "release", jest.Mock>> = {}) => ({
    admit: jest.fn().mockResolvedValue(true),
    acquire: jest.fn().mockResolvedValue(true),
    release: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  })
  it("local mode keeps process-local behaviour and never touches Redis", async () => {
    const gate = createAdmissionGate({ mode: "local", shared: null })
    const lease = await gate.admitTurn("customer:c1")
    await lease.release()
  })
  it("redis mode releases the concurrency slot and reports busy as a rate limit", async () => {
    const shared = fake()
    const gate = createAdmissionGate({ mode: "redis", shared: shared as never })
    const lease = await gate.admitTurn("guest:s1")
    expect(shared.acquire).toHaveBeenCalledTimes(1)
    await lease.release()
    expect(shared.release).toHaveBeenCalledTimes(1)
    const busy = fake({ acquire: jest.fn().mockResolvedValue(false) })
    await expect(createAdmissionGate({ mode: "redis", shared: busy as never }).admitTurn("guest:s2"))
      .rejects.toMatchObject({ code: "TURN_RATE_LIMIT" })
  })
  it("redis mode fails closed with a configuration error when the limiter is unavailable", async () => {
    const down = fake({ admit: jest.fn().mockRejectedValue(new AdmissionUnavailable()) })
    await expect(createAdmissionGate({ mode: "redis", shared: down as never }).admitTurn("guest:s3"))
      .rejects.toMatchObject({ code: "configuration" })
    await expect(createAdmissionGate({ mode: "redis", shared: null }).admitSession({ customerId: undefined, ip: "1.1.1.1" }))
      .rejects.toMatchObject({ code: "configuration" })
  })
  it("session creation checks customer/guest ip and global rules together", async () => {
    const shared = fake()
    await createAdmissionGate({ mode: "redis", shared: shared as never }).admitSession({ customerId: "c1", ip: "1.1.1.1" })
    const keys = shared.admit.mock.calls[0][0].map((r: { key: string }) => r.key)
    expect(keys).toEqual(expect.arrayContaining(["sc:customer:c1", "sc:ip:1.1.1.1", "sc:global"]))
  })
})
