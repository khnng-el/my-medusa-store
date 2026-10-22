# Hỏi đáp trực tiếp với agent (demo đồ án chuyên ngành)

Chạy từ `apps/backend`. Dữ liệu là **24 sản phẩm demo tiếng Việt** và 10 đoạn chính sách trong `src/lib/ai/fixtures/` (không phải catalog thật của cửa hàng). Model chạy qua gateway cấu hình trong `apps/backend/.env.gateway` (không commit, không dán key vào chat).

```bash
pnpm run ai:ask -- "Tìm áo thun trắng dưới 30 USD"          # một câu, cấu hình B2 (mặc định)
pnpm run ai:ask -- --configuration B0 "Chính sách đổi trả là gì?"
pnpm run ai:ask -- --configuration B1                        # không có câu: hỏi nhiều lượt, dòng trống để thoát
```

- Cấu hình: B0 một agent, B1 multi-agent đầy đủ, B2 bỏ Advisor riêng. B1 chậm hơn (nhiều lượt gọi, dễ chạm trần 20 s); với demo nên dùng B2 hoặc B0.
- Mỗi câu tốn khoảng 3-5 lần gọi model, tính vào sổ `ai-evals/budget/gateway-ledger.jsonl` và dừng ở trần `AI_GATEWAY_MAX_MODEL_CALLS`. Sổ đã gần hết trần (xem lệnh dưới); muốn hỏi thêm phải nâng trần có chủ đích.
- Gợi ý câu hỏi cho buổi bảo vệ: "Tìm quần jeans xanh dưới 50 USD", "Giao hàng mất bao lâu?", "Tôi muốn mua áo dưới 30 EUR" (agent hỏi lại vì lệch tiền tệ), "So sánh túi đeo chéo nâu và balo xanh".
- Kiểm tra số lần gọi còn lại: `wc -l ../../ai-evals/budget/gateway-ledger.jsonl` (đã dùng) so với trần trong `.env.gateway`.

Giới hạn: dữ liệu giả lập, không đọc DB Medusa; không có giao diện web trong lệnh này (giao diện chat của storefront dùng đường Python và provider DeepSeek, xem [python-ai-runbook](../implementation/python-ai-runbook.md)).
