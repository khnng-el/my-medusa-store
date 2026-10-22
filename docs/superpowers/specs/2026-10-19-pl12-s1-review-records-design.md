# PL12-S1 — Design và task plan: review record, scoring join, human audit

Ngày 19/10/2026. Trạng thái: **đã duyệt 20/10/2026 và implement xong T0-T9 (xem evidence PL-12-S1).** Nguồn: [review-feedback](../../implementation/review-feedback.md), [master plan PL-12](../plans/2026-10-06-complete-pipeline.md), [testing-strategy](../../implementation/testing-strategy.md), [ai-evals/README](../../../ai-evals/README.md), [ci-runbook](../../implementation/ci-runbook.md).

## 1. Hiện trạng

- `ai-evals/cases/{dev,held-out}.jsonl` 60/60 case; manifests `p01..pl01-*-split-v1.json` (hash prompt/retrieval/semantics); `ai-evals/runs/<runId>/{records.jsonl,summary.json,manifest.json,review.md}` là raw result offline scripted, không phải live.
- Chưa có: schema review record, validator, join annotation với run/case/config, sampling human audit, quy trình biến feedback thành dev regression case, chốt chặn không rò held-out. `docs/report/` chưa tồn tại (thuộc P06).
- Logic đánh giá nằm ở `apps/backend/src/lib/ai/evaluation*.ts`; backend unit chỉ chạy `src/**/__tests__/*.unit.spec.ts`, và job CI `node` đã chạy bộ này tự động.
- Không có key/live result: S1 làm schema/tool/test, **không** tạo live record hay nghiệm thu agent.

## 2. Phạm vi S1 và ngoài phạm vi

Trong S1:
1. **Schema + rubric v1** cho review record: verdict `accept|reject|needs-edit`, reason category cố định (routing, conditions, tool-scope, commerce-semantics, retrieval, citation-support, advice-helpfulness, memory, runtime, privacy), reviewer role (`human|llm-judge`), phiên bản config/model/prompt/semantic/retrieval/data.
2. **Validator**: chặn verdict/category lạ, thiếu case/run/config, version không khớp manifest của run, case không thuộc run, trùng record, ghi đè output/oracle, dấu hiệu secret/PII.
3. **Join/score bất biến**: đọc `records.jsonl` + annotations, xuất summary riêng (không sửa raw), kiểm tra hash raw trước và sau.
4. **Chốt chặn held-out**: annotation lên case held-out bị chặn cho tới khi run có cờ `frozen: true` trong manifest; dev feedback chỉ dùng cho dev.
5. **Lấy mẫu human audit** deterministic theo seed, phân tầng theo family/branch, tối thiểu 20% judged samples, ghi disagreement khi có LLM judge.
6. **Feedback -> dev regression candidate**: file đề xuất có family/source/version; kiểm tra trùng/near-duplicate với dev và held-out (so khớp family + chuẩn hóa message), không tự ghi vào `dev.jsonl`.
7. Unit/integration tests (RED trước GREEN), tích hợp vào job CI `node` hiện có, docs/evidence/session, cleanup, dừng checkpoint.

Ngoài S1: live provider run, rubric thật của trường, LLM-judge chạy thật, 360 held-out run, báo cáo P05/P06, UI nhập review, bất kỳ thay đổi runtime/prompt/quyền/retrieval, seed/migrate DB dev, commit/push.

## 3. Quyết định thiết kế

- **Annotation là file riêng, append-only**: `ai-evals/reviews/<runId>.jsonl` (JSONL versioned). Raw `records.jsonl`/oracle/manifest không bao giờ bị ghi; validator tính sha256 raw và so với `manifest.json`/hash lưu trong annotation.
- **Code ở `apps/backend/src/lib/ai/evaluation-review/`** (schema, validate, join, sample, candidate) để chạy trong unit test sẵn có và CI; CLI mỏng ở `ai-evals/scripts/review.ts` + script `ai:review` trong `apps/backend/package.json` (không thêm dependency).
- **Không agent mới**: LLM-judge chỉ là giá trị `reviewerRole`, mặc định không bật; nếu dùng thì bắt buộc audit người ≥20%.
- **Fixture test** dùng run/records tổng hợp trong thư mục test, ghi nhãn `synthetic-test`; không đặt file mẫu vào `ai-evals/reviews/` như thể là kết quả đã chạy.
- **Redaction**: dùng lại các pattern credential của `scripts/ci/scan-secrets.mjs` cộng email/số điện thoại dạng nhận diện; record vi phạm bị từ chối, không sửa im lặng.

## 4. Task plan

| Task | Nội dung | Files dự kiến | Verification / DoD |
|---|---|---|---|
| T0 | Preflight: đĩa, Docker baseline, git status, baseline 489/418/8 | evidence `t0` | Receipt; đĩa >= 10 GiB |
| T1 | Schema/rubric v1 + types, reason categories, version fields | `evaluation-review/schema.ts`, `docs/implementation/review-rubric.md` | RED test từ chối verdict/category lạ, rồi GREEN |
| T2 | Validator (case/run/config/manifest join, trùng, bất biến raw, redaction) | `validate.ts` + unit | Mỗi quy tắc có test âm và dương |
| T3 | Join/score + hash raw trước/sau, summary riêng | `join.ts`, CLI | Raw hash không đổi; summary khớp số tay tính trên fixture |
| T4 | Chốt chặn held-out (`frozen`) + dev-only feedback | `validate.ts` | Annotation held-out chưa frozen bị chặn |
| T5 | Sampling audit seed/phân tầng >= 20%, disagreement | `sample.ts` | Lặp lại cùng seed cho cùng mẫu; tỷ lệ và phân tầng đúng |
| T6 | Feedback -> dev candidate + kiểm tra trùng/near-dup/leakage | `candidate.ts` | Case trùng held-out bị chặn; không ghi `dev.jsonl` |
| T7 | CLI `ai:review` + tích hợp CI ledger; chạy trên run offline thật với annotation tổng hợp trong thư mục tạm | `review.ts`, `ledger.json` | Chạy hết trong job unit; không đụng DB/mạng |
| T8 | Regression: backend unit, tsc, lint, ai-evals tsc, Python, local-CI reproduction | evidence | Số test >= baseline; raw runs cũ giữ nguyên hash |
| T9 | Docs (rubric, runbook, evidence, session25, progress, ROADMAP), cleanup, audit, dừng | docs | Link docs đạt; dev counts 0; Docker baseline |

Thứ tự T0 -> T9, báo cáo sau từng task, giữ raw failures.

## 5. Rủi ro và giới hạn

- Schema v1 là giả định đến khi có rubric của trường/live pilot; ghi version để migrate sau, không coi là rubric cuối.
- Near-duplicate chỉ ở mức chuẩn hóa chuỗi + family, không phải kiểm tra ngữ nghĩa đầy đủ.
- Không có live data nên chưa chứng minh chất lượng; S1 chỉ chứng minh cơ chế join/chặn/lấy mẫu.

## 6. Cần user xác nhận (mặc định đề xuất)

1. Chấp nhận phạm vi S1 như trên (schema/validator/join/audit/candidate, không live).
2. Code đặt trong `apps/backend/src/lib/ai/evaluation-review/`, annotation ở `ai-evals/reviews/`.
3. Tách riêng việc tạo repo GitHub và chạy CI thật (chờ Chrome/`gh`), không chặn S1.
