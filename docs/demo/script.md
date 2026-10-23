# Kịch bản demo (8 đến 12 phút)

Bản nháp 20/10/2026. Chuẩn bị chạy: [local-setup](../implementation/local-setup.md) (backend, storefront, DB riêng), [storefront-ai-ui-runbook](../implementation/storefront-ai-ui-runbook.md) (trang chat và cài đặt sở thích), [observability](../implementation/observability.md) (xem trace), [live-pilot-runbook](../implementation/live-pilot-runbook.md) (gateway). Key chỉ đặt trong `apps/backend/.env.gateway`, không hiển thị khi demo. Dữ liệu là **fixture demo**; nói rõ ngay từ đầu.

## Chuẩn bị trước buổi (không tính vào thời lượng)

1. Dịch vụ Medusa, storefront và Python chạy; kiểm trạng thái sẵn sàng của dịch vụ AI.
2. Mở sẵn: trang chat, cửa sổ trace (nếu bật Langfuse cục bộ), bảng pilot trong [PL-12-S12](../evidence/2026-10-20-PL-12-S12.md) hoặc bảng kết quả thật khi đã có.
3. **Phương án dự phòng**: quay sẵn một lần chạy thật làm video. Có thể dựng lại luồng với server provider scripted dùng cho E2E trình duyệt (`apps/ai-service/tests/ui_test_server.py`, xem [storefront-ai-ui-runbook](../implementation/storefront-ai-ui-runbook.md)); nếu dùng phải nói rõ "scripted, không phải model thật". Chưa kiểm chứng việc dùng nó như chế độ demo trực tiếp.
4. Chọn trước các câu hỏi dưới đây và thử trước; kết quả với model thật có thể khác từng lần (đã quan sát dao động), nên không hứa một kết quả cụ thể.

## Dòng thời gian

| Phút | Nội dung | Ghi chú nói |
|---|---|---|
| 0:00-1:00 | **Bài toán và câu hỏi nghiên cứu** | khách hỏi bằng tiếng Việt, đổi điều kiện, so sánh, hỏi chính sách; ba câu hỏi nghiên cứu ([introduction](../report/introduction.md)) |
| 1:00-2:30 | **Kiến trúc ngắn** | một Coordinator, ba chuyên viên; Medusa là authority, Python thực thi trong phạm vi được cấp; không phải mọi lượt gọi đủ bốn vai trò ([design](../report/design.md)) |
| 2:30-5:00 | **Demo chat** (1): tìm với ngân sách; hỏi tiếp đổi điều kiện (màu hoặc số lượng) | thẻ sản phẩm, giá và tồn kho có nguồn; điều kiện được giữ ở lượt sau |
| 5:00-6:30 | **Demo chat** (2): hỏi chính sách đổi trả | trích dẫn nguồn; hỏi điều không có trong tài liệu để thấy hệ thống nói thiếu thông tin thay vì bịa |
| 6:30-7:30 | **Trường hợp lỗi có chủ đích** | so sánh hai sản phẩm khác nhau: đã biết đây là hạn chế (truy vấn một điều kiện, [error-analysis](../report/error-analysis.md)); nói rõ nguyên nhân và hướng sửa |
| 7:30-8:30 | **Trace và an toàn** | trace đã làm sạch (không có nội dung), trần 4 lần gọi model, validator chặn ID/giá lạ; cài đặt sở thích có đồng ý và rút đồng ý |
| 8:30-10:00 | **Thiết kế thực nghiệm và kết quả** | B0/B1/B2, held-out, thống kê theo cụm; **nếu chưa có kết quả thật thì nói rõ là chưa có** và chỉ nêu pilot dev kèm cảnh báo trong mẫu |
| 10:00-11:00 | **Giới hạn** | fixture demo, một model qua gateway bên thứ ba, chưa held-out, chưa review của người ([limitations](../report/limitations.md)) |
| 11:00-12:00 | **Kết luận và hướng tiếp** | chỉ nêu điều đã có bằng chứng; việc còn lại ở [backlog](../implementation/backlog.md) |

## Bảng B0/B1/B2 trên slide

Chỉ điền từ run manifest của P05 (có cỡ mẫu, khoảng tin cậy và phiên bản). Hiện **chưa có**; không điền số pilot như kết quả.

## Câu hỏi dự kiến và câu trả lời trung thực

| Câu hỏi | Trả lời dựa trên bằng chứng |
|---|---|
| Vì sao cần nhiều agent? | Đó chính là câu hỏi nghiên cứu; B0 là baseline dùng cùng công cụ, B2 là ablation; held-out vòng 1: B0 37/60, B1 19/60 (chủ yếu timeout), B2 42/60, một lần chạy, chỉ là ràng buộc cứng ([results](../report/results.md)) |
| So sánh có công bằng không? | Cùng model, công cụ, dữ liệu, retrieval, trần ngân sách và validator; chỉ prompt và vai trò khác ([protocol](../report/evaluation-protocol.md)) |
| Có rò rỉ held-out không? | Held-out chỉ chạy sau freeze và runner từ chối chạy nếu protocol chưa freeze; công cụ chặn review lên held-out và chặn candidate trùng; tinh chỉnh chỉ trên dev |
| Độ trễ và chi phí? | Đếm số lần gọi thực tế; chi phí tiền chưa có vì giá gateway chưa xác minh; B1 chạm trần 20 giây ở 25 lượt held-out (p50 15,6 giây) |
| Vì sao kết quả pilot thay đổi giữa các lần? | Model không xác định hoàn toàn (temperature 0,2); đã thấy 2/7 lượt đổi kết quả; vì vậy cần chạy lặp |
| Dữ liệu có thật không? | Không: fixture demo 24 sản phẩm và chính sách giả lập có nhãn |
| Phần nào là của sinh viên? | [implementation](../report/implementation.md) mục 2; catalog, giá, tồn kho, thanh toán, xác thực là Medusa |


Hỏi đáp trực tiếp trong buổi demo: xem [ask-runbook](ask-runbook.md) (`pnpm run ai:ask`, dùng B2 hoặc B0, sổ gọi model còn ít).

## Demo catalog thật (bổ sung 23/10/2026)

Chuẩn bị trước buổi bảo vệ (không tốn lần gọi model): `scripts/catalog/setup.sh` dựng Postgres, Qdrant, nạp 600 sản phẩm và chỉ mục (khoảng 10 phút); kiểm tra bằng `pnpm --dir apps/backend run catalog:rag -- search "bóp da cho con gái"`.

1. Tìm kiếm không cần LLM, cho thấy độ bền: so sánh `search "ví da cho nữ"`, `search "vi da cho nu"` (không dấu), `search "bóp da cho con gái"` (từ địa phương); mỗi kết quả kèm đoạn bằng chứng.
2. Hỏi agent: `scripts/catalog/ask.sh "Tìm ví da nữ dưới 40 USD" B2` (khoảng 3 lần gọi). Chỉ ra: giá và tồn kho lấy từ Medusa; khi dữ liệu thiếu chất liệu, agent nói "chưa có dữ liệu" thay vì khẳng định.
3. Nói rõ giới hạn: dữ liệu Amazon không rõ giấy phép (chỉ nghiên cứu), size và tồn kho tổng hợp, bản dịch do model.

| Câu hỏi dự kiến | Trả lời dựa trên bằng chứng |
|---|---|
| RAG ở đây làm gì, khác gì tìm kiếm thường? | RAG chỉ đề xuất ứng viên theo ngữ nghĩa; Medusa lọc lại và quyết định giá, tồn kho; quy trình chia đoạn, chỉ mục có phiên bản, truy xuất lai ở [design](../report/design.md) 3.7 |
| Có đo không hay chỉ demo? | Có đo ở tầng truy xuất: 30 truy vấn, hit@5/MRR/nDCG, trước và sau dịch, trước và sau cải tiến độ bền ([results](../report/results.md) 6.6); chưa đánh giá câu trả lời của agent trên catalog thật |
| Vì sao không đánh giá agent trên catalog thật? | Cần protocol và bộ câu hỏi mới do người khác viết, cùng chi phí gọi model; để cho đồ án tốt nghiệp ([scope](../report/scope.md)) |
