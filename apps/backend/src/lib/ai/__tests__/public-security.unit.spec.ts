import { sessionTransport, respondSessionError } from "../../../api/store/ai/session-http"
import { publicTurnFrameworkErrorHandler } from "../../../api/store/ai/turn-http"

const capture = () => {
  const res: any = {
    status: jest.fn(() => res),
    json: jest.fn(),
    setHeader: jest.fn(),
  }
  return res
}

describe("public session trust boundary", () => {
  it.each(["Bearer invalid.jwt", "Basic private-canary"])(
    "refuses invalid Authorization without guest downgrade: %s",
    (authorization) => {
      const res = capture(),
        next = jest.fn()
      sessionTransport(
        {
          query: {},
          headers: { authorization },
          publishable_key_context: { sales_channel_ids: ["sc1"] },
        } as any,
        res,
        next,
      )
      expect(res.status).toHaveBeenCalledWith(401)
      expect(res.json).toHaveBeenCalledWith({ code: "SESSION_UNAUTHORIZED" })
      expect(next).not.toHaveBeenCalled()
    },
  )
  it("allows an authenticated customer and an ordinary guest", () => {
    for (const auth_context of [undefined, { actor_type: "customer", actor_id: "cus1" }]) {
      const next = jest.fn()
      sessionTransport(
        {
          query: {},
          headers: auth_context ? { authorization: "Bearer valid" } : {},
          auth_context,
        } as any,
        capture(),
        next,
      )
      expect(next).toHaveBeenCalledTimes(1)
    }
  })
  it("hides unexpected session faults instead of propagating raw errors", () => {
    const res = capture()
    expect(() => respondSessionError(new Error("private-canary-database"), res)).not.toThrow()
    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith({ code: "SESSION_INTERNAL_ERROR" })
  })
  it.each(["/store/ai/sessions", "/STORE/AI/SESSIONS/item/", "/store/ai/preferences/channel/"])(
    "sanitizes owned public framework errors for %s",
    (path) => {
      const res = capture()
      publicTurnFrameworkErrorHandler(
        new Error("private-canary-framework"),
        { path, method: "POST", publishable_key_context: {} } as any,
        res,
        jest.fn(),
      )
      expect(res.status).toHaveBeenCalledWith(500)
      expect(res.json).toHaveBeenCalledWith({
        code: path.toLowerCase().includes("preferences") ? "MEMORY_INTERNAL_ERROR" : "SESSION_INTERNAL_ERROR",
      })
      expect(res.setHeader).toHaveBeenCalledWith("Cache-Control", "no-store")
    },
  )
})
