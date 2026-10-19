# P04-T1-S2 — Medusa catalog/commerce adapters

> **For agentic workers:** Use superpowers:executing-plans and test-driven-development inline. Preserve the dirty checkout; no subagents, reset, commit/push or automatic S3.

**Goal:** Implement read-only CatalogProvider/CommerceProvider backed by Medusa2.19 and prove scope, prices, inventory and budget behavior on a fresh test DB.

**Architecture:** MedusaCatalog and MedusaCommerce share a reader that verifies region/currency/active channel, pages published product IDs, resolves product_sales_channel links within each page, then queries eligible priced products and uses QueryContext for calculated prices. Catalog filters normalized text and attributes at variant level over bounded pages. Commerce rechecks parent status/channel for requested variants then uses official getVariantAvailability and exact decimal multiplication. No module models, routes or migrations change.

**Tech Stack:** existing pnpm10.11.1/Corepack, Node24.19, Medusa/framework/test-utils2.19, PostgreSQL local, Jest/SWC. No dependency changes.

**Spec:** [P04](../../implementation/phases/04-integration.md), [semantics](../../implementation/business-semantics.md), [S1 session/approved S2](../../implementation/sessions/2026-10-07-01-p04-t1-s1.md).

## Constraints and design decisions

- User confirmation “tiếp tục các bước tiếp theo” authorizes S2; stop with a new session roadmap/prompt after this batch.
- Dev `_clean` stays unseeded. Fixtures: five marked products, regions/channels/prices/inventory only in safe fresh P04 test DB. No starter seed, backup, dataset import or key/model calls.
- Query published product candidate IDs → product_sales_channel links filtered by page IDs/channel → published eligible priced products. Direct Product.sales_channel_id is unsupported in2.19; see API mapping/evidence. Context validated through region/channel services; publishable-key ownership remains the caller/workflow responsibility for P04-T2.
- `QueryContext({region_id,currency_code,quantity})` computes price; never divide by100. Prefer raw_calculated_amount using Medusa BigNumber.toFixed; enforce AmountSchema(max12 whole/4decimal), no rounding. Quote amount is requested total via multiplyAmount. Missing price remains null; inclusive-tax prices remain null until an explicit ex-tax calculation exists, since current contract excludes tax.
- Inventory official helper subtracts reservations, applies required_quantity and channel locations. Unmanaged/missing inventory is unknown; backorder below stock requirement is unknown (not an in-stock promise); sufficient tracked stock available; other tracked shortages unavailable. Quote does not reserve stock or guarantee checkout.
- Attributes from explicit product metadata `ai_attributes` plus variant options. Filter all requested attributes on the same variant; product facts include only eligible variants and common values (conflicting option values null). Unknown attributes never guessed from prose. Titles/text normalized accent-insensitively. Unknown price excluded only when budget present.
- Bounded search: pages50, at most200 published candidate products globally before channel filtering, plus1candidate probe; stop when limit satisfied. If more candidates remain after exhausting200 and result limit not met, raise budget_exceeded rather than report false empty/complete results. IDs max20. More than20 eligible variants per fact fails contract validation; do not silently invent complete coverage.
- Product/variant evidence distinct sourceIds, content hash versions, observedAt, demo derived from marker `ai_source="ai-smoke-fixture"`; arbitrary metadata not copied. Read errors sanitized AiError; no raw DB error body.

## Files/interfaces

- Create `apps/backend/src/lib/ai/adapters/medusa-common.ts`: MedusaReader(container), verifyContext, products page, variants parents, provenance/money/mapping helpers.
- Create `medusa-catalog.ts`: MedusaCatalog implements search/getProducts contracts.
- Create `medusa-commerce.ts`: MedusaCommerce implements quote contract.
- Create `__tests__/medusa-mapping.unit.spec.ts` for decimal/provenance/variant mapping edge cases.
- Create `__tests__/medusa-reader.unit.spec.ts` for pagination caps, sanitized errors and contract boundaries (characterization tests, not observed RED for all7).
- Create `integration-tests/ai-pipeline/adapter-fixtures.ts`, `adapters.spec.ts` for real DB tests. Fixtures test-only, guarded at entry, no public seed command yet.
- Modify safety allowlist and unit runner tests to admit only `adapters` once suite exists.
- Create source mapping doc/evidence/session; update progress/README/setup/ROADMAP.

## Steps and verification

- [x] Read official installed sources: Store products route/pricing-context, pricing module calculation/types, getVariantAvailability, createProducts/createProductVariants/createInventoryLevels workflows. Record paths and semantics in API mapping doc.
- [x] Write RED mapping tests and integration tests before adapters; run focused tests. Example raw USD12.34 quoted at quantity3 must equal37.02; VND250000 at quantity2 must equal500000; unknown price null. Test variant options M/red + L/blue must not match M/blue.
- [x] Implement common reader and adapters using module services/query/helpers; run focused GREEN and TypeScript. Sanitize errors with AiError, retain known error codes.
- [x] Allowlist adapters mode with runner regression. Fixture helper creates/reuses only marked records in allocated test DB, returns manifest; verify second invocation does not duplicate records. Five products cover multi-variant, unknown/zero price, foreign channel and draft; inventory in linked and foreign locations, region-specific and quantity-tier prices. No dev fixture entry point.
- [x] Run `rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- adapters`, save actual RED/GREEN logs and DB name; check cleanup. Integration cases include status/channel/get/quote, region/currency, quantity pricing, operator lt/lte, budget unit/total, unknown data, variants, stock/reservations/required quantities, disabled/deleted/updated data and result limit/order.
- [x] Full AI unit, foundation suite, backend lint/typecheck, read-only dev7counts0; no build needed for library/test-only change. Save source hashes and exact exit/result ledger.
- [x] Self-review requirements/evidence, update batch session/next prompt/progress. Stop before S3/Product-agent acceptance, live/UI, LangGraph/Qdrant or data ingestion.

Completion07/10: [evidence](../../evidence/2026-10-07-P04-T1-S2.md), [mapping](../../implementation/medusa-adapter-mapping.md), [session](../../implementation/sessions/2026-10-07-03-p04-t1-s2.md). Checkbox scope is S2 only; S3/AG/live remain pending.

## Next batch

P04-T1-S3 / AG-01 engineering: direct Product search/compare/quote/unknown/failures using these adapters, typed handoff/traces and deterministic provider; smoke manifest separate test/demo DB. No provider-live claim without local key and10–20dev case review. Public demo fixture dry-run/apply script belongs a separately verified demo target, not this S2 test-only helper.
