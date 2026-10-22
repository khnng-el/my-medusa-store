# 8. Giới hạn

Bản nháp 20/10/2026; cập nhật khi có kết quả P05. Xếp theo mức ảnh hưởng đến việc diễn giải kết quả.

## Dữ liệu và phạm vi

- Catalog là **fixture demo 24 sản phẩm** và chính sách là tài liệu giả lập có nhãn demo, không phải cam kết thương mại. Kết quả không chứng minh hiệu quả trên khách hàng thật, cá nhân hóa hay tăng doanh thu.
- Tập đánh giá chỉ 120 kịch bản, 10 family mỗi split; các kịch bản trong một family tương quan nên khoảng tin cậy sẽ rộng. Chưa thể nói về tổng quát hóa sang ngành hàng khác.
- Bộ nhớ sở thích chỉ nhận qua cài đặt (hệ thống chưa tự trích sở thích từ hội thoại), từ vựng sở thích chưa ánh xạ sang catalog nên tác động lên xếp hạng chưa được đo ([memory-study](../implementation/memory-study.md)).

## Model và thực nghiệm

- Một model (`alitp-intl/deepseek-v4.1-flash`) qua **gateway bên thứ ba**; gateway báo model là `deepseek-v4.1-flash` (chỉ khác tiền tố định tuyến) nhưng không có bảo đảm độc lập về model được phục vụ. Chưa xác minh giá nên chưa có chi phí tiền ([backlog](../implementation/backlog.md) BL-09).
- **Chưa chạy held-out và chưa freeze protocol**; chỉ có pilot dev 10 case, một lần chạy mỗi cấu hình, **trong mẫu** (đã dùng lỗi của chính các case đó để sửa). Dao động giữa các lần chạy đã quan sát (2/7 lượt đổi kết quả khi chạy lại), nên số pilot không dùng để so sánh cấu hình.
- Chưa có review của người; chấm tự động chỉ là ràng buộc cứng (ID, quote, ngân sách), không phải chất lượng tư vấn hay độ hỗ trợ của citation. Schema review v1 là giả định chờ rubric của trường.
- B2 đo đúng **một** quy tắc bỏ Advisor; kết quả không nói về mọi cách bỏ Advisor.
- Một số lỗi đã chẩn đoán chưa sửa (truy vấn hội không biểu diễn được hai sản phẩm, định dạng thuộc tính, lỗi riêng của B0): xem [error-analysis](error-analysis.md) và backlog BL-01..05.

## Hệ thống

- Runner đánh giá là **TypeScript** trên fixture; runtime Python production hiện chỉ hỗ trợ DeepSeek trực tiếp, chưa hỗ trợ gateway (BL-10). Chưa đo cấu hình trên đường production với model live.
- Chạy trên **một máy phát triển** và CI; chưa triển khai thật ngoài máy. Còn mở: nhiều cặp backend+Python, tự khởi động lại sau crash, TLS/hosting thật (BL-18). Sao lưu không mã hóa, không PITR.
- Quota/độ trễ: trần 4 lần gọi model, 6 tool, 20 giây mỗi lượt; chưa đo phân bố độ trễ của gateway (một lần quá hạn ở pilot).
- CI hosted không ép được "không mạng"; Playwright và Langfuse/Docker chưa nằm trong CI (BL-19).

## Hình thức

- Chưa có rubric của trường nên không tuyên bố đáp ứng quy định hình thức; chưa có slide/Word/PDF theo mẫu.
