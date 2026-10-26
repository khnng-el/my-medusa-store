#!/usr/bin/env node
// Live end-to-end evaluation of the demo assistant on the Fashion Product Images catalog (catalog-ui-fpi-v1).
// Sends each conversation through the public chat API exactly like the storefront (publishable key, session capability),
// then reads every returned product back from Medusa and checks it against the case expectations. No model judge.
//
//   node scripts/catalog/eval-ui.mjs --dry-run            # no model calls: checks the stack and the scorer
//   node scripts/catalog/eval-ui.mjs --max-calls 40       # live; stops before the shared ledger grows by more than 40
//   node scripts/catalog/eval-ui.mjs --only shirt-men-check   # one conversation
//
// Needs the demo stack (scripts/catalog/demo-ui.sh up). Reads the demo publishable key and channel from
// data/catalog/demo-ui/secrets.env without printing them. Report: data/catalog/eval/<version>-<time>.json (git-ignored).
import fs from "node:fs"
import path from "node:path"
import crypto from "node:crypto"

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..")
const BACKEND = "http://localhost:9000"
const args = process.argv.slice(2)
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback)
const dryRun = args.includes("--dry-run")
const maxCalls = Number(flag("--max-calls", "40"))
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, flag("--cases", "ai-evals/cases/catalog-ui-fpi-v1.json")), "utf8"))
const ledgerFile = path.join(ROOT, "ai-evals/budget/gateway-ledger.jsonl")
const ledger = () => fs.readFileSync(ledgerFile, "utf8").split("\n").filter(Boolean).length

const secrets = Object.fromEntries(
  fs.readFileSync(path.join(ROOT, "data/catalog/demo-ui/secrets.env"), "utf8").split("\n").filter(Boolean)
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
)

async function call(route, { method = "GET", body, capability } = {}) {
  const response = await fetch(BACKEND + route, {
    method,
    signal: AbortSignal.timeout(30000),
    headers: {
      "x-publishable-api-key": secrets.DEMO_KEY,
      "Content-Type": "application/json",
      ...(capability ? { "x-ai-session-capability": capability } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const data = await response.json().catch(() => ({}))
  return { status: response.status, data, capability: response.headers.get("x-ai-session-capability") }
}

const plain = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim()
const colorMatches = (wanted, actual) => {
  const w = plain(wanted), a = plain(actual ?? "")
  return a === w || a.startsWith(w + " ")
}

let region
async function products(ids) {
  if (!ids.length) return []
  const query = new URLSearchParams({ region_id: region.id, limit: "20",
    fields: "id,handle,title,metadata,*categories,*collection,*variants,*variants.options,*variants.options.option,*variants.calculated_price" })
  ids.forEach((id) => query.append("id[]", id))
  const { status, data } = await call(`/store/products?${query}`)
  if (status !== 200) throw new Error(`product lookup failed (${status})`)
  return data.products
}

/** Which expectations a product breaks (empty list = it fits). */
function violations(product, expect) {
  const out = []
  const handles = (product.categories ?? []).map((c) => c.handle)
  if (expect.kinds && !expect.kinds.some((k) => handles.includes(k))) out.push(`kind ${handles.join("/") || "?"}`)
  const audience = product.collection?.handle
  if (expect.audience && audience && audience !== expect.audience && audience !== "unisex") out.push(`audience ${audience}`)
  const color = product.metadata?.ai_attributes?.color
  if (expect.color && !colorMatches(expect.color, color)) out.push(`color ${color ?? "?"}`)
  const sizes = (product.variants ?? []).map((v) => v.options?.find((o) => o.option?.title?.toLowerCase() === "size")?.value)
  if (expect.size && !sizes.includes(expect.size)) out.push(`size ${sizes.join("/")}`)
  // Pattern and sleeve as the agent filters them (vi-traits-v1): a known other value breaks, unknown passes.
  for (const [key, values] of Object.entries(expect.traits ?? {})) {
    const value = product.metadata?.ai_attributes?.[key]
    if (value && !values.includes(value)) out.push(`${key} ${value}`)
  }
  const prices = (product.variants ?? []).map((v) => v.calculated_price?.calculated_amount).filter((p) => typeof p === "number")
  if (expect.maxPrice !== undefined && !(prices.length && Math.min(...prices) <= expect.maxPrice)) out.push(`price ${Math.min(...prices)}`)
  return out
}

const lowest = (p) => Math.min(...(p.variants ?? []).map((v) => v.calculated_price?.calculated_amount).filter((a) => typeof a === "number"))

function score(expect, turn, found, previous) {
  if (!turn.ok) return { pass: false, reason: turn.code }
  if (expect.policy) return { pass: turn.citations.length > 0, reason: turn.citations.length ? "cited" : "no citation" }
  if (expect.askBack) {
    // Asking back in other words also counts: no products and a question.
    const asked = !turn.productIds.length && (turn.reply.startsWith("Bạn muốn tìm đồ cho nam hay nữ") || turn.reply.includes("?"))
    return { pass: asked, reason: asked ? "asked back" : "did not ask back" }
  }
  if (expect.notSold) {
    // The store's range instead of look-alike products (shopping_help.py out_of_scope).
    const told = !turn.productIds.length && turn.reply.startsWith("Cửa hàng hiện chưa bán")
    return { pass: told, reason: told ? "told what the store sells" : "did not say it is not sold" }
  }
  if (expect.advice && !turn.reply.startsWith("Với ")) return { pass: false, reason: "no size advice" }
  if (expect.pick) {
    const wanted = expect.pick.map((i) => previous.ids[i - 1])
    const exact = wanted.every(Boolean) && turn.productIds.length === wanted.length && wanted.every((id) => turn.productIds.includes(id))
    if (!exact && !(expect.allowEmpty && !turn.productIds.length)) return { pass: false, reason: "not the referenced products" }
  }
  if (expect.onlyFocus) {
    const only = turn.productIds.length === 1 && turn.productIds[0] === turn.focusId
    return { pass: only, reason: only ? "the asked product only" : "other products" }
  }
  if (expect.notPick && expect.notPick.some((i) => turn.productIds.includes(previous.ids[i - 1]))) {
    return { pass: false, reason: "repeated the product it should differ from" }
  }
  if (expect.sortedByPrice) {
    const price = new Map(found.map((p) => [p.id, lowest(p)]))
    const shown = turn.productIds.map((id) => price.get(id))
    if (shown.some((p, i) => i > 0 && p < shown[i - 1])) return { pass: false, reason: "not ordered by price" }
  }
  if (expect.cheaper && found.some((p) => !(lowest(p) < Math.min(...previous.prices)))) return { pass: false, reason: "not cheaper" }
  const broken = found.map((p) => ({ title: p.title, broken: violations(p, expect) })).filter((r) => r.broken.length)
  const onlyColor = expect.notOnlyColor && found.length > 0 &&
    found.every((p) => colorMatches(expect.notOnlyColor, p.metadata?.ai_attributes?.color))
  const fitting = found.length - broken.length
  return {
    pass: (found.length > 0 || Boolean(expect.allowEmpty)) && broken.length === 0 && !onlyColor,
    precision: found.length ? fitting / found.length : null,
    reason: !found.length ? (expect.allowEmpty ? "empty (allowed)" : "no products") : onlyColor ? "kept old colour" : broken.length ? "constraint" : "ok",
    broken,
  }
}

async function main() {
  const regions = await call("/store/regions")
  region = regions.data.regions?.find((r) => r.countries?.some((c) => c.iso_2 === "us"))
  if (!region) throw new Error("no region for us")
  const sales = { regionId: region.id, salesChannelId: secrets.DEMO_CHANNEL, currency: region.currency_code.toUpperCase() }
  if (dryRun) {
    // Scorer check on real products, without a chat turn: three dresses must fit "kinds: dam" and fail "kinds: sari".
    const dam = (await call("/store/product-categories?handle=dam&fields=id")).data.product_categories?.[0]
    const { data } = await call(`/store/products?limit=3&fields=id&category_id[]=${dam?.id}&region_id=${region.id}`)
    const sample = await products((data.products ?? []).map((p) => p.id))
    const ok = sample.length === 3 && sample.every((p) => !violations(p, { kinds: ["dam"] }).length && violations(p, { kinds: ["sari"] }).length)
    const turns = spec.conversations.reduce((n, c) => n + c.turns.length, 0)
    console.log(JSON.stringify({ dryRun: true, cases: spec.version, conversations: spec.conversations.length, turns, scorer: ok ? "ok" : "FAILED", ledger: ledger() }))
    process.exit(ok ? 0 : 1)
  }
  const start = ledger(), results = []
  const only = flag("--only")
  for (const conversation of spec.conversations.filter((c) => !only || c.id === only)) {
    if (ledger() - start + conversation.turns.length * 2 > maxCalls) { console.log(`stop: --max-calls ${maxCalls} would be exceeded`); break }
    const session = await call("/store/ai/sessions", { method: "POST", body: { sales } })
    if (session.status !== 200 && session.status !== 201) throw new Error(`session failed (${session.status})`)
    const { id: sessionId, revision: startRevision } = session.data.session
    let revision = startRevision ?? 0
    let previous = { ids: [], prices: [] }
    for (const step of conversation.turns) {
      const before = ledger(), started = Date.now()
      // The product page button sends the product's id; cases name it by handle.
      const focusId = step.focus
        ? (await call(`/store/products?handle=${encodeURIComponent(step.focus)}&fields=id`)).data.products?.[0]?.id
        : undefined
      const r = await call(`/store/ai/sessions/${sessionId}/turns`, { method: "POST", capability: session.capability,
        body: { requestId: crypto.randomUUID(), expectedRevision: revision, message: step.message,
          ...(focusId ? { focusProductId: focusId } : {}) } })
      const ms = Date.now() - started
      const turn = r.status === 200
        ? { ok: true, productIds: r.data.result.productIds, citations: r.data.result.citations, reply: r.data.result.reply, focusId }
        : { ok: false, code: r.data.code ?? `http_${r.status}` }
      if (turn.ok) revision = r.data.revision
      const found = turn.ok ? await products(turn.productIds) : []
      const verdict = score(step.expect, turn, found, previous)
      if (turn.ok && turn.productIds.length) previous = { ids: turn.productIds, prices: found.map(lowest) }
      results.push({ conversation: conversation.id, message: step.message, ms, modelCalls: ledger() - before,
        products: found.map((p) => p.title), ...verdict })
      console.log(`${verdict.pass ? "PASS" : "FAIL"}  ${(ms / 1000).toFixed(1).padStart(5)} s  ${conversation.id}: ${step.message}  [${verdict.reason}]`)
      if (!turn.ok) break
    }
  }
  const ms = results.map((r) => r.ms).sort((a, b) => a - b)
  const pct = (p) => ms[Math.min(ms.length - 1, Math.floor(p * ms.length))]
  const precisions = results.map((r) => r.precision).filter((p) => p !== null && p !== undefined)
  const summary = { cases: spec.version, turns: results.length, passed: results.filter((r) => r.pass).length,
    constraintPrecision: precisions.length ? Number((precisions.reduce((a, b) => a + b, 0) / precisions.length).toFixed(3)) : null,
    latencyMs: { p50: pct(0.5), p95: pct(0.95) }, modelCalls: ledger() - start }
  const out = path.join(ROOT, "data/catalog/eval")
  fs.mkdirSync(out, { recursive: true })
  const file = path.join(out, `${spec.version}-${new Date().toISOString().replace(/[:.]/g, "")}.json`)
  fs.writeFileSync(file, JSON.stringify({ summary, results }, null, 2))
  console.log(JSON.stringify(summary))
  console.log(`report: ${path.relative(ROOT, file)}`)
}

main().catch((error) => { console.error(`eval-ui: ${error.message}`); process.exit(1) })
