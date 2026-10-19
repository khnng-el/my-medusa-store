import { authenticate, defineMiddlewares } from "@medusajs/framework/http"
import { validateSessionBody, sessionTransport, admitSessionCreation } from "./store/ai/session-http"
import { toolAuthentication } from "../lib/ai/python-bridge/http"
import { readPreferenceBody, preferenceAuthentication } from "../lib/ai/memory/http"
import { authorizeTurn, validateTurnBody, publicTurnFrameworkErrorHandler } from "./store/ai/turn-http"
import { authorizePresentation, validatePresentation } from "./store/ai/presentation-http"

export default defineMiddlewares({
  errorHandler: publicTurnFrameworkErrorHandler,
  routes: [
    {
      matcher: "/store/ai/sessions/:id/presentation",
      method: "POST",
      bodyParser: false,
      middlewares: [
        authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }),
        sessionTransport,
        authorizePresentation,
        validatePresentation,
      ],
    },
    {
      matcher: "/store/ai/sessions/:id/turns",
      method: "POST",
      bodyParser: false,
      middlewares: [
        authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }),
        authorizeTurn,
        validateTurnBody,
      ],
    },
    {
      matcher: /^\/store\/ai\/preferences\/[^/]+\/?$/i,
      bodyParser: false,
      middlewares: [
        authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }),
        preferenceAuthentication,
      ],
    },
    {
      matcher: /^\/store\/ai\/preferences\/[^/]+\/?$/i,
      method: "POST",
      bodyParser: false,
      middlewares: [readPreferenceBody()],
    },
    {
      matcher: /^\/store\/ai\/preferences\/[^/]+\/?$/i,
      method: "DELETE",
      bodyParser: false,
      middlewares: [readPreferenceBody(true)],
    },
    { matcher: "/internal/ai/v1/tools", bodyParser: false, middlewares: [toolAuthentication] },
    { matcher: "/internal/ai/v1/execution-authority", bodyParser: false, middlewares: [toolAuthentication] },
    { matcher: "/internal/ai/v1/memory-authority", bodyParser: false, middlewares: [toolAuthentication] },
    {
      matcher: /^\/store\/ai\/sessions(?:\/[^/]+)?\/?$/i,
      bodyParser: false,
      middlewares: [authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }), sessionTransport],
    },
    {
      matcher: "/store/ai/sessions",
      method: "POST",
      bodyParser: false,
      middlewares: [admitSessionCreation, validateSessionBody],
    },
  ],
})
