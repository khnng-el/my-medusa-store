# 8. Giới hạn

Bản nháp 20/10/2026, cập nhật 26/10/2026 (catalog demo, agent tư vấn sản phẩm, đường nhanh). Xếp theo mức ảnh hưởng đến việc diễn giải kết quả.

## Dữ liệu và phạm vi

- Catalog là **fixture demo 24 sản phẩm** và chính sách là tài liệu giả lập có nhãn demo, không phải cam kết thương mại. Kết quả không chứng minh hiệu quả trên khách hàng thật, cá nhân hóa hay tăng doanh thu.
- Catalog thật: catalog demo mặc định là **240 sản phẩm Fashion Product Images** (giấy phép MIT do người đăng trên Kaggle tự khai báo, ảnh gốc của Myntra, chưa xác minh quyền với chủ ảnh), trước đó là 600 sản phẩm Amazon Fashion (nguồn **không nêu giấy phép**); cả hai chỉ dùng cho nghiên cứu, dữ liệu và ảnh không đưa vào repo. Size thật nhưng tồn kho là **tổng hợp**; giá quy từ INR theo tỷ giá cố định; tên tiếng Việt do model dịch, chưa được người kiểm. Tập con lệch giữa nam và nữ ở một số loại hàng, và nhãn dịp mặc mỏng (phần lớn là "thường ngày": chỉ 1 áo sơ mi nữ công sở, 1 đầm dự tiệc).
- Cách lọc: danh mục, size, ngân sách, kênh bán lọc chính xác ở Medusa; nam/nữ và loại hàng lọc cứng khi truy xuất; màu, họa tiết, tay áo lọc khoan dung (sản phẩm chưa có dữ liệu vẫn được giữ); dịp mặc chỉ dùng để xếp hạng.
- Đánh giá truy xuất dùng 30 truy vấn với nhãn bằng từ khóa và 12 truy vấn đặc tính, một lần chạy; câu diễn đạt khác và từ điển từ địa phương do cùng một người viết. Đánh giá đầu-cuối của agent (6.7) dùng bộ 52 lượt **do chính nhóm viết**, chấm ràng buộc cứng; các lần chạy rời rạc theo từng phiên bản, **chưa có một lần chạy trọn bộ trên phiên bản cuối**, chưa có người chấm chất lượng tư vấn.
- Tập đánh giá chỉ 120 kịch bản, 10 family mỗi split; các kịch bản trong một family tương quan nên khoảng tin cậy sẽ rộng. Chưa thể nói về tổng quát hóa sang ngành hàng khác.
- Bộ nhớ sở thích chỉ nhận qua cài đặt (hệ thống chưa tự trích sở thích từ hội thoại), từ vựng sở thích chưa ánh xạ sang catalog nên tác động lên xếp hạng chưa được đo ([memory-study](../implementation/memory-study.md)).

## Model và thực nghiệm

- Một model (`alitp-intl/deepseek-v4.1-flash`) qua **gateway bên thứ ba**; gateway báo model là `deepseek-v4.1-flash` (chỉ khác tiền tố định tuyến) nhưng không có bảo đảm độc lập về model được phục vụ. Chưa xác minh giá nên chưa có chi phí tiền ([backlog](../implementation/backlog.md) BL-09).
- Protocol đã freeze và held-out chạy **một lần mỗi cấu hình** (protocol yêu cầu hai, bỏ vì giới hạn chi phí): chưa đo biến thiên giữa các lần ở held-out. Pilot dev (10 case) là trong mẫu, đã dùng lỗi của chính các case đó để sửa; dao động giữa các lần chạy dev (ví dụ B1 dev-003/004 đổi chỗ timeout) cho thấy số một lần chạy không đủ để kết luận mạnh. B1 thất bại chủ yếu do timeout 20 giây, chưa tách được khỏi độ trễ gateway.
- Review của người trên dev chỉ ở mức xác nhận bảng do judge đề xuất (9/33 lượt, không mù) và chưa có trên held-out; chấm tự động chỉ là ràng buộc cứng (ID, quote, ngân sách), không phải chất lượng tư vấn hay độ hỗ trợ của citation. Schema review v1 là giả định chờ rubric của trường.
- B2 đo đúng **một** quy tắc bỏ Advisor; kết quả không nói về mọi cách bỏ Advisor.
- D1/D2 đã sửa ở TypeScript (`coordinator-v4`, `alternatives`) và port sang Python ngày 23/10/2026 (sau held-out, nên held-out đo bản trước khi port); còn lỗi riêng của B0 (D4/D5) và timeout (D3): xem [error-analysis](error-analysis.md) và backlog BL-01..05.

## Hệ thống

- Runner đánh giá held-out là **TypeScript** trên fixture; runtime Python đã gọi được gateway từ 23/10/2026 (BL-10) và là đường chạy của bản demo, nhưng held-out chưa chạy trên đường này.
- Chạy trên **một máy phát triển** và CI; chưa triển khai thật ngoài máy. Còn mở: nhiều cặp backend+Python, tự khởi động lại sau crash, TLS/hosting thật (BL-18). Sao lưu không mã hóa, không PITR.
- Quota/độ trễ: trần 4 lần gọi model, 6 tool, 20 giây mỗi lượt; chưa đo phân bố độ trễ của gateway (một lần quá hạn ở pilot).
- CI hosted không ép được "không mạng"; Playwright và Langfuse/Docker chưa nằm trong CI (BL-19).
- Quan sát: Langfuse chỉ chạy cục bộ khi bật (mặc định tắt); trên bản demo mới kiểm 6 lượt bằng API (04/11/2026), chưa có chi phí bằng tiền (`costState` luôn `unknown`) và chưa có phân bố độ trễ ([evidence](../evidence/2026-11-04-langfuse-demo.md)).

## Bản demo và lớp luật (bổ sung 26/10/2026)

- **Bản demo khác cấu hình đã đo**: demo dùng B2 với công cụ chọn bởi server, lớp luật ở 3.9 và đường nhanh không gọi LLM; số held-out ở 6.1 đến 6.5 không áp dụng cho bản này và không được cộng gộp với số ở 6.7.
- **Nguy cơ khớp quá với bộ câu của nhóm**: luật được viết từ lỗi quan sát trên chính các câu hỏi của nhóm và chủ dự án, rồi đo lại trên bộ câu cũng do nhóm viết; tỷ lệ 49/52 lượt không cần LLM chỉ nói về bộ câu này, chưa nói về câu của người dùng khác. Cần bộ câu do người ngoài viết để đo tổng quát.
- **Luật có giới hạn ngôn ngữ**: từ vựng viết tay (loại hàng, màu, từ địa phương, từ đệm); câu ngoài từ vựng được chuyển cho model nên an toàn nhưng chậm hơn; sửa lỗi gõ chỉ một kiểu (gõ lặp chữ); màu không dấu chỉ đọc khi đứng sau "màu".
- **Tỷ giá quy đổi** 25.000 đ/USD là số cố định để demo, câu trả lời ghi rõ, không phải tỷ giá thị trường. "Rẻ nhất" chỉ xếp trong các mẫu tìm được, không phải toàn danh mục.
- **Hai runtime lệch nhau**: các luật tư vấn chỉ có ở Python; runtime Node chỉ dùng chung phần đọc ý định (có bộ ca kiểm chung).
- Đường chính sách nhanh (chuyển thẳng sang Support) mới kiểm bằng test, chưa chạy thật.

## Hình thức

- Chưa có rubric của trường nên không tuyên bố đáp ứng quy định hình thức; chưa có slide/Word/PDF theo mẫu.
