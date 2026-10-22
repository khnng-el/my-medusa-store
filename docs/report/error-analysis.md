# 7. Phân tích lỗi

**Sơ bộ, từ pilot dev; held-out mới có phân loại theo mã lỗi ([results](results.md) mục 6.3), chưa phân tích nội dung từng ca** (BL-15). Các nguyên nhân dưới đây được xác nhận bằng chạy lại có ghi đầu vào/đầu ra ([PL-12-S10](../evidence/2026-10-20-PL-12-S10.md), [S12](../evidence/2026-10-20-PL-12-S12.md)); chúng đúng cho các lượt đã chẩn đoán, chưa phải toàn bộ lỗi.

| Nhóm | Hiện tượng | Trạng thái |
|---|---|---|
| Truy vấn catalog trả rỗng | model thêm khóa thuộc tính không có (`type`), dịch sang tiếng Anh, gộp màu và chất liệu, hoặc dùng nguyên tên sản phẩm làm term (cả B0 lẫn B1) | đã giảm bằng hướng dẫn từ vựng (S12), còn quan sát được |
| Không chép đúng tham số tool | model bỏ trường (`quantity`) khỏi truy vấn tin cậy nên validator từ chối | đã sửa: server điền tham số tìm kiếm |
| Đầu ra không phải JSON thuần | JSON bọc hàng rào markdown hoặc kèm câu văn | đã sửa: bỏ qua nội dung bước cuối của Product, chấp nhận một hàng rào |
| Kiểu dữ liệu sai | `attributes` là chuỗi thay vì mảng | đã sửa ở `coordinator-v4` (22/10/2026, [S13](../evidence/2026-10-22-PL-12-S13.md)); chưa port Python |
| Không biểu diễn được hai sản phẩm | truy vấn hội một lượt; Coordinator chọn hỏi lại | đã sửa ở TypeScript bằng `alternatives` (22/10/2026); chưa port Python |
| Hết hạn 20 giây | một lần gọi model chậm | **vẫn là lỗi chính của B1 ở held-out** (25 lượt timeout, p50 15,6 giây); trần 20 giây là ràng buộc runtime, chưa tách khỏi độ trễ gateway (BL-03) |
| Lỗi riêng của B0 | sai citation chính sách; lỗi quote ở case so sánh | chưa chẩn đoán đủ (BL-04, BL-05) |
| Kết quả không ổn định | cùng một lượt khi đạt khi lỗi | chưa đo (BL-06) |

Lỗi của gateway (mạng, xác thực, upstream) bằng 0 trong mọi lần gọi, nên các lỗi trên là của prompt, hợp đồng công cụ và hành vi model chứ không phải của hạ tầng truy cập.
