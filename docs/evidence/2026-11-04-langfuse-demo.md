# Langfuse trên bản demo, 04/11/2026

Một lần chạy cục bộ để cho thấy lớp quan sát (PL09-S1, [observability](../implementation/observability.md)) hoạt động trên **bản demo thật** (catalog 240 sản phẩm, B2, 6 lượt gửi qua API công khai). Đây là minh họa, không phải đo hiệu năng và không phải kết quả đánh giá. Raw: [logs/2026-11-04-langfuse-demo](logs/2026-11-04-langfuse-demo/).

## Đã làm

1. `apps/ai-service/scripts/langfuse_local.py start`: dựng Langfuse 3.137.0 (web, worker, PostgreSQL 17.6, Redis 7.2.10, ClickHouse 25.3.6.56, MinIO) trong namespace riêng, cổng `127.0.0.1:13090`. Readiness: health 200, API trace có xác thực 200, cả 6 container chạy, 4 container có healthcheck đều healthy ([langfuse-readiness.json](logs/2026-11-04-langfuse-demo/langfuse-readiness.json)). Thông tin đăng nhập do script sinh, nằm trong file trạng thái tạm (đường dẫn ở `langfuse-owned-path.txt`), **không ghi trong báo cáo**.
2. `scripts/catalog/demo-ui.sh` nay chuyển tiếp `AI_TELEMETRY_MODE`, `AI_LANGFUSE_URL`, `AI_LANGFUSE_PUBLIC_KEY`, `AI_LANGFUSE_SECRET_KEY` cho dịch vụ Python và Medusa khi có trong môi trường (mặc định vẫn `off`). Chạy qua `langfuse_local.py run -- scripts/catalog/demo-ui.sh up`; cả hai tiến trình báo `AI_TELEMETRY_MODE=metadata`.
3. Gửi 6 lượt thật; đọc lại bằng REST API của Langfuse.

## Kết quả

Langfuse nhận **6 trace, mỗi lượt một trace**, 8 đến 14 span mỗi trace, đúng chuỗi `Medusa → Python → Medusa` như thiết kế:

| Lượt gửi | Tổng (ms) | Các span chính (ms) | Gọi model |
|---|---|---|---|
| `áo sơ mi nam size M dưới 30 đô` (lượt đầu sau khởi động) | 1186 | coordinator 6, product 1073 | không |
| `áo sơ mi nam` | 225 | coordinator 3, product 135 | không |
| `so sánh cái 1 và 2` | 121 | coordinator 5, product 53 | không |
| `giày thể thao nam` (ngoài phạm vi) | 42 | coordinator 1, không có product | không |
| `chính sách đổi trả thế nào` | 3216 | support 1610, **model 1592** | 1 span `model` |
| câu đầm đi đám cưới (câu tự do) | 2324 | coordinator 1941, **model 1925**, product 192 | 1 span `model` |

Điều trace cho thấy, khớp với phần giải thích "luật trước, mô hình khi cần": các lượt luật đọc trọn **không có span `model`**; chỉ lượt chính sách và lượt câu tự do có đúng một span `model`. Lượt ngoài phạm vi chỉ qua coordinator rồi kiểm chứng. Dòng đầu tiên chậm hơn vì là lượt đầu sau khi khởi động lại.

Cấu trúc một trace (lượt chính sách): `medusa.turn → medusa.dispatch → python.turn → agent.coordinator → handoff → agent.support → tool, model → validation → … → medusa.validation → medusa.commit`.

**Riêng tư:** payload lấy về ([traces-sanitized.json](logs/2026-11-04-langfuse-demo/traces-sanitized.json)) không có trường input hay output; không tìm thấy chữ nào của nội dung câu hỏi hay câu trả lời (kiểm: "áo sơ mi", "đầm", "chính sách", "giày", "đổi trả", "so sánh"). Span `model` chỉ mang trường đã nằm trong allowlist: `attempt`, `attributes`, `configurationId`, `costState`, `durationMs`, `inputTokens`, `outputTokens`, `promptVersion`.

Số lần gọi model: 2 (sổ 1491 → 1493, trần 1770).

## Giới hạn

- Sáu lượt, một lần chạy; thời gian là một mẫu, không phải phân bố. Không dùng để so sánh B0/B1/B2 và không cộng gộp với held-out.
- Kiểm tra bằng REST API; ảnh chụp dashboard trong trình duyệt chưa chụp lần này (lần 14/10 đã có walkthrough, xem [PL-09-S1](2026-10-13-PL-09-S1.md)).
- `costState` luôn `unknown` (giá gateway chưa xác minh, BL-09), nên Langfuse không hiện chi phí tiền.
- Langfuse/Docker chưa nằm trong CI (BL-19). Chỉ chạy trên máy phát triển, không phải triển khai thật.
- Con trỏ trạng thái `docs/evidence/logs/2026-10-13-pl09-s1/langfuse-owned-path.txt` đang trỏ tới lần chạy này và sẽ được trả về bản cũ khi chạy `langfuse_local.py stop`. `docker-preflight.json` của 13/10 giữ nguyên; bản mới nằm trong thư mục log 04/11.

## Dọn dẹp

```bash
uv run --project apps/ai-service --frozen python apps/ai-service/scripts/langfuse_local.py stop
```

Lệnh này tắt đúng namespace do script tạo, xóa volume của nó và ghi `langfuse-cleanup.json`. Sau đó khởi động lại demo bình thường (`scripts/catalog/demo-ui.sh up`, telemetry mặc định tắt).
