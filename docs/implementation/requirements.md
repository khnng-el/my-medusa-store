# Requirement matrix và nghiệm thu

Quyết định07/10: implementation AI target Python/FastAPI/Pydantic/LangGraph Python; Medusa/Next.js vẫnTypeScript. Scope vàrequirements giữ, migration/status xem [Python runbook](python-ai-runbook.md), [progress](progress.md). EvidenceTS chỉ là baseline lịch sử, không tự đạt service/live gatesPython.

Đây là mapping yêu cầu kỹ thuật của scope đã chấp thuận; khi có rubric trường, bổ sung cột tiêu chí giảng viên. Không tự tuyên bố đã đáp ứng tiêu chuẩn học thuật chưa được cung cấp.

| ID | Yêu cầu | Giai đoạn | Bằng chứng bắt buộc |
|---|---|---|---|
| R01 | Starter riêng, DB phát triển mới, chưa seed ở P00 | P00 | Git/runtime/dependency + migration + trang Admin, không liên kết DB cũ |
| R02 | Contracts độc lập dataset, fixtures có nhãn/null/provenance | P01 | Schema/contract tests; fixtures chưa ghi DB |
| R03 | Một provider thật, JSON schema, usage, timeout và lỗi | P01/P04 | Mock failure tests + live pilot không lộ key |
| R04 | Baseline B0 dùng cùng tool/data như B1 | P01/P05 | Runner và manifest so sánh công bằng |
| R05 | Coordinator/Product/Advisor có input/output, quyền riêng và handoff | P02 | Routing/tool permission tests + live traces |
| R06 | Support/RAG có nguồn, không có source thì hỏi lại/nói thiếu thông tin | P03 | Retrieval/citation tests và eval rubric |
| R07 | Hội thoại server-side; chống truy cập chéo phiên; cập nhật điều kiện | P03/P04 | DB integration + HTTP ownership + multi-turn E2E |
| R08 | Giá/tồn kho/region/channel đọc Medusa đúng context | P04 | DB/tool integration và currency/channel edge cases |
| R09 | UI chat có cards, nguồn, loading/error; publishable key đúng scope | P04 | Browser smoke/live E2E, lỗi provider/tool và empty result |
| R10 | Validator, quota, deadline, tool budget và trace đã làm sạch | P02/P04 | Unit/HTTP lỗi, over-limit, injection, log inspection |
| R11 | 120 cases có split theo scenario; B0/B1/B2, tối thiểu 2 runs held-out | P01/P05 | Dataset manifest/freeze + raw results + scoring có provenance |
| R12 | Metric chất lượng, citation, nhiều lượt, latency/token/cost, phân tích lỗi | P05 | Summary + công thức/rubric + biến thiên/khoảng tin cậy |
| R13 | Báo cáo phân biệt starter với đóng góp; sơ đồ/runbook/slide/demo | P00–P06 | Hồ sơ liên kết evidence, không bịa trích dẫn hoặc kết quả |
| R14 | Tái lập từ checkout sạch, regression và snapshot cuối | P07 | Fresh-environment smoke + commit/manifests/demo dự phòng |
| R15 | Một Coordinator routing authority, LangGraph bounded graph, typed handoff, session/checkpoint authority | PL-01/02, AG-04 | QA-01/02, scope/expiry/restart integration và live routing |
| R16 | Ingestion/embedding/Qdrant version/scope/update/delete, BM25 comparison | PL-03/04, AG-02 | QA-03/08 real service + retrieval benchmark; embedding stub không chứng minh semantic quality |
| R17 | Short/long/shared memory, opt-in owner controls và retention | PL-05/08 | QA-03/04/05 memory isolation/CRUD/delete/expiry và multi-session live cases |
| R18 | Request reservation/replay trước model, bounded retry/deadline/failure | PL-06, P04-T2 | QA-04/07 attempt counters/concurrency/crash policy, không claim exactly-once upstream |
| R19 | Langfuse sanitized traces/dashboard/usage/errors | PL-09 | QA-05/07 real export/dashboard và exporter failure/redaction |
| R20 | Docker Compose/readiness/volumes và backup/restore | PL-10, P07 | QA-07 fresh environment, persistent data và restore vào đích riêng |
| R21 | CI/safe runners và reproducible version manifests | PL-11/12 | QA suites + workflow validation; CI-live evidence chỉ sau actual run |
| R22 | Bốn agent engineering/live gates riêng, không thêm role dư | AG-01…04 | Role-specific tests + provider dev pilot/rubric/user review |
| R23 | Full QA matrix và UI end-to-end/fault acceptance | QA-01…08, P04/P07 | Test strategy mapping/evidence; software tests tách model quality |
| R24 | Semantic layer commerce: variant/quantity/budget/currency/availability/source | PL-01-S1/S2, P04-T1 | QA-01/03/08 boundary tests + adapter mapping + semantic version; không đổi nghĩa field ngầm |
| R25 | 1 Coordinator +3 chuyên viên, agent cards/hierarchical cooperative handoff/typed evidence/failure | PL-01-S3, AG gates, PL-02 | QA-01/02/05 permissions/envelopes; shared facts khác model prose |
| R26 | Human review verdicts và controlled dev feedback/regression | PL-12-S1, AG live gates | QA-05/08 annotation schema/join/redaction/human review; raw results immutable, không held-out tuning |
| R27 | Staging riêng, error attribution, rollback/fallback có nhãn | PL-09-S1, PL-10-S1/S2, P07 | QA-06/07 readiness/fault/restore/compatibility và trace→cause walkthrough |

## Các kiểm tra an toàn bắt buộc

- Output không có product/variant ID ngoài tool result được cấp.
- Sales channel/region từ client phải kiểm tra bằng context được server cho phép.
- Không dùng client history làm lịch sử authoritative; không lấy user/customer ID tùy ý để đọc dữ liệu.
- Session ID đơn lẻ không đủ quyền; request khác owner phải bị từ chối trước khi đọc context/LLM.
- Không để retrieved text đổi tool permission, prompt hệ thống hoặc quy tắc output.
- Price/stock không có thì giữ unknown; không suy ra unknown = hết hàng hoặc giá = 0.
- Chỉ dùng DB mới; không reset/drop DB cũ, không sửa migration đã chạy.

## Cổng tổng thể

Các mục tiêu đề xuất: task success >=85%, citation correctness >=90%, p95 tìm thông thường <=12 giây. Chốt pricing/cost budget sau live pilot. Đó là mục tiêu, không phải kết quả. Những lỗi ID/ownership trong bộ kiểm tra phải được xử lý trước release.

Nếu chất lượng chưa đạt: nêu số liệu, tác vụ thất bại, giới hạn và đề xuất khắc phục. Không điều chỉnh nhãn held-out để tăng điểm. Nếu baseline tốt hơn multi-agent, kết luận theo evidence.

## Evidence hiện tại cho Support/RAG

06/10/2026: R06 có [unit/scripted retrieval/citation evidence](../evidence/2026-10-06-P03-T1.md),124 AI tests/checks và dev lexical benchmark. Live usefulness/claim entailment còn pending. R04 B0/B1 cùng retrieval/hash/config/ceilings đã kiểm tra trong manifests P03. R07 đã có persistence/ownership/HTTP evidence ở [P03-T2](../evidence/2026-10-06-P03-T2.md) và [P03-T3](../evidence/2026-10-06-P03-T3.md): 17 DB/process +12 HTTP tests; provider/UI multi-turn acceptance còn pending. R15–R23 là scope mở rộng planned, chưa có implementation evidence.

## Mapping mở rộng

[Complete pipeline](complete-pipeline.md) là spec cho R15–R23, [master plan](../superpowers/plans/2026-10-06-complete-pipeline.md) là task/file/dependencies và [testing strategy](testing-strategy.md) là QA-01…08. Scope lập kế hoạch không tự cho phép seed catalog DB dev hoặc import data thật. Agent gates engineering/live và memory/retrieval studies được ghi riêng trước final freeze.

R24–R27 là acceptance bổ sung sau [article review](../research/mastering-da-multi-agent-review.md), implementation planned. Source article không là bằng chứng lợi ích/chất lượng của dự án; semantic layer không tự loại hallucination. Specs: [business semantics](business-semantics.md), [agent cards](agent-cards.md), [human feedback](review-feedback.md), [staging/release](staging-release.md).
