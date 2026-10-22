# Review record, rubric và công cụ (PL12-S1)

Trạng thái 20/10/2026: schema/validator/join/audit/candidate đã có engineering evidence; **chưa có review live nào** và `ai-evals/reviews/` chưa tồn tại (không đặt file mẫu như kết quả đã chạy). Design: [spec](../superpowers/specs/2026-10-19-pl12-s1-review-records-design.md). Luồng và nguyên tắc: [review-feedback](review-feedback.md). Evidence: [PL-12-S1](../evidence/2026-10-20-PL-12-S1.md).

## Review record `review-record-v1`

Một dòng JSON trong `ai-evals/reviews/<runId>.jsonl` (append-only, tạo khi có review thật). Schema chặt (strict): khóa lạ như `output`, `oracle`, `reply`, `expected`, `permissions` bị từ chối, nên review không thể ghi đè kết quả thô, oracle hay quyền.

| Trường | Ý nghĩa |
|---|---|
| `schemaVersion`, `reviewId` | `review-record-v1`; id duy nhất `[a-z0-9._-]`, 3-81 ký tự |
| `runId`, `caseId`, `turnIndex?` | khớp `ai-evals/runs/<runId>`; `turnIndex` 1-6 và không vượt số lượt đã ghi |
| `configurationId`, `versions` | khớp manifest: B0/B1/B2, `promptVersion`, `retrieval.version`, `model` |
| `rawRecordsSha256` | sha256 của `records.jsonl`; sai khi raw bị sửa sau review |
| `caseSetSha256` | `manifest.hashes.dev` cho case dev, `manifest.hashes.heldOut` cho case held-out |
| `verdict` | `accept`, `reject`, `needs-edit` (hai loại sau cần ít nhất một lý do) |
| `reasons` | trong `routing, conditions, tool-scope, commerce-semantics, retrieval, citation-support, advice-helpfulness, memory, runtime, privacy`, không trùng |
| `expectedBehavior`, `observedBehavior`, `notes?` | văn bản đã làm sạch; không secret/email/số điện thoại |
| `reviewerRole`, `reviewerId`, `reviewedAt` | `human` hoặc `llm-judge`; id ẩn danh; ISO 8601 |

Mã lỗi validator: `schema_invalid, run_mismatch, case_not_in_run, config_mismatch, version_mismatch, raw_hash_mismatch, case_set_hash_mismatch, turn_out_of_range, duplicate_review, duplicate_review_id, held_out_not_frozen, redaction`.

## Held-out và audit

- Review lên case held-out bị chặn (`held_out_not_frozen`) cho tới khi manifest của run có `frozen: true`. Các manifest hiện có không có cờ này nên mọi held-out đều đóng. Cờ `frozen` do quy trình freeze của P05 đặt, không phải công cụ này.
- `ai:review audit-sample` lấy mẫu deterministic theo seed, phân tầng theo family (mỗi family ít nhất một case), tối thiểu 20% mỗi family. Tỷ lệ dưới 0,2 hoặc seed rỗng bị từ chối.
- `auditCoverage` tính tỷ lệ mẫu `llm-judge` đã có review `human` (mặc định tối thiểu 0,2) và liệt kê bất đồng verdict. LLM judge không bật mặc định và không phải role mới.

## Lấy mẫu audit theo lượt (22/10/2026)

`ai:review audit-turns <runId> --seed <s> [--rate 0.2]` lấy mẫu **theo lượt** từ các review `llm-judge`, phân tầng theo verdict (mỗi verdict ít nhất một lượt, tổng >= tỷ lệ, tối thiểu 0,2). Dùng khi mỗi case là một family riêng nên `audit-sample` theo family sẽ chọn 100%. Người audit **mù** verdict của judge. Quyết định của chủ dự án ngày 22/10/2026 ("chọn cách 1").

## Dev regression candidate

`ai:review candidate <file.json>` đề xuất một dev case từ feedback đã review: bắt buộc `sourceReviewId` + `feedbackVersion`, `split: dev`, chặn trùng id, family thuộc held-out, kịch bản trùng (cùng context + lượt đã chuẩn hóa, như `validateCaseSet`) với dev hoặc held-out, và oracle sai (sản phẩm/passage/quote không có trong fixture). Công cụ **không ghi** `ai-evals/cases/*.jsonl`; người phát triển review rồi tự thêm kèm version mới.

## Lệnh

Từ `apps/backend` (chỉ đọc, không DB, không mạng):

```bash
pnpm run ai:review -- validate <runId> [--reviews-file f]
pnpm run ai:review -- join <runId> [--reviews-file f]            # dừng nếu có lỗi; in số liệu, không in output thô
pnpm run ai:review -- audit-sample <runId> --seed <s> [--rate 0.2]
pnpm run ai:review -- candidate <file.json>
```

`join` tính sha256 raw trước và sau, lỗi nếu khác. Code ở `apps/backend/src/lib/ai/evaluation-review/`, CLI `ai-evals/scripts/review.ts`, smoke CI `scripts/ci/review-smoke.sh` (annotation tổng hợp trong thư mục tạm, kiểm exit code và raw không đổi).

## Giới hạn

Schema v1 là giả định đến khi có rubric của trường hoặc live pilot; migrate bằng `schemaVersion` mới. Kiểm tra trùng chỉ ở mức chuỗi chuẩn hóa + context, không phải ngữ nghĩa. Chưa chứng minh chất lượng agent, chưa có review thật hay LLM-judge chạy thật. Quy ước tên reviewer ẩn danh dựa vào người nhập; redaction chặn dạng credential/email/điện thoại chứ không phát hiện mọi thông tin cá nhân.
