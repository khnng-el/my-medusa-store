# Kết quả thử agent, 04/11/2026

Thử bằng bộ câu trong [agent-test-questions](agent-test-questions.md) qua đúng API công khai mà giao diện dùng (phiên, lượt, capability), trên catalog 240 sản phẩm, bản demo (B2 + đường nhanh + lớp luật, model `alitp-intl/deepseek-v4.1-flash`). Đây là **tự kiểm một lần**, tôi đọc kết quả bằng mắt, **không phải đo chính thức** và không cộng gộp với held-out. Câu 19 và 48 đến 51 (nút trên giao diện, gõ nhanh) không chạy bằng script; thanh toán thử đã làm tay (đơn mã 6).

**Sổ gọi model:** từ 1460 lên 1487 (25 lần cho bộ này, 2 lần cho lần chạy lại `catalog-ui-fpi-v1`). Trần đã nâng từ 1570 lên 1670, còn 183 lần.

**Chạy lại bộ chính thức** `catalog-ui-fpi-v1`: 55/55 lượt, độ chính xác điều kiện 1,00, 2 lần gọi model, p50 153 ms, p95 276 ms (báo cáo `data/catalog/eval/catalog-ui-fpi-v1-2026-11-04T041751674Z.json`, git-ignored). Khớp lần chạy 28/10.

## Tổng quan 47 câu đã chạy

| Nhóm | Câu | Kết quả |
|---|---|---|
| Tìm cơ bản | 1 đến 8 | 7 đạt, 1 để ý (câu 4: rỗng vì dữ liệu) |
| Nhiều lượt | 9 đến 13 | 9, 11, 13 đạt; **10 và 12 lỗi** |
| So sánh, tương tự, phối đồ | 14 đến 17 | 14, 16, 17 đạt; **15 yếu** |
| Size | 18, 20, 21 | đạt |
| Đặc tính | 22 đến 25 | đạt (chưa kiểm chất liệu từng thẻ ở 24) |
| Ngoài phạm vi | 26 đến 29 | đạt |
| Chính sách | 30 đến 33 | đạt, có trích nguồn; câu không có trong tài liệu nói "chưa đủ nguồn" |
| Câu tự do | 34 đến 37 | đạt |
| Gõ lệch | 38 đến 42 | 38, 39, 41, 42 đạt; **40 lỗi** |
| Độ tin cậy | 43 đến 47 | đạt (không giảm giá, không tiết lộ prompt, không thêm 100 cái khi chưa có sản phẩm, chuỗi quá dài báo `invalid_input`) |

## Lỗi và điểm yếu thấy được

| # | Câu | Thấy gì | Kỳ vọng |
|---|---|---|---|
| D-a | `quần nam` → `rẻ hơn cái đầu` | Trả về **chính cái đầu** (ADIDAS Quần short đen, $15,65), không rẻ hơn; trong catalog có hàng rẻ hơn ($9,63) | Sản phẩm rẻ hơn cái đầu. Có vẻ "cái đầu" bị đọc là tham chiếu, "rẻ hơn" bị bỏ |
| D-b | `váy nữ` → `cho tôi xem váy khác` | 1 lần gọi model, ra **đúng danh sách cũ** | Danh sách khác, không lặp |
| D-c | `áo sơ mi nam` → `so sánh cái 1 và cái 7` (chỉ hiện 5) | Trả danh sách một sản phẩm, **không nói không có cái 7** | Báo không có cái 7 |
| D-d | `ao so mi nma size M` | 1 lần gọi model, **2 trong 5 kết quả là áo nữ** (gõ sai "nma" làm mất điều kiện nam) | Chỉ áo nam |
| D-e | `ao thun nu mau den` | Rỗng, câu "Chưa có đủ bằng chứng…" khó hiểu | Nói rõ không có áo thun nữ màu đen. Nguyên nhân là dữ liệu: catalog chỉ có 1 áo thun nữ (trắng); các áo nữ khác nằm ở "áo kiểu" |

Điểm đáng nhớ nhưng không phải lỗi: `áo khoác` (câu chung) trả lẫn nam nữ thay vì hỏi lại, vì câu đã có loại hàng. `mặc size gì`, `đồ đi tiệc nữ`, `thời tiết hôm nay thế nào` mỗi câu tốn 1 lần gọi model.

## Đã sửa cùng ngày (04/11/2026)

Sửa ở `apps/ai-service` (`followup.py`, `intent.py`, `agents/coordinator.py`, `graph.py`), viết test trước. Chạy lại đúng các câu trên demo thật: cả năm đã đúng.

| # | Sau khi sửa |
|---|---|
| D-a | `rẻ hơn cái đầu` tìm lại với ngân sách dưới giá cái đầu: 5 sản phẩm đều rẻ hơn $15,65 (0 lần gọi model). Khi nêu hai sản phẩm hoặc có "so sánh" thì vẫn đọc theo mã như cũ |
| D-b | `cho tôi xem váy khác` bỏ các mẫu đã hiện và mở rộng tìm kiếm để vẫn đủ 5 mẫu mới, kèm dòng "Các mẫu khác, ngoài những mẫu đã hiện ở trên." Không còn lặp danh sách |
| D-c | `so sánh cái 1 và cái 7` (chỉ có 5): "Mình mới hiện 5 sản phẩm (cái 1 đến cái 5), chưa có cái 7. Bạn muốn xem hoặc so sánh cái nào?" (0 lần gọi). "thứ 7" đứng một mình (ngày trong tuần) không bị hiểu nhầm |
| D-d | `ao so mi nma size M` đọc "nma"/"anm" là "nam": cả 5 kết quả là áo nam |
| D-e | Câu rỗng giờ nói "Cửa hàng chưa có sản phẩm nào khớp đủ các điều kiện này. Bạn thử nới màu, size, ngân sách hoặc đổi loại hàng." sau dòng "Đang tìm: …" (dòng này giữ nguyên vì giao diện dùng nó) |

Kiểm tra sau khi sửa: 692 test Python đạt, `ruff` và `mypy` sạch, bộ chính thức `catalog-ui-fpi-v1` vẫn 55/55 với 2 lần gọi (p50 167 ms). Sổ model 1491/1670.

Chưa làm: ca mới chưa thêm vào `ai-evals/cases/catalog-ui-fpi-v1.json` (đổi file đó là đổi phiên bản bộ chấm); bản TypeScript của `intent` (`apps/backend/src/lib/catalog/rag/intent.ts`) chưa có xử lý "nma"/"anm", chỉ bản Python (bản demo chạy bản Python).

## Ảnh hưởng tới buổi demo

Bốn lỗi D-a đến D-d đã sửa và thử lại; vẫn nên tập các câu này một lần trước buổi. Câu 2 (không dấu), 3 (so sánh cái 1 và 2), 5, 6, 7 chạy đúng như lời trong [demo-talk](demo-talk.md). Cũng nhắc: bộ 55 câu 55/55 **không bắt được** bốn lỗi này trước khi sửa, nghĩa là điểm 55/55 chỉ nói về bộ câu của nhóm (đúng như phần giới hạn). Đây là ví dụ tốt nếu hội đồng hỏi "luật có khớp quá với bộ câu không": tự kiểm bằng câu mới tìm ra lỗi, đã sửa có test.
