# 4. Triển khai và đóng góp so với starter

Bản nháp 20/10/2026. Số liệu quy mô đo bằng `git ls-files` tại thời điểm này (đếm dòng các file `.ts/.tsx/.py/.cjs/.mjs/.sh/.yaml/.json`, bỏ lock, run đã commit, evidence và fixture JSON) và sẽ cũ dần; mục đích là cho thấy cỡ công việc, không phải thước đo chất lượng.

## 4.1 Phần thuộc về Medusa starter (không tính là đóng góp)

Catalog, variant, giá theo region và tồn kho, giỏ hàng, thanh toán (Stripe), xác thực khách, trang quản trị, và storefront Next.js nền đều do [Medusa DTC starter](https://github.com/medusajs/dtc-starter) cung cấp (remote `origin` của repo). Đồ án **không** viết lại các chức năng đó mà dùng chúng qua module service, `query.graph` và API công khai.

## 4.2 Đóng góp của đồ án

| Khu vực | Đường dẫn | Nội dung | Quy mô |
|---|---|---|---|
| Dịch vụ AI (Python) | `apps/ai-service/src/medusa_ai` | Đồ thị LangGraph, bốn agent, composer B2, grounding, handoff, retrieval BM25/E5, bridge tới Medusa (lease, token, replay), checkpoint tùy chọn, bộ nhớ, quan sát, provider | ~6,4 nghìn dòng; test ~5,7 nghìn |
| Logic AI phía Medusa/đánh giá (TypeScript) | `apps/backend/src/lib/ai` | Hợp đồng và ngữ nghĩa thương mại, adapter catalog/commerce/knowledge, validator, runner đánh giá, provider gateway, công cụ review/protocol/memory-cases | ~5,7 nghìn dòng; test ~4,9 nghìn |
| Hội thoại và API | `apps/backend/src/modules/ai-conversation`, `workflows/ai-*`, `api/store/ai`, `api/internal`, `jobs/ai-*` | Module phiên/tin nhắn/sở thích, workflow phiên và lượt (đặt trước, replay, cam kết), route công khai và nội bộ, job dọn dẹp | ~2,2 nghìn dòng |
| Giao diện | `apps/storefront/src/modules/chat`, `lib/ai-ui`, `lib/data/ai-chat.ts`, trang `(assistant)`, `e2e`, `tests` | Chat, thẻ sản phẩm, nguồn, cài đặt sở thích, E2E trình duyệt | ~1,9 nghìn dòng |
| Tích hợp và đánh giá | `apps/backend/integration-tests`, `ai-evals` | Suite tích hợp trên Medusa + PostgreSQL (+ Python), bộ 120 kịch bản + 23 case memory, manifest, protocol | ~7,4 nghìn dòng test tích hợp; 60/60/23 case |
| Catalog thật và RAG sản phẩm (bổ sung 23/10/2026) | `apps/backend/src/lib/catalog`, `src/scripts/catalog-*.ts`, `scripts/catalog`, `infra/catalog`, `ai-evals/cases/catalog-retrieval-*.json` | Tải và lọc Amazon Fashion, dịch có kiểm tra từng sản phẩm, nạp vào Medusa demo có chốt chặn, chia đoạn, chỉ mục Qdrant có phiên bản, truy xuất lai và độ bền, `RagCatalog` cho agent, đánh giá truy xuất | ~1,2 nghìn dòng; test ~0,4 nghìn dòng (5 file) |
| Vận hành | `infra`, `scripts/ci`, `.github/workflows/ci.yaml`, `apps/*/Dockerfile` | Compose staging, observability, sao lưu/khôi phục, CI và công cụ chạy an toàn | ~2,7 nghìn dòng |
| Tài liệu | `docs` | Thiết kế, runbook, evidence, báo cáo | 200+ file Markdown |

Ghi chú: một phần logic AI tồn tại hai bản. Bản **TypeScript** là baseline/orchestrator ban đầu và hiện phục vụ runner đánh giá; bản **Python** là runtime AI được chọn cho đường chạy production (quyết định 07/10/2026). Số dòng TypeScript vì vậy không phải toàn bộ "phần đang chạy" của sản phẩm.

## 4.3 Kiểm thử và kiểm chứng

Số liệu tại 20/10/2026, trừ dòng unit backend cập nhật 22/10/2026 (các con số mới nhất ghi ở [progress](../implementation/progress.md)):

| Lớp | Số lượng | Ghi chú |
|---|---|---|
| Unit backend (Jest) | 612 test, 53 suite (22/10/2026) | không cần DB |
| Unit Python (pytest) + ruff + mypy | 439 test | chặn TCP/DNS trong test |
| Unit storefront | 8 test | `node --test` |
| Suite DB (Medusa + PostgreSQL riêng) | 5 mode, 87 test | foundation, adapters, product, advisor, memory-cases |
| Suite khởi động service Python thật | 11 mode, 154 test | provider double loopback |
| Browser E2E (Playwright), Langfuse, Qdrant/E5 | chạy cục bộ | chưa nằm trong CI |
| CI GitHub | 4 job (node, python, db, db-python) | đã chạy thật trên PR #1 |

Mỗi đợt có evidence riêng ở `docs/evidence/` với lệnh, kết quả, sai sót và giới hạn; các đợt có dọn dẹp đối chiếu Docker và DB về baseline.

## 4.4 Nguyên tắc triển khai đáng nêu

- **Tách engineering và live acceptance**: test và fixture không thay thế kết quả với model thật.
- **Không ghi đè bằng chứng thô**: run, manifest cũ và ledger giữ nguyên; thay đổi hành vi có phiên bản mới.
- **Mặc định an toàn**: bộ nhớ, checkpoint và export trace tắt mặc định; mọi cấu hình nhạy cảm (B2, gateway, checkpoint) là cài đặt triển khai do server đọc, không bao giờ chọn theo request.
- **Fail-closed**: cấu hình sai hay lệch phiên bản (Medusa và Python không cùng cấu hình, ledger hỏng, trần lần gọi) dừng thay vì chạy tiếp.
- **Trung thực về giới hạn**: mỗi evidence có mục giới hạn và sai sót; xem [limitations](limitations.md).
