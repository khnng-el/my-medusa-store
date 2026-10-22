# 3. Thiết kế hệ thống

Bản nháp 20/10/2026, khớp code đến commit trên nhánh `feat/p00-foundation`. Chi tiết hợp đồng: [architecture](../implementation/architecture.md), [agent-cards](../implementation/agent-cards.md), [business-semantics](../implementation/business-semantics.md).

## 3.1 Thành phần và ranh giới tin cậy

| Thành phần | Công nghệ | Trách nhiệm |
|---|---|---|
| Storefront | Next.js | Giao diện chat (thẻ sản phẩm, nguồn, lỗi) và cài đặt sở thích; chỉ gọi API server, key và capability nằm phía server |
| Medusa backend | TypeScript | **Authority**: xác thực khách và kênh bán, phiên hội thoại, quota, đặt trước lượt (reservation), cam kết kết quả, công cụ catalog/commerce đọc đúng region/channel |
| Dịch vụ AI | Python (FastAPI, LangGraph) | Đồ thị agent, gọi model, kiểm chứng đầu ra; chỉ nhận ngữ cảnh do Medusa cấp qua envelope có lease và token |
| Model | LLM qua adapter | Chỉ nằm trong provider; không có quyền công cụ ngoài danh sách theo vai trò |
| Lưu trữ | PostgreSQL (và Qdrant tùy chọn) | Phiên/tin nhắn/sở thích ở Medusa; chỉ mục chính sách ở Qdrant; checkpoint tùy chọn ở DB riêng |

Nguyên tắc: **Medusa quyết định ai được làm gì, Python chỉ thực thi trong phạm vi được cấp**. Đầu vào từ người dùng, từ tool và từ model đều là dữ liệu không tin cậy.

## 3.2 Một Coordinator và ba chuyên viên

Chỉ một điểm điều hướng: **Coordinator** chọn nhánh `clarify`, `product`, `policy` hoặc `combined`; LangGraph/orchestrator là mã chạy đồ thị đã kiểm tra, không phải agent thứ hai. Validator là mã, không phải role thứ năm. **Không phải mọi lượt gọi đủ bốn vai trò.**

```mermaid
flowchart LR
  U[Câu hỏi] --> C[Coordinator]
  C -->|clarify| F[Finalize + validator]
  C -->|product| P[Product]
  C -->|policy| S[Support]
  C -->|combined| P
  P -->|product| A[Advisor]
  P -->|combined| S
  S -->|policy| F
  S -->|combined| A
  A --> F
```

| Nhánh | Vai trò tham gia | Số lần gọi model (B1) | Ghi chú |
|---|---|---|---|
| clarify | Coordinator | 1 | hỏi lại hoặc chào |
| product | Coordinator, Product, Advisor | 4 (Product dùng 2 vòng tool) | Product lấy facts/quotes, Advisor chọn và diễn đạt |
| policy | Coordinator, Support | 3 | Support truy xuất và chọn claim có trích dẫn |
| combined | cả bốn | 4 | Support chỉ truy xuất, Advisor tổng hợp sản phẩm và chính sách |

Số lần gọi lấy từ các test kịch bản (`test_graph.py`, `orchestrator.unit.spec.ts`); trần là 4 lần gọi model, 6 lần gọi tool và 20 giây mỗi lượt.

## 3.3 Ba cấu hình thực nghiệm

| Cấu hình | Nội dung | Khác biệt |
|---|---|---|
| B0 | một agent dùng cùng công cụ và dữ liệu | không tách vai trò |
| B1 | Coordinator + Product + Support + Advisor | đầy đủ |
| B2 | B1 bỏ lời gọi model của Advisor; bộ soạn bằng mã (`no-advisor-composer-v1`) chọn theo thứ tự evidence và gắn nguồn chính sách ở mức `partial` | ablation đúng một thành phần; validator giữ nguyên |

Cả ba dùng chung công cụ, dữ liệu, model, retrieval, trần ngân sách và validator ([b2-ablation](../implementation/b2-ablation.md)). Cấu hình là cài đặt triển khai, không chọn theo request.

## 3.4 Hợp đồng và kiểm chứng đầu ra

- **Ngữ nghĩa thương mại có phiên bản** (`commerce-semantics-v2`): product và variant, giá theo số lượng, ngân sách `lt/lte` và phạm vi `unit/total`, tiền tệ, tồn kho `available/unavailable/unknown`.
- **Handoff có kiểu** (`ai-handoff-v1`): người gửi, người nhận, trạng thái, bằng chứng; chỉ các cạnh hợp lệ trong đồ thị.
- **Validator bằng mã**: ID sản phẩm phải nằm trong bằng chứng, giá phải khớp quote, trích dẫn phải khớp passage được cấp, kênh và tiền tệ đúng ngữ cảnh. Khi thiếu dữ liệu thì nói thiếu, không suy đoán.
- **Chính sách và RAG**: retrieval BM25 mặc định, E5/Qdrant tùy chọn; chỉ mục có phiên bản và phạm vi theo kênh; không có nguồn thì nói chưa có thông tin.

## 3.5 Phiên, bộ nhớ và độ tin cậy

- **Phiên phía server**: khách đã đăng nhập hoặc khách ẩn danh có capability; quyền sở hữu kiểm ở Medusa trước khi có bất kỳ model call nào; replay trả kết quả đã cam kết, không gọi lại model.
- **Đặt trước lượt** (reservation): ngân sách và hạn chót bền vững ở Medusa, cam kết nguyên tử, không khẳng định "exactly-once" với model phía trên.
- **Bộ nhớ sở thích** ([python-memory-runbook](../implementation/python-memory-runbook.md)): chỉ khách đăng nhập đã đồng ý, theo kênh bán, có TTL 1 đến 30 ngày, xóa khi rút đồng ý hoặc hết hạn; chỉ **Advisor** nhận gợi ý xếp hạng, không đổi điều kiện hiện tại. Mặc định tắt.
- **Checkpoint tùy chọn**: chỉ lưu tiến trình (không lưu nội dung hội thoại), mặc định tắt.

## 3.6 Quan sát và vận hành

Trace đã làm sạch (không lưu nội dung) xuất ra Langfuse loopback khi bật ([observability](../implementation/observability.md)); container staging local với gateway TLS, Postgres, Redis, Qdrant; sao lưu/khôi phục và rollback đã thử cục bộ ([container-runbook](../implementation/container-runbook.md)); CI trên GitHub chạy unit, kiểu, lint, các suite DB và các suite khởi động service Python ([ci-runbook](../implementation/ci-runbook.md)).

## 3.7 Điều chưa chứng minh

Thiết kế mô tả hành vi đã kiểm bằng test và chạy cục bộ. Chưa có bằng chứng về chất lượng trên dữ liệu thật, trên model khác, hay về triển khai thật ngoài máy phát triển; xem [limitations](limitations.md).
