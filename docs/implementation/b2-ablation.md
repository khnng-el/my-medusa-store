# B2: multi-agent bỏ Advisor riêng (PL12-S3)

Trạng thái 20/10/2026: engineering scoped đã implement và test; **chưa có live run, chưa có kết quả chất lượng**. Protocol: [evaluation-protocol](../report/evaluation-protocol.md).

## Định nghĩa

B2 giữ nguyên Coordinator, Product, Support và validator của B1; chỉ bỏ **một** thành phần: lời gọi model của Advisor. Phần việc của Advisor (chọn sản phẩm, quyết định chế độ, chọn claim chính sách) được thay bằng quy tắc cố định trong code (`apps/backend/src/lib/ai/no-advisor.ts`, version `no-advisor-composer-v1`), và câu trả lời vẫn đi qua `renderAdvisorEvidence` cùng `validateChatResult` như B1.

| Nhánh | B1 | B2 |
|---|---|---|
| clarify | Coordinator hỏi lại | giống B1 |
| policy | Support quyết định claim bằng model | **giống B1** |
| product | Product, rồi Advisor (model) chọn sản phẩm | Product, rồi code chọn |
| combined | Product + retrieve policy, rồi Advisor chọn sản phẩm và claim | Product + retrieve policy, rồi code soạn |

Quy tắc của code (công khai để phân tích ablation):

- **Chọn sản phẩm:** theo thứ tự evidence mà Product trả về, lấy báo giá đầu tiên đủ điều kiện (ngân sách, thuộc tính) của từng sản phẩm, tối đa `limit`. Không xếp hạng lại.
- **Chế độ:** `compare` nếu người dùng nêu rõ từ hai `productIds` trở lên, ngược lại `recommend`.
- **Trạng thái:** `selected` nếu có sản phẩm đủ điều kiện; `no-match` nếu có báo giá nhưng không cái nào đủ điều kiện; `insufficient` nếu không có báo giá.
- **Chính sách trong combined:** các passage đã retrieve (đã qua ngưỡng liên quan của BM25) được gắn làm claim với độ phủ `partial`, không bao giờ `supported`, vì không agent nào đánh giá passage có trả lời đúng câu hỏi hay không. Câu trả lời có kèm dòng "chỉ hỗ trợ một phần".

## Ceiling và công bằng

Cùng trần ngân sách với B1 (4 lần gọi model, 6 tool, deadline 20 giây). B2 dùng 3 lần gọi model ở nhánh product và combined (B1 dùng 4), nên chi phí thấp hơn là kết quả của ablation chứ không phải do trần khác. Phần so sánh chi phí phải báo số lần gọi thực tế, không chỉ trần.

## Trace

Chỉ có handoff Coordinator tới Product/Support (cạnh product tới advisor không tồn tại ở B2). Bản ghi `validation` mang `configurationId: "B2"`, `adviceStatus`, `selectionCount`. Không có sự kiện nào mang `agent: "advisor"`.

## Chạy

```bash
cd apps/backend
pnpm run ai:eval -- --validate --configuration B2        # sinh ai-evals/manifests/pl12-b2-split-v1.json, không gọi model
pnpm run ai:eval -- --offline-smoke --configuration B2   # scripted, không phải kết quả chất lượng
```

## Giới hạn

- Chỉ có trong runner TypeScript dùng cho đánh giá; **runtime Python production không có chế độ B2**. Muốn đánh giá B2 trên đúng đường chạy production cần port riêng và test tương đương.
- Quy tắc code là một lựa chọn thiết kế; kết quả B2 so với B1 chỉ nói về đúng quy tắc này, không về mọi cách bỏ Advisor.
- Manifest B0/B1 (06/10) đã lệch hash với source hiện tại (lockfile, retrieval, semantics, prompt, handoff), nên `--offline-smoke --configuration B1` hiện báo `configuration` vì hash không khớp. Đây là trôi có sẵn từ các đợt trước, không do B2; sinh lại manifest B0/B1/B2 cùng lúc trước freeze.
- Scripted offline provider chỉ chứng minh luồng chạy, không chứng minh chất lượng.
