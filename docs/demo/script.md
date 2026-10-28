# Kịch bản demo (10 đến 12 phút)

Bản 26/10/2026, khớp `main` sau PR #44 (bản 20/10 trước đó dùng fixture 24 sản phẩm và CLI). Demo chạy trên **giao diện cửa hàng** với catalog 240 sản phẩm thời trang có ảnh ([real-catalog-runbook](../implementation/real-catalog-runbook.md)); trợ lý là B2 với định tuyến lai ([design](../report/design.md) 3.9). Key chỉ nằm trong `apps/backend/.env.gateway`, không hiển thị khi demo. Nói rõ ngay từ đầu: tồn kho là dữ liệu tổng hợp, chính sách là tài liệu demo.

## Chuẩn bị trước buổi (không tính vào thời lượng)

1. Catalog demo đã dựng một lần bằng `scripts/catalog/setup.sh` (Postgres, Qdrant, nạp sản phẩm, chỉ mục). Trước buổi: `scripts/catalog/demo-ui.sh up`, rồi `scripts/catalog/demo-ui.sh status` (ba dòng 200), mở `http://localhost:8000/us/assistant`.
2. **Sổ gọi model**: các câu dưới đây tốn tổng cộng khoảng 3 lần gọi (câu 4, câu 7 và một lần dự phòng). Ngày 28/10 trần là 1470, đã dùng 1460: còn 10 lần cho buổi tập và buổi bảo vệ. Kiểm `wc -l ai-evals/budget/gateway-ledger.jsonl` so với trần `AI_GATEWAY_MAX_MODEL_CALLS`; thiếu thì xin nâng trần trước buổi, không nâng trong buổi.
3. Chạy thử toàn bộ kịch bản một lần (các câu đi đường nhanh không tốn lần gọi nào). Muốn chắc chắn không tốn lần gọi khi tập: `CATALOG_NO_MODEL=1 scripts/catalog/demo-ui.sh up` (câu 4 và 7 sẽ báo lỗi ở chế độ này), rồi khởi động lại không có biến này trước buổi. Video dự phòng ghi bằng `node scripts/catalog/demo-video.mjs` (thêm `--with-model` khi đã nâng trần để có câu 4 và 7); xem [runbook](../implementation/real-catalog-runbook.md). Quay video lần chạy thử làm **phương án dự phòng** khi gateway chậm.
4. Mở sẵn tab: trang chủ cửa hàng, trang chat, một trang sản phẩm, bảng 6.7 trong [results](../report/results.md).
5. Thanh toán (câu 9) cần cấu hình giao hàng và thanh toán của region demo; script nạp catalog tự làm, catalog dựng trước 26/10 thì chạy `src/scripts/catalog-checkout.ts` một lần theo runbook ([real-catalog-runbook](../implementation/real-catalog-runbook.md)). Mỗi lần chạy thử để lại một đơn thử và trừ tồn kho tổng hợp.

## Dòng thời gian

| Phút | Nội dung | Ghi chú nói |
|---|---|---|
| 0:00-1:00 | **Bài toán và câu hỏi nghiên cứu** | khách hỏi bằng tiếng Việt, đổi điều kiện, so sánh, hỏi chính sách; ba câu hỏi nghiên cứu ([introduction](../report/introduction.md)) |
| 1:00-2:30 | **Kiến trúc** | Coordinator và ba chuyên viên; Medusa là authority, Python thực thi trong phạm vi được cấp; không phải lượt nào cũng gọi đủ bốn vai trò ([design](../report/design.md) 3.1, 3.2) |
| 2:30-3:30 | **Kết quả held-out và quyết định** | B0 37/60, B1 19/60 (chủ yếu quá hạn 20 s), B2 42/60, một lần chạy; B1 không hơn B0. Vì vậy chọn B2 làm trợ lý và làm sâu agent tư vấn sản phẩm, gọi LLM vừa đủ ([results](../report/results.md) 6.1 đến 6.5) |
| 3:30-7:30 | **Demo trên giao diện** (bảng dưới) | sau mỗi câu mở "Hành trình xử lý": bước tím là LLM, còn lại là luật, công cụ và kiểm chứng của Medusa |
| 7:30-8:30 | **Tin cậy và an toàn** | Medusa đọc giá và tồn kho, kiểm ID, giá, trích dẫn và lease một truy vấn mỗi lượt; luật hỏi tiếp dùng danh sách sản phẩm Medusa đã ghi, không tin model; trần lần gọi model do ledger giữ |
| 8:30-10:00 | **Đánh giá bản demo** | bảng 6.7: trước lớp luật 31/35 với 37 lần gọi, trung vị 6,6 s; lần chạy trọn bộ trên phiên bản cuối 55/55 với 2 lần gọi, độ chính xác điều kiện 1,00, trung vị 0,17 s. Nói ngay giới hạn: một lần chạy, bộ câu do nhóm viết (luật viết từ lỗi trên chính bộ câu đó), chấm ràng buộc cứng |
| 10:00-11:00 | **Giới hạn** | [limitations](../report/limitations.md): bản demo khác cấu hình đã đo, nguy cơ luật khớp quá với bộ câu của nhóm, dữ liệu nghiên cứu, một model |
| 11:00-12:00 | **Kết luận và hướng tiếp** | chỉ nêu điều có bằng chứng; đồ án tốt nghiệp: Advisor bằng model, bộ câu của người ngoài, người chấm chất lượng ([conclusion](../report/conclusion.md)) |

## Các câu demo

| # | Gõ vào chat | Điều cần chỉ ra | Lần gọi model |
|---|---|---|---|
| 1 | `áo sơ mi nam size M dưới 30 đô` | thẻ có ảnh, giá (kèm ≈ VND), size còn hàng, nhãn "vì sao hợp"; Hành trình: "luật đọc trọn câu hỏi: không cần gọi LLM" | 0 |
| 2 | gõ không dấu `con mau xanh khong`, rồi `thế còn cho nữ thì sao` | điều kiện được giữ và sửa đúng phần khách đổi; câu không dấu được đọc như câu có dấu | 0 |
| 3 | `so sánh cái 1 và 2` | đoạn "So sánh nhanh" dựng từ dữ liệu (chênh giá, giống và khác nhau) và bảng so sánh | 0 |
| 4 | một câu tự do, ví dụ `mình là nữ, cần một bộ đầm đi đám cưới bạn thân, kín đáo một chút, dưới 40 đô` | đường nhanh nhường cho Coordinator (bước tím); luật phía sau vẫn chạy | 1 |
| 5 | `tôi cao 1m6 nặng 50kg mặc size gì`, rồi bấm nút `Quần nam ...` | tư vấn size theo bảng size của cửa hàng; số đo được nhớ ở lượt sau | 0 |
| 6 | `giày thể thao nam` | nói rõ cửa hàng không bán và phạm vi đang có, thay vì đưa sản phẩm na ná | 0 |
| 7 | `chính sách đổi trả thế nào` | Support trả lời có trích nguồn chính sách demo; hỏi điều tài liệu không có để thấy hệ thống nói chưa có thông tin | 1 mỗi câu |
| 8 | trang sản phẩm, nút "Hỏi trợ lý về sản phẩm này" | trả lời đúng sản phẩm đang xem (Medusa kiểm id), không đưa 5 mẫu na ná | 0 |
| 9 | thêm vào giỏ từ thẻ, rồi thanh toán | size hết hàng bị khóa; giỏ hàng và đơn là của Medusa; chọn "Giao hàng tiêu chuẩn" và "Thanh toán thủ công (thử nghiệm)" để ra trang "Cảm ơn bạn!" (đơn thử, không thu tiền) | 0 |

Câu 4 với model thật có thể khác giữa các lần; không hứa trước một kết quả cụ thể.

## Câu hỏi dự kiến và câu trả lời trung thực

| Câu hỏi | Trả lời dựa trên bằng chứng |
|---|---|
| AI nằm ở đâu, nếu phần lớn lượt không gọi LLM? | LLM nhận phần ngôn ngữ mơ hồ (câu tự do, nhiều điều kiện, trả lời chính sách có trích nguồn); luật làm phần xác định được và kiểm được; Medusa quyết định dữ kiện. Đây là lựa chọn thiết kế có đo: held-out cho thấy thêm lần gọi model (B1) làm chậm đến quá hạn mà không tăng độ đúng ([design](../report/design.md) 3.9) |
| Đường nhanh có làm đẹp số liệu không? | Không ảnh hưởng held-out: 6.1 đến 6.5 đo các cấu hình gọi model đầy đủ, không có lớp luật. Số 49/52 ở 6.7 chỉ nói về bộ câu của nhóm, và luật được viết từ lỗi trên chính các câu đó, nên có nguy cơ khớp quá; đã ghi ở [limitations](../report/limitations.md) |
| Luật đọc sai thì sao? | Luật bảo thủ: một từ lạ, số lượng, hai loại hàng, phủ định thì chuyển cho model; mỗi luật có test cả ca đọc và ca nhường; dữ kiện vẫn qua Medusa và validator. Khi viết, test đã bắt hai lỗi luật quá rộng (3.9) |
| Vì sao cần nhiều agent? | Đó là câu hỏi nghiên cứu; held-out một lần chạy: B0 37/60, B1 19/60, B2 42/60, chưa có bằng chứng B1 hơn B0; B2 hơn B1 rõ, chưa tách được với B0 ([results](../report/results.md)) |
| So sánh có công bằng không? | Cùng model, công cụ, dữ liệu, retrieval, trần ngân sách và validator; chỉ prompt và vai trò khác ([protocol](../report/evaluation-protocol.md)) |
| Có rò rỉ held-out không? | Held-out chỉ chạy sau freeze, runner từ chối nếu protocol chưa freeze; tinh chỉnh chỉ trên dev; lớp luật của bản demo viết sau held-out và không được đo trên held-out |
| Độ trễ và chi phí? | Trước lớp luật: trung vị 6,6 s, p95 18,5 s mỗi lượt; phiên bản cuối: trung vị 0,17 s, p95 0,98 s trên 55 lượt; lượt cần LLM khoảng 2-3,5 s qua gateway; chi phí tiền chưa có vì giá gateway chưa xác minh |
| Dữ liệu có thật không? | Sản phẩm, ảnh, size là dữ liệu thật của Fashion Product Images (dùng cho nghiên cứu, giấy phép do người đăng tự khai); tồn kho là tổng hợp có nhãn; giá quy từ INR theo tỷ giá cố định; chính sách là tài liệu demo |
| Sao giá lại bằng USD? | Giá nguồn của dataset là INR, cửa hàng demo quy về USD theo tỷ giá cố định; giao diện hiện kèm "≈ ... đ" theo tỷ giá demo 25.000 đ/USD, đúng tỷ giá trợ lý dùng khi khách nói ngân sách bằng đồng. Thanh toán và kiểm chứng giá vẫn bằng USD; đổi hẳn sang VND cần nạp lại catalog và chỉ mục |
| RAG làm gì? | Chỉ đề xuất ứng viên theo ngữ nghĩa; Medusa lọc lại và quyết định giá, tồn kho; chia đoạn, chỉ mục có phiên bản, truy xuất lai ([design](../report/design.md) 3.7, [results](../report/results.md) 6.6) |
| Phần nào là của sinh viên? | [implementation](../report/implementation.md) 4.2; catalog, giá, tồn kho, giỏ hàng, thanh toán, xác thực là Medusa |

Tra cứu không cần LLM khi bị hỏi về truy xuất (catalog demo): đặt `CATALOG_FILE=$PWD/data/catalog/fpi/subset.jsonl CATALOG_TRANSLATIONS=$PWD/data/catalog/fpi/translations-vi.jsonl` (đường dẫn tuyệt đối), rồi `pnpm --dir apps/backend run catalog:rag -- search "quần bò nữ"` hoặc `catalog:rag -- traits` (6.6, 6.7). Không đặt hai biến này thì lệnh dùng catalog Amazon.
