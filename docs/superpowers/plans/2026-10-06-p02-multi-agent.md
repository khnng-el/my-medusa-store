# P02 Multi-agent Implementation Plan

> **For agentic workers:** Dùng superpowers:executing-plans và test-driven-development, thực hiện trực tiếp trong nhánh hiện tại. Không tự gọi subagent hoặc chuyển checkout làm mất các file P00/P01 chưa commit.

**Execution status:** P02-T1/T2/T3 offline verified, 11 suites/96 tests, backend/runner typecheck/lint/build và B0/B1 smoke PASS. Live pilot/human acceptance pending; xem evidence/progress. Không commit/push.

**Goal:** Triển khai Coordinator/Product/Advisor và runner B1 dùng cùng contracts, fixtures và ceilings với B0.

**Architecture:** Coordinator sinh JSON patch cho điều kiện và chọn branch. Product dùng tối đa hai lượt model để chọn catalog/quote tools; dispatcher giữ scope và query đã duyệt. Advisor không có tool, chỉ nhận facts/quotes và trả AssistantAnswer được kiểm tra lại. Support thuộc P03.

**Tech Stack:** Medusa 2.19.0, TypeScript, Zod qua framework, Jest/SWC, native fetch, Corepack pnpm 10.11.1; không thêm dependency.

**Spec:** `docs/implementation/phases/02-multi-agent.md`, `docs/implementation/architecture.md`.

## Global constraints và quyết định 06/10/2026

- Người dùng yêu cầu tiếp tục phần tiếp theo, API key cài sau. Cho phép triển khai/kiểm chứng offline P02; P01/P02 provider-live và acceptance chất lượng vẫn pending. Quyết định này thay cổng dừng vì thiếu key ở tài liệu cũ.
- Không seed catalog, tải dataset, sửa DB hoặc nâng ceilings: 4 model attempts, 6 tools, 1 retry, 20 giây toàn lượt. Retry chiếm model attempt và có thể khiến không đủ budget cho Advisor; fail an toàn thay vì tăng giới hạn.
- B0 giữ nguyên hành vi. B1 giữ cùng adapters/tools và SalesContext server. Product không được nới query do Coordinator chốt hoặc gọi knowledge. Coordinator/Advisor không được gọi tools.
- Conditions patch thay đúng field, attributes merge theo key (null xóa key), null maxBudget xóa budget; reset chỉ qua JSON field rõ. Assistant history không được dùng làm điều kiện của khách. Schema không chứng minh patch hiểu đúng ý: cần pilot ngữ nghĩa sau.
- Product chạy tối đa 2 tool rounds, không thêm lượt model để báo đã xong; giao facts/quotes thực tế cho Advisor. Coordinator và Product là các quyết định model riêng, không phải search deterministic được đổi tên.
- Policy trả thông báo Support pending. Combined vẫn xử lý sản phẩm, kèm thông báo phần policy pending; không có citation giả. B1 giai đoạn này là cấu hình ba agent, chưa phải hệ bốn agent cuối cùng.
- Không commit/push tự động các file dirty từ các lượt trước. Evidence phải tách unit/scripted offline, provider-live và E2E.

## P02-T1 — Routing và state patch

**Files:** `src/lib/ai/agents/coordinator.ts`, `agent-contracts.ts`, `agent-model.ts`, `prompts/coordinator.ts`, `__tests__/routing.unit.spec.ts` và test utilities.

**Interface:** `coordinate(message: string, context: RunContext): Promise<CoordinatorPlan>`; plan có branch, conditions, quantity, policyQuery và clarification. JSON model nhận query patch, được merge thành ProductQuery đã validate; state đầu vào không mutate.

- [x] RED: greeting/missing-currency clarify, search/compare/policy/combined, merge màu mới giữ budget cũ, xóa filter/reset, malformed JSON/tool permission/currency mismatch, assistant text không trở thành trusted conditions.
- [x] GREEN: strict schema/branch requirements, bounded JSON, prompt có schema và chỉ trusted state + user turns; mismatch chuyển clarify không tự đổi tỷ giá.
- [x] Chạy routing tests + typecheck; lưu `docs/evidence/2026-10-06-P02-T1.md`, progress và báo cáo chat.

Ví dụ kiểm chứng patch thực tế:

```ts
expect(plan.conditions).toEqual({
  terms: ["áo thun"], attributes: { color: ["đen"], material: ["cotton"] },
  maxBudget: { amount: "30.00", currency: "USD" }, productIds: [], limit: 5,
})
```

## P02-T2 — Product và Advisor

**Files:** `agents/product.ts`, `agents/advisor.ts`, `prompts/{product,advisor}.ts`, `__tests__/{product-agent,advisor}.unit.spec.ts`.

**Interfaces:** `runProductTask(plan, context): Promise<ProductTaskResult>` gồm facts/quotes thực tế, không model-generated IDs. `advise(message, evidence, conditions, context): Promise<AssistantAnswer>`.

- [x] RED: catalog rồi quote thật trong fixture; scope truyền từ context; quote forged ID, query nới budget/filter, knowledge/shell tool, duplicate call, lỗi tool/timeout, empty candidates, unknown price/stock, Advisor fabricated IDs/citations/tool call.
- [x] GREEN: Product allowlist catalog/commerce, tối đa hai tool rounds và budget chung; schema validate trước adapter. Advisor nhận evidence như user data, không system instruction; validateChatResult với conditions/quotes.
- [x] GREEN toàn suite + typecheck/lint; lưu `docs/evidence/2026-10-06-P02-T2.md`, progress và báo cáo chat.

Ví dụ bất biến:

```ts
await expect(runProductTask(plan, relaxedContext)).rejects.toMatchObject({ code: "invalid_input" })
await expect(advise("Tìm áo", evidence, query, forgedContext)).rejects.toMatchObject({ code: "invalid_output" })
```

## P02-T3 — Orchestration, trace và runner B1

**Files:** `orchestrator.ts`, `contracts.ts`, `telemetry.ts`, `evaluation-runner.ts`, `__tests__/{orchestrator,evaluation-runner}.unit.spec.ts`, `ai-evals/README.md`.

**Interface:** `runMultiAgent(message: string, context: RunContext): Promise<ChatResult>` chỉ B1; `runScenario(item, makeProvider, configurationId = "B0")` chọn cùng application entry. Runner thêm `--configuration B0|B1`; B0 mặc định.

- [x] RED: search thành công 4model/2tools, clarify/policy không tools, combined pending policy, history12, không mutate khi failure, ceiling/retry/deadline/bad JSON; trace role/prompt/config/branch không chứa raw text/secrets.
- [x] GREEN: bounded state machine; trace allowlisted fields, validation final; không thêm model lượt thứ5. Runner snapshots/hash từng prompt/config, B1 dùng manifest riêng để không ghi đè evidence B0.
- [x] Chạy unit, backend/runner typecheck, backend lint/build, validate cả configs và offline smoke B0/B1. Không chạy held-out/provider-live.
- [x] Lưu raw logs/artifacts, `docs/evidence/2026-10-06-P02-T3.md`, cập nhật architecture/progress/checkpoints/runbook và báo cáo task.

## Kiểm chứng thực thi

Từ `apps/backend`, dùng các command sau theo thứ tự RED → GREEN → checks:

```bash
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/routing.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/product-agent.unit.spec.ts src/lib/ai/__tests__/advisor.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__
rtk corepack pnpm exec tsc --noEmit
rtk corepack pnpm exec tsc --noEmit --project ../../ai-evals/tsconfig.json
rtk corepack pnpm run lint
rtk corepack pnpm run build
rtk corepack pnpm run ai:eval -- --validate --configuration B1
rtk corepack pnpm run ai:smoke -- --offline --configuration B1
```

Live pilot/human review để sau khi key local được cấu hình; không yêu cầu người dùng duyệt lại để hoàn thành phần offline đã cho phép.
