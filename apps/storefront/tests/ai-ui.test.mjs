import assert from "node:assert/strict"
import { test } from "node:test"
import { sealSession, openSession, assertOrigin } from "../src/lib/ai-ui/session.ts"
import { projectSession, projectPreferences, projectTurn, projectPresentation } from "../src/lib/ai-ui/contracts.ts"
import { readPending } from "../src/lib/ai-ui/client-state.ts"

const key = "ab".repeat(32)
const sales = { regionId: "reg_test", salesChannelId: "sc_test", currency: "VND" }
const value = { id: "aic_test", capability: "a".repeat(43), auth: "b".repeat(64), sales, expiresAt: 200000 }
test("encrypted cookie survives reload but binds identity and sales", () => {
  const cookie = sealSession(value, key)
  assert.ok(cookie.length > 100)
  assert.ok(!cookie.includes(value.capability))
  assert.deepEqual(openSession(cookie, key, value.auth, sales, 100000), value)
  assert.equal(openSession(cookie, key, "c".repeat(64), sales, 100000), null)
  assert.equal(openSession(cookie, key, value.auth, { ...sales, regionId: "reg_other" }, 100000), null)
})
test("cookie fails closed on tamper, key rotation, expiry and oversized input", () => {
  const cookie = sealSession(value, key)
  assert.equal(openSession(cookie.slice(0, -8) + "abcdefgh", key, value.auth, sales, 100000), null)
  assert.equal(openSession(cookie, "cd".repeat(32), value.auth, sales, 100000), null)
  assert.equal(openSession(cookie, key, value.auth, sales, 200000), null)
  assert.equal(openSession("x".repeat(4000), key, value.auth, sales, 100000), null)
  assert.throws(() => sealSession(value, "short"))
})
test("exact Origin rejects absent, foreign and configured credentials", () => {
  assert.doesNotThrow(() => assertOrigin("http://localhost:8000", "http://localhost:8000", false))
  for (const origin of [null, "https://evil.test", "http://localhost:8000.evil.test"]) {
    assert.throws(() => assertOrigin(origin, "http://localhost:8000", false))
  }
  assert.throws(() => assertOrigin("http://localhost:8000", "http://localhost:8000", true))
  assert.throws(() => assertOrigin("https://store.test", "https://user:pass@store.test", true))
})
test("session projection never serializes capability or graph authority", () => {
  const data = projectSession({
    session: {
      id: value.id,
      sales,
      revision: 2,
      expiresAt: new Date(200000).toISOString(),
      state: { conditions: { secret: "raw-authority" }, history: [{ role: "user", content: "hello" }] },
      capability: value.capability,
      receipt: "private",
      customerId: "private",
    },
  })
  assert.deepEqual(data, {
    marker: value.id,
    revision: 2,
    expiresAt: 200000,
    history: [{ role: "user", content: "hello" }],
  })
  assert.throws(() =>
    projectSession({ session: { ...value, state: { history: [{ role: "tool", content: "secret" }] } } }),
  )
})
test("preference projection only returns allowlisted values and lifecycle", () => {
  const data = projectPreferences({
    memory: {
      snapshot: {
        subject: "private-subject",
        revision: 3,
        enabled: true,
        expiresAt: 200000,
        preferences: { sizes: ["M"], colors: ["blue"], budget: { amount: "300000", currency: "VND" } },
        provenance: { eventId: "private" },
      },
    },
  })
  assert.deepEqual(data, {
    revision: 3,
    enabled: true,
    expiresAt: 200000,
    preferences: { sizes: ["M"], colors: ["blue"], budget: { amount: "300000", currency: "VND" } },
  })
  assert.throws(() =>
    projectPreferences({
      memory: {
        snapshot: { revision: 0, enabled: true, expiresAt: 5, preferences: { colors: ["javascript:alert(1)"] } },
      },
    }),
  )
})
test("reload preserves the exact retry body and rejects other-session or extra fields", () => {
  const pending = { marker: value.id, requestId: "req_once", expectedRevision: 2, message: "hello" }
  assert.deepEqual(readPending(JSON.stringify(pending), value.id), pending)
  for (const data of [
    { ...pending, marker: "other" },
    { ...pending, expectedRevision: -1 },
    { ...pending, capability: "private" },
    { ...pending, message: "x".repeat(4001) },
  ]) {
    assert.equal(readPending(JSON.stringify(data), value.id), null)
  }
  assert.equal(readPending("{", value.id), null)
})
test("turn output validates public references and never returns internal fields", () => {
  const v = {
    revision: 1,
    replayed: true,
    result: {
      reply: "<img src=x onerror=alert(1)>",
      productIds: ["p1"],
      citations: [],
      receipt: "private",
      nextState: "private",
      usage: {},
      traceId: "t1",
    },
  }
  assert.deepEqual(projectTurn(v), {
    revision: 1,
    replayed: true,
    reply: v.result.reply,
    productIds: ["p1"],
    citations: [],
  })
  assert.throws(() => projectTurn({ ...v, result: { ...v.result, productIds: ["javascript:alert(1)"] } }))
})
test("presentation projection drops private extras and rejects invented prices/links", () => {
  const v = {
    cards: [
      {
        productId: "p1",
        title: "Áo",
        demo: true,
        capability: "private",
        quotes: [
          {
            variantId: "v1",
            amount: null,
            currency: "VND",
            quantity: 2,
            availability: "unknown",
            observedAt: "2026-10-13T00:00:00Z",
            receipt: "private",
          },
        ],
      },
    ],
    sources: [],
    missingProducts: 0,
    missingSources: 0,
    truncated: false,
  }
  const projected = projectPresentation(v, ["p1"], [])
  assert.equal(projected.cards[0].quotes[0].amount, null)
  assert.equal(JSON.stringify(projected).includes("private"), false)
  assert.throws(() => projectPresentation(v, [], []))
  assert.throws(() =>
    projectPresentation(
      { ...v, cards: [{ ...v.cards[0], quotes: [{ ...v.cards[0].quotes[0], amount: "model says 20" }] }] },
      ["p1"],
      [],
    ),
  )
})
