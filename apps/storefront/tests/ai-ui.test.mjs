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
    steps: [],
    usage: null,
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
test("cards keep a slug link, an http(s) image and short size labels; anything else fails closed", () => {
  const card = {
    productId: "p1",
    title: "Áo sơ mi nam",
    demo: false,
    handle: "p-fpi017172",
    thumbnail: "http://localhost:9000/static/catalog/17172.jpg",
    quotes: [
      { variantId: "v1", label: "M", amount: "24.08", currency: "USD", quantity: 1, availability: "available", observedAt: "2026-10-24T00:00:00Z" },
    ],
  }
  const v = { cards: [card], sources: [], missingProducts: 0, missingSources: 0, truncated: false }
  const shown = projectPresentation(v, ["p1"], []).cards[0]
  assert.equal(shown.handle, "p-fpi017172")
  assert.equal(shown.thumbnail, card.thumbnail)
  assert.equal(shown.quotes[0].label, "M")
  const legacy = projectPresentation({ ...v, cards: [{ ...card, handle: undefined, thumbnail: undefined, quotes: [{ ...card.quotes[0], label: undefined }] }] }, ["p1"], []).cards[0]
  assert.deepEqual([legacy.handle, legacy.thumbnail, legacy.quotes[0].label], [null, null, null])
  for (const bad of [
    { handle: "../admin" },
    { handle: "Ao So Mi" },
    { thumbnail: "javascript:alert(1)" },
    { thumbnail: "data:image/png;base64,AAAA" },
    { thumbnail: "not a url" },
    { quotes: [{ ...card.quotes[0], label: "x".repeat(41) }] },
    { quotes: [{ ...card.quotes[0], label: "  " }] },
  ]) {
    assert.throws(() => projectPresentation({ ...v, cards: [{ ...card, ...bad }] }, ["p1"], []))
  }
})
test("product replies are summarised from the server's fixed format; anything else is left as is", async () => {
  const { summarizeReply } = await import("../src/lib/ai-ui/reply.ts")
  const reply = "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n" + [
    "1. Áo sơ mi nam Highlander caro xanh trắng\nThuộc tính từ nguồn: brand: HIGHLANDER; category: quần áo; color: xanh dương; size: M\nBáo giá: 6.25 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn",
    "2. Đầm mẫu (dữ liệu demo)\nThuộc tính: chưa có dữ liệu\nGiá: chưa có dữ liệu\nTồn kho: không đủ số lượng theo dữ liệu nguồn",
    "Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
    "Thông tin từ nguồn chính sách demo:\nĐổi trả trong 14 ngày.",
  ].join("\n\n")
  const summary = summarizeReply(reply)
  assert.deepEqual(summary.items, [
    { title: "Áo sơ mi nam Highlander caro xanh trắng", price: "6.25 USD", size: "M", stock: "in" },
    { title: "Đầm mẫu", price: null, size: null, stock: "out" },
  ])
  assert.equal(summary.compare, false)
  assert.equal(summary.lead, null)
  assert.ok(summary.note)
  assert.equal(summary.rest, "Thông tin từ nguồn chính sách demo:\nĐổi trả trong 14 ngày.")
  for (const other of ["Chưa tìm thấy lựa chọn có báo giá đáp ứng điều kiện hiện tại.", "Bạn cần tìm sản phẩm gì?",
    "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n<img src=x>"]) {
    assert.equal(summarizeReply(other), null)
  }
})
test("cards accept verified match labels and quick replies follow the reply kind", async () => {
  const { quickReplies, NO_MATCH } = await import("../src/lib/ai-ui/reply.ts")
  const card = { productId: "p1", title: "Áo", demo: false, matches: ["nam", "áo sơ mi", "size M"], quotes: [] }
  const v = { cards: [card], sources: [], missingProducts: 0, missingSources: 0, truncated: false }
  assert.deepEqual(projectPresentation(v, ["p1"], []).cards[0].matches, ["nam", "áo sơ mi", "size M"])
  assert.deepEqual(projectPresentation({ ...v, cards: [{ ...card, matches: undefined }] }, ["p1"], []).cards[0].matches, [])
  for (const bad of [["x".repeat(41)], [""], Array(7).fill("a"), "nam", [1]]) {
    assert.throws(() => projectPresentation({ ...v, cards: [{ ...card, matches: bad }] }, ["p1"], []))
  }
  assert.deepEqual(quickReplies(NO_MATCH + " Bạn có thể nới điều kiện."), ["Bỏ điều kiện màu", "Bỏ giới hạn giá", "Bỏ điều kiện size"])
  const two = "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. A\nBáo giá: 1 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ\n\n2. B\nTồn kho: đủ"
  assert.deepEqual(quickReplies(two), ["So sánh cái 1 và 2", "Có mẫu nào rẻ hơn không?", "Mẫu tương tự cái 1", "Phối đồ với cái 1"])
  assert.deepEqual(quickReplies("Thông tin từ nguồn chính sách demo:\nĐổi trả trong 14 ngày."), [])
})
test("size advice and asking back get their own quick replies; advice before a list stays a lead line", async () => {
  const { quickReplies, summarizeReply, ASK_BACK, NOT_SOLD, NO_MATCH } = await import("../src/lib/ai-ui/reply.ts")
  assert.deepEqual(quickReplies(ASK_BACK + ": áo, quần?"), ["Áo nữ", "Váy & đầm nữ", "Áo nam", "Quần nam"])
  assert.deepEqual(quickReplies(NOT_SOLD + " giày dép. Mình có thể tư vấn áo, quần."), ["Áo nữ", "Váy & đầm nữ", "Áo nam", "Quần nam"])
  assert.deepEqual(quickReplies("Đã quy đổi 500.000 đ ≈ 20.00 USD.\n\n" + NO_MATCH), ["Bỏ điều kiện màu", "Bỏ giới hạn giá", "Bỏ điều kiện size"])
  // With the searched conditions, only the buttons that apply; also when the search found nothing at all.
  const { INSUFFICIENT } = await import("../src/lib/ai-ui/reply.ts")
  assert.deepEqual(quickReplies("Đang tìm: áo sơ mi nữ; họa tiết kẻ caro; size M hoặc L; dưới 10 USD.\n\n" + INSUFFICIENT + " Bạn có thể..."),
    ["Bỏ điều kiện size", "Bỏ điều kiện họa tiết", "Bỏ giới hạn giá"])
  assert.deepEqual(quickReplies("Đang tìm: đầm; màu đỏ.\n\n" + NO_MATCH), ["Bỏ điều kiện màu"])
  assert.deepEqual(quickReplies("Đang tìm: đầm.\n\n" + NO_MATCH), [])
  const advice = "Với cao 170 cm và nặng 65 kg, size gợi ý theo bảng size tham khảo của cửa hàng là nam: áo/đầm size M. Bạn muốn xem loại nào: áo, quần hay váy & đầm?"
  assert.deepEqual(quickReplies(advice), ["Áo nam cao 170 cm nặng 65 kg", "Quần nam cao 170 cm nặng 65 kg",
    "Áo nữ cao 170 cm nặng 65 kg", "Váy & đầm nữ cao 170 cm nặng 65 kg"])
  const withList = "Với nặng 65 kg, size gợi ý theo bảng size tham khảo của cửa hàng là nam: quần/chân váy size 30 (có thể chênh tùy dáng sản phẩm).\n\n" +
    "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Quần jeans nam\nBáo giá: 6.88 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn"
  const summary = summarizeReply(withList)
  assert.ok(summary.lead.startsWith("Với nặng 65 kg"))
  assert.equal(summary.items.length, 1)
  assert.deepEqual(quickReplies(withList), ["Có mẫu nào rẻ hơn không?", "Mẫu tương tự cái 1", "Phối đồ với cái 1"])
  // Several server paragraphs before a comparison all become the lead.
  const compared = "Đã quy đổi 500.000 đ ≈ 20.00 USD.\n\nSo sánh nhanh: Cái 1 rẻ hơn cái 2 3 USD.\n\nSo sánh từ nguồn sản phẩm:\n" +
    "1. Áo A\nBáo giá: 5 USD (tổng cho 1 sản phẩm)\n\n2. Áo B\nBáo giá: 8 USD (tổng cho 1 sản phẩm)"
  const both = summarizeReply(compared)
  assert.equal(both.compare, true)
  assert.equal(both.items.length, 2)
  assert.equal(both.lead, "Đã quy đổi 500.000 đ ≈ 20.00 USD.\n\nSo sánh nhanh: Cái 1 rẻ hơn cái 2 3 USD.")
})
test("turn steps use a fixed vocabulary and whole milliseconds; older turns without steps still load", () => {
  const step = (over = {}) => ({ agent: "coordinator", kind: "model", name: null, ms: 6543, status: "ok", ...over })
  const turn = (result) => ({ revision: 1, replayed: false, result: { reply: "ok", productIds: [], citations: [], ...result } })
  const shown = projectTurn(turn({ steps: [step(), step({ agent: "product", kind: "tool", name: "catalog_search", ms: 120 }),
    step({ agent: "medusa", kind: "verify", ms: 40 })], usage: { modelCalls: 1, toolCalls: 2, totalMs: 7012.4, retries: 0 } }))
  assert.equal(shown.steps.length, 3)
  assert.deepEqual(shown.usage, { modelCalls: 1, toolCalls: 2, totalMs: 7012 })
  assert.deepEqual(projectTurn(turn({})).steps, [])
  assert.equal(projectTurn(turn({})).usage, null)
  for (const bad of [step({ agent: "hacker" }), step({ kind: "html" }), step({ ms: 1.5 }), step({ ms: -1 }),
    step({ name: "<img src=x>" }), step({ status: "maybe" })]) {
    assert.throws(() => projectTurn(turn({ steps: [bad] })))
  }
  assert.throws(() => projectTurn(turn({ steps: Array(25).fill(step()) })))
})
test("a pending turn may carry the product asked about, with a safe id only", () => {
  const base = { marker: "aic_1", requestId: "r1", expectedRevision: 0, message: "Mẫu này còn size nào?" }
  assert.deepEqual(readPending(JSON.stringify({ ...base, focusProductId: "prod_01ABC" }), "aic_1"), { ...base, focusProductId: "prod_01ABC" })
  assert.deepEqual(readPending(JSON.stringify(base), "aic_1"), base)
  for (const bad of ["../x", "", "a b", 7]) {
    assert.equal(readPending(JSON.stringify({ ...base, focusProductId: bad }), "aic_1"), null)
  }
  assert.equal(readPending(JSON.stringify({ ...base, extra: 1 }), "aic_1"), null)
})
test("prices in USD get an approximate VND amount at the demo rate", async () => {
  const { approxVnd, approxVndOf } = await import("../src/lib/util/vnd.ts")
  assert.equal(approxVnd(20, "usd"), "≈ 500.000 đ")
  assert.equal(approxVnd("19.99", "USD"), "≈ 500.000 đ") // rounded to 1.000 đ
  assert.equal(approxVnd(1.2, "USD"), "≈ 30.000 đ")
  assert.equal(approxVnd(120, "USD"), "≈ 3.000.000 đ")
  assert.equal(approxVnd(20, "EUR"), null)
  assert.equal(approxVnd(null, "USD"), null)
  assert.equal(approxVndOf("12.50 USD"), "≈ 313.000 đ")
  assert.equal(approxVndOf("chưa có giá"), null)
})
