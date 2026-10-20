# Slide outline và ghi chú

Bản nháp 20/10/2026. Chỉ là outline Markdown; deck chính thức theo mẫu trường sẽ làm khi có yêu cầu (BL-16). Mỗi slide nêu nguồn bằng chứng; không đưa số chưa đo.

| # | Tiêu đề | Nội dung chính | Nguồn |
|---|---|---|---|
| 1 | Đề tài | tên, một câu bài toán, ai làm gì (Medusa nền so với đóng góp) | [introduction](../report/introduction.md) |
| 2 | Vấn đề | khách hàng hỏi tiếng Việt, đổi điều kiện, so sánh, chính sách; rủi ro bịa thông tin | introduction |
| 3 | Câu hỏi nghiên cứu | 3 câu hỏi; B0/B1/B2 | [protocol](../report/evaluation-protocol.md) |
| 4 | Kiến trúc | sơ đồ ranh giới tin cậy: storefront, Medusa authority, Python, model | [design](../report/design.md) 3.1 |
| 5 | Một Coordinator, ba chuyên viên | sơ đồ nhánh và số lần gọi model theo nhánh | design 3.2 |
| 6 | Kiểm chứng đầu ra | validator bằng mã, hợp đồng có phiên bản, nguồn chính sách | design 3.4 |
| 7 | Phiên, bộ nhớ, độ tin cậy | quyền sở hữu, đặt trước lượt, sở thích có đồng ý, mặc định tắt | design 3.5 |
| 8 | Demo | các bước ở [script](script.md) | script |
| 9 | Thiết kế thực nghiệm | 120 kịch bản 60/60, freeze, hai lần chạy, thống kê theo cụm, kiểm người ≥20% | protocol |
| 10 | Kết quả | **chờ P05**; bảng B0/B1/B2 từ run manifest | [results](../report/results.md) |
| 11 | Phân tích lỗi | các nhóm lỗi đã chẩn đoán và cách xử lí | [error-analysis](../report/error-analysis.md) |
| 12 | Kỹ thuật và vận hành | kiểm thử, CI, container, sao lưu, quan sát | [implementation](../report/implementation.md) |
| 13 | Giới hạn | dữ liệu demo, một model, chưa held-out, chưa review người | [limitations](../report/limitations.md) |
| 14 | Hướng tiếp theo | backlog ưu tiên | [backlog](../implementation/backlog.md) |

## Ghi chú trình bày

- Slide 10 để trống hoặc ghi "chưa có kết quả" cho đến khi có held-out thật; nếu cần nhắc pilot thì ghi rõ "dev, trong mẫu, một lần chạy".
- Luôn nêu cỡ mẫu và phiên bản bên cạnh mỗi con số.
- Chuẩn bị bản dự phòng (video và chế độ scripted có nhãn).
