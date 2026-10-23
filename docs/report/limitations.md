# 8. Giới hạn

Bản nháp 20/10/2026; cập nhật khi có kết quả P05. Xếp theo mức ảnh hưởng đến việc diễn giải kết quả.

## Dữ liệu và phạm vi

- Catalog là **fixture demo 24 sản phẩm** và chính sách là tài liệu giả lập có nhãn demo, không phải cam kết thương mại. Kết quả không chứng minh hiệu quả trên khách hàng thật, cá nhân hóa hay tăng doanh thu.
- Catalog thật (bổ sung 23/10/2026): 600 sản phẩm Amazon Fashion, nguồn **không nêu giấy phép** nên chỉ dùng cho nghiên cứu, dữ liệu không đưa vào repo; size và tồn kho là **tổng hợp**; dữ liệu gốc còn nhiễu (câu quảng cáo của người bán, một số mặt hàng không phải thời trang) và thường thiếu chất liệu, màu; bản tiếng Việt do model dịch (572/600, 28 sản phẩm giữ tiếng Anh, mô tả cắt ở 700 ký tự) chưa được người kiểm. Chỉ danh mục và size được lọc chính xác; màu và chất liệu chỉ tìm theo ngữ nghĩa.
- Đánh giá truy xuất trên catalog thật dùng 30 truy vấn với nhãn bằng từ khóa, một lần chạy; câu diễn đạt khác và từ điển từ địa phương do cùng một người viết. Agent trên catalog thật mới có một lượt hỏi thành công, chưa có đánh giá.
- Tập đánh giá chỉ 120 kịch bản, 10 family mỗi split; các kịch bản trong một family tương quan nên khoảng tin cậy sẽ rộng. Chưa thể nói về tổng quát hóa sang ngành hàng khác.
- Bộ nhớ sở thích chỉ nhận qua cài đặt (hệ thống chưa tự trích sở thích từ hội thoại), từ vựng sở thích chưa ánh xạ sang catalog nên tác động lên xếp hạng chưa được đo ([memory-study](../implementation/memory-study.md)).

## Model và thực nghiệm

- Một model (`alitp-intl/deepseek-v4.1-flash`) qua **gateway bên thứ ba**; gateway báo model là `deepseek-v4.1-flash` (chỉ khác tiền tố định tuyến) nhưng không có bảo đảm độc lập về model được phục vụ. Chưa xác minh giá nên chưa có chi phí tiền ([backlog](../implementation/backlog.md) BL-09).
- Protocol đã freeze và held-out chạy **một lần mỗi cấu hình** (protocol yêu cầu hai, bỏ vì giới hạn chi phí): chưa đo biến thiên giữa các lần ở held-out. Pilot dev (10 case) là trong mẫu, đã dùng lỗi của chính các case đó để sửa; dao động giữa các lần chạy dev (ví dụ B1 dev-003/004 đổi chỗ timeout) cho thấy số một lần chạy không đủ để kết luận mạnh. B1 thất bại chủ yếu do timeout 20 giây, chưa tách được khỏi độ trễ gateway.
- Review của người trên dev chỉ ở mức xác nhận bảng do judge đề xuất (9/33 lượt, không mù) và chưa có trên held-out; chấm tự động chỉ là ràng buộc cứng (ID, quote, ngân sách), không phải chất lượng tư vấn hay độ hỗ trợ của citation. Schema review v1 là giả định chờ rubric của trường.
- B2 đo đúng **một** quy tắc bỏ Advisor; kết quả không nói về mọi cách bỏ Advisor.
- D1/D2 đã sửa ở TypeScript (`coordinator-v4`, `alternatives`), chưa port sang Python; còn lỗi riêng của B0 (D4/D5) và timeout (D3): xem [error-analysis](error-analysis.md) và backlog BL-01..05.

## Hệ thống

- Runner đánh giá là **TypeScript** trên fixture; runtime Python production hiện chỉ hỗ trợ DeepSeek trực tiếp, chưa hỗ trợ gateway (BL-10). Chưa đo cấu hình trên đường production với model live.
- Chạy trên **một máy phát triển** và CI; chưa triển khai thật ngoài máy. Còn mở: nhiều cặp backend+Python, tự khởi động lại sau crash, TLS/hosting thật (BL-18). Sao lưu không mã hóa, không PITR.
- Quota/độ trễ: trần 4 lần gọi model, 6 tool, 20 giây mỗi lượt; chưa đo phân bố độ trễ của gateway (một lần quá hạn ở pilot).
- CI hosted không ép được "không mạng"; Playwright và Langfuse/Docker chưa nằm trong CI (BL-19).

## Hình thức

- Chưa có rubric của trường nên không tuyên bố đáp ứng quy định hình thức; chưa có slide/Word/PDF theo mẫu.
