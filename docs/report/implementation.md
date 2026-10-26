# 4. Triển khai và đóng góp so với starter

Bản nháp 20/10/2026, cập nhật 26/10/2026 (bảng 4.2, 4.3, 4.4). Số liệu quy mô đo bằng `git ls-files` tại thời điểm này (đếm dòng các file `.ts/.tsx/.py/.cjs/.mjs/.sh/.yaml/.json`, bỏ lock, run đã commit, evidence và fixture JSON) và sẽ cũ dần; mục đích là cho thấy cỡ công việc, không phải thước đo chất lượng.

## 4.1 Phần thuộc về Medusa starter (không tính là đóng góp)

Catalog, variant, giá theo region và tồn kho, giỏ hàng, thanh toán (Stripe), xác thực khách, trang quản trị, và storefront Next.js nền đều do [Medusa DTC starter](https://github.com/medusajs/dtc-starter) cung cấp (remote `origin` của repo). Đồ án **không** viết lại các chức năng đó mà dùng chúng qua module service, `query.graph` và API công khai.

## 4.2 Đóng góp của đồ án

| Khu vực | Đường dẫn | Nội dung | Quy mô |
|---|---|---|---|
| Dịch vụ AI (Python) | `apps/ai-service/src/medusa_ai` | Đồ thị LangGraph, bốn agent, composer B2, grounding, handoff, retrieval BM25/E5, bridge tới Medusa (lease, token, replay), checkpoint tùy chọn, bộ nhớ, quan sát, provider | ~6,4 nghìn dòng; test ~5,7 nghìn |
| Logic AI phía Medusa/đánh giá (TypeScript) | `apps/backend/src/lib/ai` | Hợp đồng và ngữ nghĩa thương mại, adapter catalog/commerce/knowledge, validator, runner đánh giá, provider gateway, công cụ review/protocol/memory-cases | ~5,7 nghìn dòng; test ~4,9 nghìn |
| Hội thoại và API | `apps/backend/src/modules/ai-conversation`, `workflows/ai-*`, `api/store/ai`, `api/internal`, `jobs/ai-*` | Module phiên/tin nhắn/sở thích, workflow phiên và lượt (đặt trước, replay, cam kết), route công khai và nội bộ, job dọn dẹp | ~2,2 nghìn dòng |
| Giao diện | `apps/storefront/src/modules/chat`, `lib/ai-ui`, `lib/data/ai-chat.ts`, trang `(assistant)`, `e2e`, `tests` | Chat tiếng Việt, thẻ sản phẩm có ảnh, size còn hàng và thêm vào giỏ, nhãn "vì sao hợp", bảng so sánh, nút gợi ý hỏi tiếp, bảng "Hành trình xử lý", hỏi từ trang sản phẩm, nguồn chính sách, cài đặt sở thích, E2E trình duyệt; trang chủ và đường mua hàng chính Việt hóa | ~2,0 nghìn dòng (chat và `lib/ai-ui`) |
| Tích hợp và đánh giá | `apps/backend/integration-tests`, `ai-evals` | Suite tích hợp trên Medusa + PostgreSQL (+ Python), bộ 120 kịch bản + 23 case memory, manifest, protocol | ~7,4 nghìn dòng test tích hợp; 60/60/23 case |
| Catalog thật và RAG sản phẩm (23-26/10/2026) | `apps/backend/src/lib/catalog`, `src/scripts/catalog-*.ts`, `scripts/catalog`, `infra/catalog`, `ai-evals/cases/catalog-*.json` | Tải và lọc Amazon Fashion và Fashion Product Images (catalog demo 240 sản phẩm), dịch có kiểm tra, nạp vào Medusa demo có chốt chặn, cây danh mục cửa hàng, chia đoạn, chỉ mục Qdrant có phiên bản, truy xuất lai và độ bền, bộ lọc ý định, đặc tính sản phẩm (`traits.ts`) và cập nhật tại chỗ, `RagCatalog` cho agent, đánh giá truy xuất và đặc tính | ~1,6 nghìn dòng; test ~0,6 nghìn dòng |
| Agent tư vấn sản phẩm của bản demo (24-26/10/2026) | `apps/ai-service/src/medusa_ai/{intent,followup,shopping_help,compare,fastpath}.py`, `agents/coordinator.py`; phía Medusa `lib/ai/shown.ts`, `lib/ai/presentation.ts`, `workflows/ai-python-turn.ts` | Lớp luật có phiên bản sau và trước Coordinator (3.9): hỏi tiếp trên sản phẩm đã hiện, tương tự, phối đồ, tư vấn size, hỏi lại, ngoài phạm vi, ngân sách bằng đồng, "rẻ nhất", đặc tính, so sánh nhanh, đường nhanh không gọi LLM; Medusa ghi sản phẩm đã hiện và kiểm sản phẩm đang xem | ~1,2 nghìn dòng Python; test ~0,8 nghìn dòng |
| Vận hành | `infra`, `scripts/ci`, `.github/workflows/ci.yaml`, `apps/*/Dockerfile` | Compose staging, observability, sao lưu/khôi phục, CI và công cụ chạy an toàn | ~2,7 nghìn dòng |
| Tài liệu | `docs` | Thiết kế, runbook, evidence, báo cáo | 200+ file Markdown |

Ghi chú: một phần logic AI tồn tại hai bản. Bản **TypeScript** là baseline/orchestrator ban đầu và hiện phục vụ runner đánh giá; bản **Python** là runtime AI được chọn cho đường chạy production (quyết định 07/10/2026). Số dòng TypeScript vì vậy không phải toàn bộ "phần đang chạy" của sản phẩm.

## 4.3 Kiểm thử và kiểm chứng

Số liệu unit cập nhật 26/10/2026 (`main` sau PR #42); các suite DB và service Python giữ số 20/10/2026:

| Lớp | Số lượng | Ghi chú |
|---|---|---|
| Unit backend (Jest) | 726 test, 63 suite | không cần DB |
| Unit Python (pytest) + ruff + mypy | 657 test | chặn TCP/DNS trong test |
| Unit storefront | 14 test | `node --test` |
| Suite DB (Medusa + PostgreSQL riêng) | 5 mode, 87 test | foundation, adapters, product, advisor, memory-cases |
| Suite khởi động service Python thật | 11 mode, 154 test | provider double loopback |
| Browser E2E (Playwright), Langfuse, Qdrant/E5 | chạy cục bộ | chưa nằm trong CI |
| CI GitHub | 4 job (node, python, db, db-python) | chạy trên mọi PR; PR #1 đến #42 đều chỉ merge khi cả 4 job đạt |
| Đánh giá không tốn LLM | `catalog:rag eval/robustness/traits`, đánh giá offline đường nhanh, các lượt đi đường nhanh chạy thật trên giao diện | đo được khi trần gọi model đã hết |

Mỗi đợt có evidence riêng ở `docs/evidence/` với lệnh, kết quả, sai sót và giới hạn; các đợt có dọn dẹp đối chiếu Docker và DB về baseline.

## 4.4 Nguyên tắc triển khai đáng nêu

- **Tách engineering và live acceptance**: test và fixture không thay thế kết quả với model thật.
- **Không ghi đè bằng chứng thô**: run, manifest cũ và ledger giữ nguyên; thay đổi hành vi có phiên bản mới.
- **Mặc định an toàn**: bộ nhớ, checkpoint và export trace tắt mặc định; mọi cấu hình nhạy cảm (B2, gateway, checkpoint) là cài đặt triển khai do server đọc, không bao giờ chọn theo request.
- **Fail-closed**: cấu hình sai hay lệch phiên bản (Medusa và Python không cùng cấu hình, ledger hỏng, trần lần gọi) dừng thay vì chạy tiếp.
- **Trung thực về giới hạn**: mỗi evidence có mục giới hạn và sai sót; xem [limitations](limitations.md).
- **Gọi LLM vừa đủ**: mỗi lượt có trần lần gọi do ledger giữ; luật có phiên bản làm phần xác định được, model chỉ nhận phần mơ hồ (3.9). Mỗi luật mới có test cho cả ca nên đọc và ca phải nhường cho model.
- **Sửa theo lỗi quan sát thật**: các luật ở 3.9 phần lớn xuất phát từ lỗi chủ dự án gặp khi dùng giao diện (đọc lại lượt từ DB demo), có test tái hiện trước khi sửa.
