# Hồ sơ bốn agent và hợp đồng giao tiếp

Cập nhật07/10: bốn roles giữ trách nhiệm nhưng target chuyển sang Python service. [PY01/runbook](python-ai-runbook.md) có stateless graph/grounding offline; TS HandoffSchema bên dưới là baseline lịch sử, Python full envelope/authority/correlation vàreal tools ở PY02/PY04 chưa đạt. Không coi metadata trace PY01 là toàn bộ handoff parity.

Ngày06/10/2026, PL-01-S3 đã có envelope runtime và unit engineering evidence. Đây là hồ sơ trách nhiệm/mục tiêu nghiệm thu, không tuyên bố role đã live-ready. [Progress](progress.md) ghi evidence thực tế; [semantics](business-semantics.md) quy định nghĩa nghiệp vụ.

## Mô hình tổ chức

Mô hình **hierarchical/cooperative**, **1 Coordinator điều hướng chính + 3 chuyên viên Product/Support/Advisor**: Coordinator chọn task/chuyên viên, các role hợp tác cho mục tiêu mua sắm; in-process trong backend. Không dùng peer-to-peer tự do hoặc competitive agent voting. Tự chủ giới hạn trong quyết định đã phân quyền và budgets, không có online tự sửa prompt/quyền.

Thứ tự hoàn thiện Product → Support → Advisor → Coordinator. Runtime Coordinator đứng đầu sau server auth/context. LangGraph thực thi graph/limits bằng code; không là LLM điều hướng thứ hai. PL-01-S3 recheck Coordinator core trước Product; AG-04 là final hardening/acceptance. Tool/retrieval/validator/ingestion/monitoring không là LLM agents bổ sung.

## Agent cards

| Role / gate | Mục tiêu và quyết định riêng | Input / output | Quyền và điều cấm | Tiêu chí / failure |
|---|---|---|---|---|
| Product / AG-01 | Chọn cách search/get/quote và candidate đáp ứng plan | Trusted ProductQuery/SalesContext/quantity → ProductFact/VariantQuote handoff | Catalog/commerce tools theo allowlist; không nới điều kiện/scope, không tạo ID/price | Constraint/ID/quote correctness; no-match/unknown/tool error giữ đúng nghĩa |
| Support / AG-02 | Chọn thông tin chính sách liên quan và diễn giải | Policy query + scope → answer/citations từ retrieved passages | KnowledgeProvider; không quote commerce hoặc chọn stale/foreign source | Retrieval + semantic citation support; thiếu nguồn thì thiếu thông tin |
| Advisor / AG-03 | Giải thích trade-offs/lựa chọn theo needs | Verified candidates/quotes/policy evidence → advice + allowed IDs/citations | Không tool permission; nếu thiếu evidence trả clarify/insufficient, không tự gọi nhánh mới | Helpfulness/grounding; không bịa chất lượng/thuộc tính; combined không trộn basis |
| Coordinator / AG-04 | Intent/conditions/quantity, branch và clarification | Trusted current message/history/preferences → bounded plan/dispatch | Chọn role/patch theo schema; không cấp tool permission hoặc tự lấy client identity | Routing/multi-turn consistency, bounded termination; ambiguous input hỏi lại |

Advisor muốn tìm thêm phải trả nhu cầu qua output được phép; loop/redispatch chỉ khi graph có explicit edge và budget, không agent tự gọi backend API. Role cards mô tả mục tiêu; shape exact của handoff giữ theo source và schema PL-01, không tự dùng các field dự kiến trước khi triển khai.

## Handoff envelope hiện có

`src/lib/ai/handoff.ts` có `HandoffSchema`, `createHandoff` và `receiveHandoff`; version `ai-handoff-v1`, semantic version `commerce-semantics-v2`. Fields: taskId/parentTaskId/traceId, sender/recipient, status `ok/empty/error`, errorCode nullable, deadlineAt/budgetRef, sales, plan và evidence `{facts,quotes,passages}`. Provenance nằm trong evidence, không tự thêm source metadata từ model. Strict schema từ chối extra fields như capability/header.

`orchestrator.ts` dùng parsed envelope ở Coordinator→Product/Support, Product→Advisor, combined Support→Advisor và policy Support→Coordinator/executor validation. Support result về Coordinator là điểm tiếp nhận bằng code, không gọi Coordinator LLM lần thứ hai. Clarify không dispatch specialist. Empty là không có evidence; có facts chưa có quote vẫn status ok nhưng validator cấm card chưa quote. Error envelope chỉ safe code và evidence rỗng, rồi executor dừng; chưa partial recovery.

Receiver so exact trace/budget/deadline/sales/plan/parent task và edges theo branch; schema kiểm tra variant ownership, quote quantity/currency, source-version/demo consistency, duplicates/provenance. Giá/stock thực sự thuộc sales scope vẫn do adapter authoritative kiểm chứng tại P04-T1, envelope không tự chứng minh scope của một fact thiếu scope field.

Facts từ công cụ và prose/suggestions từ model là hai phần phân biệt; envelope evidence không có model prose. Parent-child IDs do server cấp; telemetry chỉ ghi IDs/versions/status/counts/safe code, không serialize evidence/text/header. Request reservation/fingerprint trước provider thuộc PL-06; idempotent committed storage hiện có từ P03 không thay thế nó. LangGraph migration dùng contracts này tại PL-02.

## Engineering và live acceptance riêng

- Engineering: direct unit/scoped tool integration, handoff schema, unknown/failure/injection tests, budget/permission invariants và trace.
- Live: 10–20 dev cases áp dụng cho role, model/prompt/semantic/tool versions và rubric; [human review](review-feedback.md) có verdict và case/trace references.
- Key thiếu: live pending; agent sau chỉ đi tiếp sau engineering gate, không đánh dấu toàn role complete.
- Pipeline: QA-02/04/06/07 kiểm tra lỗi phụ thuộc và E2E. Tách role errors khỏi provider/tools/data-quality/validator/runtime errors.

## Failure containment và song song

| Lỗi | Phản hồi được phép | Bằng chứng cần |
|---|---|---|
| Product tool lỗi hoặc không có quote | Báo nhánh product unavailable/unknown, không card giả | Tool fault + validator + UI tests |
| Policy retrieval lỗi | BM25 fallback nếu corpus/version/scope tương đương; nếu không, policy unavailable | Retrieval integration/fault tests |
| Combined một nhánh lỗi | Chỉ trả phần còn lại nếu result contract/validator cho phép, nói rõ phần thiếu; nếu không safe error | Graph/combined negative tests, không lấy partial answer bỏ qua validator |
| Coordinator/schema/ownership lỗi | Không dispatch tùy tiện, clarify hoặc reject theo error policy | Scope/schema/routing tests |
| Advisor/validator lỗi | Bounded repair nếu budget còn, hoặc safe failure | Attempt/deadline counters và no unchecked output |

Product và Support trong combined có thể chạy song song **sau khi** ổn định: cùng snapshot conditions, không phụ thuộc output nhau, budget counter thread-safe, cancellation/deadline chung, tối đa hai branches và deterministic merge. Sequential là mặc định; thử nghiệm dev so latency/token/failures trước bật. Không có gate bắt buộc multi-agent phải nhanh hơn B0.
