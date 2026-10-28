# Slide outline và ghi chú

Bản nháp 20/10/2026, cập nhật 26/10/2026 (khớp [script](script.md)). Chỉ là outline Markdown; deck chính thức theo mẫu trường sẽ làm khi có yêu cầu (BL-16). Mỗi slide nêu nguồn bằng chứng; không đưa số chưa đo.

| # | Tiêu đề | Nội dung chính | Nguồn |
|---|---|---|---|
| 1 | Đề tài | tên, một câu bài toán, ai làm gì (Medusa nền so với đóng góp) | [introduction](../report/introduction.md) |
| 2 | Vấn đề | khách hàng hỏi tiếng Việt, đổi điều kiện, so sánh, chính sách; rủi ro bịa thông tin | introduction |
| 3 | Câu hỏi nghiên cứu | 3 câu hỏi; B0/B1/B2 | [protocol](../report/evaluation-protocol.md) |
| 4 | Kiến trúc | sơ đồ ranh giới tin cậy: storefront, Medusa authority, Python, model | [design](../report/design.md) 3.1 |
| 5 | Một Coordinator, ba chuyên viên | sơ đồ nhánh và số lần gọi model theo nhánh | design 3.2 |
| 6 | Kiểm chứng đầu ra | validator bằng mã, hợp đồng có phiên bản, nguồn chính sách | design 3.4 |
| 7 | Thiết kế thực nghiệm | 120 kịch bản 60/60, freeze, thống kê theo cụm; held-out chạy một lần mỗi cấu hình (sai khác so với protocol, đã ghi) | protocol, [results](../report/results.md) |
| 8 | Kết quả held-out | B0 37/60, B1 19/60 (chủ yếu quá hạn 20 s), B2 42/60; khoảng tin cậy bootstrap; "đạt" chỉ là ràng buộc cứng | results 6.1 đến 6.5 |
| 9 | Quyết định sau held-out | giữ multi-agent, làm sâu agent tư vấn sản phẩm trên B2; gọi LLM vừa đủ | design 3.9, [scope](../report/scope.md) |
| 10 | Catalog thật và RAG | 240 sản phẩm có ảnh, chia đoạn, chỉ mục có phiên bản, truy xuất lai; RAG đề xuất, Medusa quyết định | design 3.7, results 6.6 |
| 11 | Định tuyến lai | sơ đồ 3.9 và bảng số lần gọi model theo loại lượt; ba điểm giữ ranh giới | design 3.9 |
| 12 | Demo | các câu ở [script](script.md); mở "Hành trình xử lý" sau mỗi câu; kết thúc bằng một đơn thử (giỏ, giao hàng, thanh toán thủ công) | script |
| 13 | Đánh giá bản demo | trước lớp luật 31/35, 37 lần gọi, trung vị 6,6 s; phiên bản cuối 55/55, 2 lần gọi, độ chính xác điều kiện 1,00, trung vị 0,17 s (một lần chạy, bộ câu của nhóm) | results 6.7 |
| 14 | Kỹ thuật và vận hành | kiểm thử (726 backend, 657 Python), CI 4 job trên mọi PR, container, sao lưu, quan sát | [implementation](../report/implementation.md) |
| 15 | Giới hạn | bản demo khác cấu hình đã đo; bộ câu của nhóm (nguy cơ khớp quá); một model; chưa người chấm chất lượng | [limitations](../report/limitations.md) |
| 16 | Hướng tiếp theo | lần chạy trọn bộ trên phiên bản cuối, bộ câu của người ngoài, Advisor bằng model cho đồ án tốt nghiệp | [conclusion](../report/conclusion.md), [backlog](../implementation/backlog.md) |

## Ghi chú trình bày

- Không đặt số held-out (slide 8) và số bản demo (slide 13) trên cùng một bảng: hai thiết lập khác nhau (dữ liệu, cấu hình, bộ câu).
- Luôn nêu cỡ mẫu, ngày và phiên bản bên cạnh mỗi con số; với 6.7 nói rõ "bộ câu do nhóm viết, chấm ràng buộc cứng".
- Chuẩn bị bản dự phòng: video lần chạy thử theo [script](script.md).
