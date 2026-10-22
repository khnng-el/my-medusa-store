import { assertStagingTarget } from "../staging-guard"

const ok = { databaseUrl: "postgres://postgres:pw@postgres:5432/medusa_staging?sslmode=disable", owner: "pl10s2src1556", marker: "pl10:pl10s2src1556" }

describe("staging fixture target guard", () => {
  it("accepts only the owned compose database with a matching marker", () => {
    expect(() => assertStagingTarget(ok)).not.toThrow()
    expect(() => assertStagingTarget({ ...ok, owner: "pl10s1t41017", marker: "pl10:pl10s1t41017" })).not.toThrow()
  })
  it.each([
    ["dev loopback host", { databaseUrl: "postgres://u:p@localhost:5432/medusa_staging" }],
    ["dev clean database name", { databaseUrl: "postgres://u:p@postgres:5432/medusa_ai_dev_20261005_clean" }],
    ["another host", { databaseUrl: "postgres://u:p@db.example.com:5432/medusa_staging" }],
    ["missing owner", { owner: "" }],
    ["missing marker", { marker: null }],
    ["marker of another namespace", { marker: "pl10:other" }],
    ["legacy S1 marker format", { marker: "pl10s1:pl10s2src1556" }],
    ["owner outside pl10 namespaces", { owner: "other1556", marker: "pl10:other1556" }],
    ["malformed url", { databaseUrl: "not a url" }],
  ])("refuses %s", (_name, patch) => {
    expect(() => assertStagingTarget({ ...ok, ...patch } as never)).toThrow("staging target")
  })
  it("never echoes credentials in the error", () => {
    try { assertStagingTarget({ ...ok, databaseUrl: "postgres://u:topsecret@localhost:5432/x" }) } catch (e) {
      expect(String((e as Error).message)).not.toContain("topsecret")
    }
  })
})
