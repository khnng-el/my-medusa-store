# P04-T1-S3 / AG-01 engineering — Product qua Medusa

> **For agentic workers:** Use executing-plans and TDD inline. User đã xác nhận S3; giữ checkout dirty hiện tại, không reset/commit/push/subagents hoặc tự chuyển PL-03.

**Goal:** Kiểm chứng Product flow dùng MedusaCatalog/Commerce thật qua Coordinator/handoff/Advisor/validator với scripted provider.

**Architecture:** createMedusaContext(container, runtime) cấp adapters đọc Medusa; runtime tự cung cấp provider/knowledge/state/sales/budget/telemetry. runMultiAgent hiện có điều hướng và kiểm tra handoff. Suite product trên fresh guarded DB tái dùng fixtures S2; test provider chỉ thay external model boundary, không thay database/tools/agent logic. Trace evidence tách khỏi runtime logging.

**Tech Stack:** Corepack pnpm10.11.1, Node24.19.0, Medusa2.19.0, Jest/SWC/PostgreSQL. Không dependencies/migrations/models/routes/UI.

**Spec:** [S2 session và S3 được xác nhận](../../implementation/sessions/2026-10-07-03-p04-t1-s2.md), [mapping](../../implementation/medusa-adapter-mapping.md), [semantics](../../implementation/business-semantics.md).

## Constraints

- Dev medusa_ai_dev_20261005_clean không seed; fixture chỉ DB test mới được safe runner cấp. Không public seed/demo import.
- Chỉ engineering gate. Không key/model network/UI/Qdrant/LangGraph. Không đo model quality từ scripted output.
- Provider lấy variant IDs từ tool output, không đưa IDs bí mật cho model trước catalog. Quote quantity/budget không tự đổi. Catalog_get chỉ compare ID-only không bypass filters.
- Trace artifact có envelope traceId và handoff task/parent correlation; event không chứa prompt/arguments/raw errors. Evidence facts/quotes là dữ liệu fixture tổng hợp riêng.
- Validator kiểm tra structured IDs/quote/budget/citations, chưa chứng minh mọi claim trong reply tự do. Stock có thể đổi giữa đọc và checkout; không reserve/đặt hàng.

## Files và interfaces

- Create src/lib/ai/adapters/medusa-context.ts: `createMedusaContext(container: MedusaContainer, runtime: Omit<RunContext, "catalog" | "commerce">): RunContext`, dùng MedusaCatalog/Commerce; không chọn provider hay knowledge mặc định.
- Create integration-tests/ai-pipeline/product-flow-helpers.ts: scripted provider/response/trace evidence utilities chỉ cho tests.
- Create integration-tests/ai-pipeline/product.spec.ts: full B1 Product-branch acceptance + direct Product observation. Dùng adapter-fixtures.ts S2.
- Modify ai-pipeline-safety.cjs và pipeline-runner.unit.spec.ts: allowlist `product` đúng một suite, arbitrary flags vẫn từ chối.
- Create evidence/session, update progress/setup/README/ROADMAP/checkpoints và trạng thái historical S2.

## Tasks/checks

- [x] Baseline230unit; hash S2 source để bảo vệ adapters/guard/core. Giữ branch feat/p00-foundation, không sao chép checkout chưa commit sang worktree.
- [x] Viết test allowlist trước, chạy RED:

```ts
expect(selectPipelineSuite(["product"])).toBe("integration-tests/ai-pipeline/product.spec.ts")
expect(() => selectPipelineSuite(["product", "--runTestsByPath"])).toThrow("AI_TEST_MODE_INVALID")
```

- [x] Viết suite product + helper với literal expected amounts/IDs từ manifest và lỗi cụ thể; đăng ký suite khi đã tồn tại. Chạy DB suite RED thiếu context factory rồi implement factory minimal:

```ts
return { ...runtime, catalog: new MedusaCatalog(container), commerce: new MedusaCommerce(container) }
```

- [x] Chạy GREEN `rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- product`. Quan sát DB context/metadata/trace failures rồi sửa production chỉ khi có test tái hiện, không đổi assertions để che sai giá hoặc scope.
- [x] Acceptance: search same-variant; compare ID-only; VND/USD/KWD/tier quantities; budget unit/total lt/lte; unknown/null/zero/unavailable; empty and foreign/draft IDs; multi-turn quantity/budget; unobserved variants/filter relaxation/duplicate calls; budget exhaustion; sanitized upstream; provider auth failure; forged Advisor product IDs; Coordinator currency clarification. Check model/tool counts và version/parent-linked handoff.
- [x] Full unit/typecheck/lint; adapters21 regression và foundation4 khi suite/allowlist mới ổn định. Node syntax, dev7counts0 và exact generated DB/template cleanup audit. Không chạy P03 HTTP/build nếu không sửa core/API.
- [x] Trích actual synthetic evidence/trace records từ raw GREEN log ra JSONL; lưu exit ledger/source hashes. Self-review spec, docs links và whitespace. Mark S3/AG-01 engineering chỉ khi checks thực tế đạt, giữ live pending.
- [x] Ghi session việc đã làm/giới hạn/next prompt và dừng trước PL-03/04.

## Definition of Done và bước tiếp

Completion07/10: [evidence](../../evidence/2026-10-07-P04-T1-S3.md), [đợt04](../../implementation/sessions/2026-10-07-04-p04-t1-s3.md). Public demo fixture script thuộc P04-T1 còn pending, không nằm trong S3 engineering DoD.

Full Product branch chạy qua Medusa thật, structured boundary acceptance và raw logs/audits/docs đạt; dev vẫn trống. Đây là AG-01 engineering acceptance trên fixtures, không authentication/API/browser/deployment/provider-live acceptance.

Tiếp theo PL-03 ingestion/Qdrant, sau đó PL-04 retrieval benchmark; live Product10–20cases khi key có. Mỗi batch tiếp cần xác nhận theo yêu cầu07/10.
