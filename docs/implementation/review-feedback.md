# Human review và vòng cải tiến có kiểm soát

Ngày 06/10/2026. Task PL-12-S1, liên kết PL-07/09 và [review checkpoints](review-checkpoints.md). Thiết kế này phục vụ nghiệm thu agents/pipeline và dev feedback; không thêm một LLM reviewer agent hoặc yêu cầu duyệt thủ công mọi lượt chat read-only.

## Luồng

```mermaid
flowchart LR
  A[Live dev result và sanitized trace] --> B[Human verdict và lý do]
  B --> C[Phân loại lỗi và quy tắc sửa]
  C --> D[Dev regression case / version mới]
  D --> E[Unit/integration và dev pilot]
  E --> F[Review regression và cập nhật gate]
```

Không dùng feedback để tự sửa system prompt/quyền/retrieval corpus trong runtime. Người phát triển review patch/config/data change, kiểm tra QA phù hợp rồi version hóa. Memory người dùng là confirmed preference riêng, không thay cơ chế sửa phần mềm này.

## Review record

Mỗi record có `caseId`, `traceId`, agent/branch, configuration/model/prompt/semantic/retrieval/data versions, expected behavior, observed behavior được làm sạch, verdict `accept/reject/needs-edit`, reason category, reviewer và reviewedAt. Reviewer là người đánh giá, không là owner capability hoặc danh tính nhạy cảm của khách. Nếu cần lưu trong repo dùng reviewer alias.

Reason category: `routing`, `conditions`, `tool-scope`, `commerce-semantics`, `retrieval`, `citation-support`, `advice-helpfulness`, `memory`, `runtime`, `privacy`. Một case có thể nhiều category nhưng phải có primary cause; `unknown` hợp lệ nếu chưa đủ evidence.

Artifact ở `ai-evals/runs/<runId>/review.md` hoặc review JSONL versioned khi PL-12-S1 tạo schema/scorer; không ghi file mẫu như live result đã chạy. Có tool facts/passages làm căn cứ, không yêu cầu model xuất chain-of-thought hoặc log raw PII.

## Khi cần người xem

1. AG role live pilot: có trace và 10–20 dev cases, gửi case IDs đại diện và failures; nghiệm thu hành vi/nguồn/helpfulness.
2. Knowledge/preference thay đổi: trước activate source version hoặc ghi preference mới phải qua policy riêng; không auto-approve từ retrieved text. User opt-in/edit/delete preference ở UI là điều khiển sản phẩm, không task review phần mềm.
3. E2E: walkthrough search/follow-up/compare/policy/error và memory controls với adapter/provider mode rõ.
4. Evaluation: rubric/human audit theo protocol frozen. Nếu LLM judge, audit ≥20% judged samples, ghi disagreement; mẫu phải theo policy trước xem kết quả, không chỉ chọn cases đẹp.
5. Release: staging/runbook/failure/restore và giới hạn demo.

Nếu sau này cho phép ghi đơn/hoàn tiền/gửi thông báo thì cần thiết kế quyền/approval nghiệp vụ riêng; không có authorization đó trong scope read-only hiện tại.

## Không làm rò held-out

Dev feedback được chuyển thành regression case có family/source/version và oracle đã review. Held-out failures chỉ dùng báo cáo sau final run; sửa cấu hình sau khi xem chúng phải ghi thay đổi, reuse limitations và tập mới nếu cần kết luận độc lập. Không chuyển nguyên câu held-out vào dev rồi dùng lại held-out như chưa thấy.

Cải tiến ghi rõ điều gì được sửa và kiểm tra cả trường hợp cũ còn đúng. Không áp dụng rule “rejected output → tăng số agent” hoặc “thêm prompt theo mỗi lỗi” nếu chưa tìm primary cause.

## DoD và kiểm thử

- PL-12-S1 có schema/rubric record hợp lệ, invalid verdict/missing case/config bị chặn, no-secret check.
- Review annotations chỉ thay score/report, không thay raw result hoặc oracle ngầm.
- QA-08 chứng minh scoring join đúng case/run/config và sampling/human audit; QA-05 kiểm tra redaction.
- Agent gate dẫn reviewed artifact có verdict và unresolved failures; file review tồn tại chưa đủ live acceptance.

## Prompt

```text
Thực hiện PL-12-S1 theo review-feedback.md và evaluation protocol.
Định nghĩa record schema/version, rubric/reason categories và annotation validation.
Giữ raw result bất biến; reviewer không ghi đè output/oracle hoặc runtime permissions.
Chỉ dùng dev feedback để regression/tuning; frozen held-out policy và human audit giữ nguyên.
Kiểm thử joins/case/config/invalid verdict/redaction, ghi evidence và review links cho người dùng.
Key chưa có thì schema/tests được làm, live records/gates chưa nghiệm thu.
```
