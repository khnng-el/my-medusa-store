# Live pilot qua gateway OpenAI-compatible (PL12-S9)

Trạng thái 20/10/2026: smoke 3/3 đạt và pilot dev B0/B1/B2 (10 case, một lần chạy) đã chạy, đã dùng 195/300 lần gọi (85 pilot đầu + 25 chẩn đoán + 85 lượt sau khi sửa C1-C3); xem [S9](../evidence/2026-10-20-PL-12-S9.md) và [S12](../evidence/2026-10-20-PL-12-S12.md). Protocol: [evaluation-protocol](../report/evaluation-protocol.md). Không có kết quả chất lượng nào được claim.

## Cấu hình

Gateway: `https://9router.pmai.space/v1` (router của bên thứ ba: prompt và key đi qua đó). Model chính cho pilot và các lần chạy chính thức: **`alitp-intl/deepseek-v4.1-flash`** (B0/B1/B2 phải dùng cùng một model). Hai model còn lại (`cx/gpt-6.1-sol`, `ag/gemini-3.8-flash-high`) nằm trong danh sách cho phép nhưng chưa dùng. Pricing của gateway **chưa xác minh** nên chi phí tiền để `null`; chỉ đếm số lần gọi.

1. Tạo `apps/backend/.env.gateway` từ `apps/backend/.env.gateway.template` (file này bị gitignore) và điền `AI_GATEWAY_API_KEY`. **Không dán key vào chat, không commit.**
2. Chỉ năm tên biến trong file đó được đọc; `.env` chính không phải sửa.
3. `AI_GATEWAY_MAX_MODEL_CALLS` là trần bắt buộc (nâng từ 300 lên 1400 ngày 22/10/2026 theo ý chủ dự án "vừa đủ để hoàn thành": đã dùng 195, held-out ≈1050, lượt dev ≈150, dự phòng ≈5%), không có giá trị mặc định.

## An toàn đã chốt trong code (`gateway-provider.ts`)

- URL: https, tên miền DNS, path đúng `/v1`, không credential/query/fragment/port, không IP/localhost; `redirect: "error"`.
- Model phải thuộc danh sách 3 ID đã duyệt; request không có trường riêng của DeepSeek (`thinking`).
- **Sổ đếm bền vững** `ai-evals/budget/gateway-ledger.jsonl`: mỗi lần thử (kể cả lỗi và retry) ghi một dòng `{ts, model}` **trước** khi gọi; vượt trần thì dừng trước khi gọi, trần tính cộng dồn qua mọi lần chạy và mọi process. Sổ không chứa key, prompt hay phản hồi; file hỏng thì dừng (fail-closed). Sổ được commit làm bằng chứng chi tiêu.
- **Model do gateway báo** (`reportedModels`) được ghi riêng với model yêu cầu, vì router có thể đổi model phía sau; run manifest/summary ghi cả hai để phát hiện và công khai việc thay thế.
- Lỗi chỉ trả mã an toàn (`auth`, `rate_limit`, `upstream`, `network`, `invalid_response`, `truncated`, `timeout`, `budget_exceeded`); không rò key hay nội dung.

## Quy trình

1. **Smoke** (3 lần gọi): `pnpm run ai:gateway-smoke` từ `apps/backend`. Kiểm: JSON thuần, tool call, vòng tool-result, có `usage` không, model được báo. Kết quả quyết định các điều chỉnh (ví dụ gateway có chấp nhận `response_format` cùng `tools` không).
2. **Pilot dev**: chạy B0, B1, B2 trên cùng tập dev case nhỏ (`pnpm run ai:eval -- --configuration B0|B1|B2 --limit 10`, dev only, không đụng held-out). Mỗi lần chạy ghi `ai-evals/runs/<runId>/`; dừng và báo cáo nếu chạm trần.
3. **Review**: chọn mẫu audit bằng `ai:review audit-sample`, ghi review record theo [review-rubric](review-rubric.md); phân tích lỗi thô, không sửa kết quả.
4. Chỉ sau pilot mới điền các mục `pending` của protocol (model, generation, ceilings, tool/prompt versions, seed audit) và sinh lại manifest B0/B1/B2 cùng lúc; held-out **không** chạy trước freeze.

## Chẩn đoán lỗi và chạy lặp (PL12-S11)

- **Chẩn đoán khi lỗi:** lượt nào lỗi hoặc không đạt ràng buộc cứng sẽ có trường `diagnostics` trong bản ghi run: tối đa 8 lần trao đổi gần nhất, mỗi lần chỉ gồm 60 ký tự đầu của system prompt, tên tool, đầu vào cuối cắt 700 ký tự, đầu ra cắt 900 ký tự và tham số tool cắt 400 ký tự, hoặc mã lỗi an toàn. Không lưu toàn bộ system prompt, mô tả/schema tool, key hay lỗi thô. Lượt đạt không có trường này. Lần sau chẩn đoán không cần chạy lại tốn lần gọi.
- **Tổng hợp nhiều lần chạy:** `pnpm run ai:pilot-summary -- --latest N` (từ `apps/backend`, chỉ đọc, từ chối run held-out) in cho mỗi cấu hình: tỷ lệ đạt từng lần, trung bình/nhỏ nhất/lớn nhất, số lần gọi model, kết quả từng case qua các lần và **danh sách case không ổn định** (kết quả đạt/không đạt khác nhau giữa các lần). Chỉ một lần chạy thì `instabilityMeasured` là `false` và không được nói về độ ổn định. "Đạt" chỉ là ràng buộc cứng tự động, không phải task success.
- **Ngân sách cho chạy lặp:** một lượt đủ ba cấu hình trên 10 case dev tốn khoảng 82 lần gọi (pilot đầu: 28 + 31 + 23). Sổ hiện **195/300** (còn 105). Chạy lặp đủ để đo dao động và tổng quát hóa cần nâng trần (ví dụ 600); việc nâng trần là quyết định của bạn. `ai:pilot-summary` chỉ gom các run cùng phiên bản prompt.

## Giới hạn

Runner TypeScript trên fixture demo (24 sản phẩm), không phải đường chạy production Python; provider Python hiện vẫn chỉ hỗ trợ DeepSeek (chưa có hỗ trợ gateway ở đó). Tool calling qua gateway chưa được kiểm cho tới khi chạy smoke. Số lần gọi thật phụ thuộc retry và độ dài hội thoại; trần 300 là trần cộng dồn của cả pilot.
