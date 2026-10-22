import { checkReadiness } from "../readiness"

describe("backend dependency readiness", () => {
  it("is ready only when the database probe succeeds", async () => {
    await expect(checkReadiness({ database: async () => undefined })).resolves.toEqual({
      status: "ready",
      checks: { database: true },
    })
  })

  it("fails closed without leaking the dependency error", async () => {
    const result = await checkReadiness({
      database: async () => { throw new Error("password authentication failed for user postgres") },
    })
    expect(result).toEqual({ status: "not_ready", checks: { database: false } })
    expect(JSON.stringify(result)).not.toContain("password")
  })

  it("treats a hung probe as unavailable within the bound", async () => {
    const started = Date.now()
    const result = await checkReadiness({ database: () => new Promise(() => undefined) }, 50)
    expect(result.status).toBe("not_ready")
    expect(Date.now() - started).toBeLessThan(1000)
  })
})
