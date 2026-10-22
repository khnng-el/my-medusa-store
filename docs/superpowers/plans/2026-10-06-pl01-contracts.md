# PL-01 semantics và handoff implementation plan

> **For agentic workers:** Use superpowers:executing-plans trong chat này, từng task với TDD. Không gọi subagent, commit/push hoặc seed DB dev.

**Goal:** Giữ đúng ngân sách/số lượng qua nhiều lượt và kiểm tra dữ kiện khi chuyển giữa bốn roles.

**Architecture:** Giữ executor TypeScript hiện tại. `ProductQuery.quantity` lưu số lượng; `maxBudget.operator`/`scope` biểu diễn điều kiện. Legacy fields giữ unit/lte/quantity1. Envelope được server tạo và parse tại dispatch/merge, không để LLM cấp role/context/quyền.

**Tech Stack:** Medusa 2.19, Zod, TypeScript, BigInt money, pnpm10.11.1, Jest, PostgreSQL module tests.

**Spec:** [business semantics](../../implementation/business-semantics.md), [cards](../../implementation/agent-cards.md), [master plan](2026-10-06-complete-pipeline.md).

## Constraints và quyết định

- `commerce-semantics-v2`: operator `lt|lte`, scope `unit|total`; thiếu field legacy là unit/lte. Total phải có quantity explicit1..100. Total là một candidate variant ×quantity, không cộng nhiều cards thành giỏ hàng.
- Coordinator output quantity null nghĩa giữ trước đó; numeric đổi explicit; reset mặc định1. Quantity chỉ nằm trong conditions để không có hai nguồn state xung đột. Clarification có quantity nhưng chưa có sản phẩm lưu query rỗng, không dispatch unbounded search.
- Exact tiền qua BigInt; so quote.total với budget.total hoặc budget.unit×quantity. Không chia/round bằng float. Null amount không đáp ứng budget.
- Giữ các variant scoped trong facts kể cả over budget; validator kiểm tra quote được dùng. Không suy availability từ giá hay tự loại unknown thành hết hàng.
- JSON state mới là mở rộng tương thích, không đổi physical model/migration. Replay legacy không tự thêm defaults làm đổi result; DB/process/HTTP regression bắt buộc.
- Giới hạn4 model/6 tools/1retry/20s giữ nguyên B0/B1. Combined tiếp tục dùng Support retrieval không thêm model call.
- Handoff `ai-handoff-v1`: task/trace IDs, sender/recipient/status, semantic version, deadline/budget reference, sales/plan và typed evidence. Reject extra fields, cross-run/scope/quantity/variant, thiếu provenance hoặc raw capability/header. Sanitized trace chỉ ghi IDs/version/status/counts.
- Request fingerprint/reservation thuộc PL-06; không thêm field không có caller tại PL-01. Không tuyên bố xác minh prose hoặc quality live.

## PL-01-S1 — chốt semantics từ source

Files: docs/implementation/business-semantics.md, docs/evidence/2026-10-06-PL-01-S1.md, progress.md.

- [x] Ghi mapping schema cũ → v2 và legacy compatibility, total candidate basis, clarification quantity và unknowns.
- [x] Verify source contracts/catalog/validator/session đã đối chiếu; ghi fresh baseline124tests và evidence docs.
- [x] Báo task với thiết kế đã chốt, implementation còn pending.

## PL-01-S2 — tiền/số lượng xuyên B0/B1

Files: src/lib/ai/contracts.ts, agent-contracts.ts, commerce-semantics.ts (new), agents/coordinator.ts, agents/product.ts, validation.ts, baseline.ts, tools/catalog.ts, prompts/{baseline,coordinator,product,advisor}.ts, evaluation-runner.ts; tests/commerce-semantics.unit.spec.ts (new), module service.spec.ts.

- [x] RED actual FixtureCatalog search với `{maxBudget:{amount:"40",currency:"USD",operator:"lt",scope:"total"},quantity:2}` loại giá20×2; inclusive giữ. Validator reject threshold/wrong quantity/null price/foreign currency/foreign variant.
- [x] RED coordinate patch color với quantity:null giữ quantity2/budget total; reset về1; state legacy parse unchanged.
- [x] Implement BudgetSchema optional operator/scope; ProductQuery quantity optional và total refinement. Shared `withinBudget(totalAmount,quantity,budget)` so tiền; catalog multiply offer trước check.
- [x] Product rejects explicit query/plan quantity mismatch; B0 rejects quote quantity trái query. `nextState.conditions` giữ quantity qua persistence.
- [x] Version prompts/manifests `pl01-*`, semanticVersion tool/run metadata; giữ cases/held-out/old manifests nguyên trạng.
- [x] GREEN full AI unit + lint/tsc, module/process/HTTP dedicated DB, B0/B1 validate+offline smoke. Evidence ghi runIDs, số tests và giới hạn.

## PL-01-S3 — handoff dùng trong runtime

Files: src/lib/ai/handoff.ts (new), orchestrator.ts, contracts.ts trace fields, tests/pipeline-contracts.unit.spec.ts (new), tests/orchestrator.unit.spec.ts, cards/progress/evidence.

- [x] RED schema thiếu provenance/extra capability; context khác scope/trace/deadline/quantity, quote không thuộc variant; role edge sai; status inconsistent; caller rejects before Advisor/model.
- [x] Implement `createHandoff(sender,recipient,plan,evidence,context)` và `receiveHandoff(input,sender,recipient,context)`; return parsed typed envelope. Use at Coordinator→Product/Support and Product/Support→Advisor and Support→executor validation boundary.
- [x] Không đưa envelope/prose vào trusted facts; schema parse evidence và deterministic association. Centralize prompt versions trong traces.
- [x] GREEN four branches, one Coordinator routing trace, bounded model/tool counters và rejection tests. Lint/typecheck/build + evidence/progress/report.

## Đầu ra và task tiếp theo

PL-01 engineering đạt sau evidence mới; live semantic parsing/quality pending key. P04-T1/AG-01 tiếp theo cần official2.19 adapter mapping, safe test DB runner và integration catalog/price/inventory. Không đánh dấu AG-01 hoàn thành từ fixture unit.
