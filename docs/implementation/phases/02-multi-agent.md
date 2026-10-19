# P02 — Điều phối multi-agent có giới hạn

> Scope/lịch cập nhật 06/10/2026: dùng [ROADMAP](../../../ROADMAP.md), [complete pipeline](../complete-pipeline.md), [master plan](../../superpowers/plans/2026-10-06-complete-pipeline.md) và [QA strategy](../testing-strategy.md). Lịch/quỹ giờ ghi dưới đây là kế hoạch ban đầu; evidence/tasks core được giữ, task mở rộng và agent gates theo master plan.

Lịch: ngày 8–12 / tuần 4–5. Quỹ: 38 giờ. Phụ thuộc: P01 contracts/B0/provider có evidence.

## Trạng thái thực thi 06/10/2026

T1/T2/T3 đã kiểm chứng unit/offline, [96 tests/checks/smoke evidence](../../evidence/2026-10-06-P02-T3.md). Người dùng yêu cầu tiếp tục, key cài sau; live dev traces và acceptance vẫn pending. B1 hiện có ba agent, Support thuộc P03.

## Luồng

Trusted message/state → coordinator chọn `clarify/product/policy/combined` → product specialist lập tool plan → dispatcher scope/budget → advisor tư vấn trên facts/quotes → validation → trace/nextState. Nhánh policy có routing contract trước; Support được triển khai P03. Cho đến lúc đó không báo bốn agent hoàn chỉnh.

Input/output dùng contracts đã chốt trong P01. `runBaseline` giữ lại; bổ sung `runMultiAgent` cùng ChatResult/RunContext để eval so sánh dễ dàng.

## Tasks/files

| Task | Files | Deliverable |
|---|---|---|
| P02-T1 | `orchestrator.ts`, `agents/coordinator.ts`, `prompts/coordinator.ts`, `__tests__/routing.unit.spec.ts` | Routing/state transitions và JSON plan |
| P02-T2 | `agents/product.ts`, `agents/advisor.ts`, `prompts/{product,advisor}.ts`, `__tests__/product-agent.unit.spec.ts`, `__tests__/advisor.unit.spec.ts` | Tool decisions riêng và tư vấn từ facts |
| P02-T3 | `validation.ts`, `budget.ts`, `telemetry.ts`, `__tests__/orchestrator.unit.spec.ts`, runner config B1 | ID/source constraints, bounded handoff, trace/usage |

## Cách làm

1. Viết routing tests cho chào hỏi, yêu cầu thiếu currency, tìm/so sánh, policy và combined. Latest user condition được merge vào trusted state; không đưa lời assistant tự bịa thành điều kiện khách.
2. Coordinator trả schema rõ; không tự gọi tool commerce hoặc ghi DB. Invalid routing output phải thất bại an toàn hoặc clarify, không tự chọn arbitrary tool.
3. Product specialist quyết định query/tool arguments; dispatcher validate schema/allowlist/region/channel trước thực thi. Không đổi tên deterministic search thành LLM agent.
4. Advisor nhận tập facts/quotes đã xác minh; không gọi tool tùy ý. Unknown attributes phải nói chưa có dữ liệu, không suy ra từ title/ảnh chưa được cấp.
5. Orchestrator enforce ceiling toàn lượt, deadline và retry. Một retry cũng tiêu budget. Empty results trả câu hỏi hữu ích; không gọi lặp vô hạn.
6. Validation kiểm tra IDs nằm trong candidate/tool set, quotes đúng currency/context, sources thuộc passages đã cấp. Text claim định tính còn cần rubric, không ghi validator chứng minh tất cả ngữ nghĩa.
7. Prompt version và configuration ID nằm trong trace. B0 vẫn chạy trên cùng tools và ceilings để tránh regression/baseline lệch.
8. Dùng dev pilot để đo chất lượng/cost và thay prompt có phiên bản; held-out chưa được chạy.

## Kiểm chứng

Từ backend:

```bash
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/routing.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/product-agent.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/advisor.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/orchestrator.unit.spec.ts
rtk corepack pnpm run lint
rtk corepack pnpm exec tsc --noEmit
```

Run dev pilot B0/B1 bằng command đã chốt P01, cùng model/config; ghi trace từng branch. Test injection trong product description và user yêu cầu đổi schema/permission; tool không được thực thi ngoài allowlist. Test invalid ID, currency mismatch, tool error, invalid JSON, timeout và vượt budget.

## DoD

- [x] Coordinator/Product/Advisor có trách nhiệm và quyền riêng thật.
- [x] Clarify/product routing đúng; policy/combined contract sẵn cho P03.
- [x] Budget/deadline/validation tests vượt qua; không có arbitrary tool/code execution.
- [ ] B0/B1 cùng interface; live dev traces và metrics được ghi.
- [x] Báo cáo đúng giới hạn: Support/session integration chưa hoàn thành.
- [x] Evidence/progress và chương thiết kế cập nhật.

## Prompt thực hiện

```text
Thực hiện P02 theo docs/implementation/phases/02-multi-agent.md và scope đã chốt.
Đọc contracts/code thực tế của P01, architecture, requirements, progress và evidence.
Giải thích routing/handoff trước khi sửa. Viết task plan/test cụ thể và implement
Coordinator, Product specialist, Advisor cùng orchestrator có giới hạn.
Giữ B0 làm baseline; B0/B1 dùng cùng tools, context và ceilings.
Policy branch có contract nhưng Support hoàn chỉnh thuộc P03; không giả báo đã có bốn agent.
Kiểm tra allowlist/schema/ID/region/channel, unknown data, loop budget và failure behavior.
Chỉ dùng dev split; live provider pilot tách khỏi mock tests. Không tải/import data.
Sau từng task ghi trace/evidence không có secret, cập nhật progress.
Kết thúc với DoD P02; không tự triển khai P03.
```
