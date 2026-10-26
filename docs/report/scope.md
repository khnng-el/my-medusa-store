# Phạm vi: đồ án chuyên ngành và hướng đồ án tốt nghiệp

**Đồ án chuyên ngành (phạm vi này).** Một trợ lý mua sắm tiếng Việt multi-agent trên Medusa với dữ liệu demo 24 sản phẩm, so sánh B0/B1/B2 trên protocol đã freeze (một model, một lần chạy held-out mỗi cấu hình), kèm CI, review và báo cáo trung thực về giới hạn. Mục tiêu là hệ thống chạy được, đo được và dễ trình bày, không phải sản phẩm thương mại.

**Đã làm ở mức cơ bản (bổ sung 23/10/2026)**: catalog thời trang thật 600 sản phẩm, dịch tiếng Việt, RAG có phiên bản với truy xuất lai trong Docker, agent đọc catalog qua RAG; đánh giá ở tầng truy xuất ([results](results.md) 6.6).

**Làm sâu một agent (bổ sung 26/10/2026)**: chủ dự án chọn giữ kiến trúc multi-agent nhưng tập trung vào **agent tư vấn sản phẩm** của bản demo (B2): catalog 240 sản phẩm có ảnh, giao diện cửa hàng tiếng Việt, lớp luật hỏi tiếp, so sánh, tương tự, phối đồ, tư vấn size, đặc tính sản phẩm, và đường nhanh không gọi LLM ([design](design.md) 3.9); đánh giá đầu-cuối theo ràng buộc cứng trên bộ câu của nhóm ([results](results.md) 6.7).

**Cố ý để cho đồ án tốt nghiệp** (đã ghi trong [backlog](../implementation/backlog.md)): đánh giá agent trên catalog thật theo protocol mới với câu hỏi do người khác viết và người chấm chất lượng (hiện chỉ có bộ câu của nhóm, chấm ràng buộc cứng); Advisor bằng model (phối đồ, tư vấn theo dịp) và thử Advisor nhẹ hơn; dữ liệu có giấy phép rõ, tồn kho thật và catalog lớn hơn, cân bằng nam/nữ; chạy lặp theo protocol (>= 2 lần held-out) và đo độ trễ gateway riêng; chấm chất lượng bởi người trên held-out, rubric của trường; đồng bộ lớp luật sang runtime Node; hosting thật, nhiều instance, giá chi phí xác minh; nhiều model. (Gateway trong runtime Python và đồng bộ `alternatives`/chuẩn hóa `null` đã làm ngày 23/10/2026.)

Lý do giữ gọn: dễ bảo vệ, chi phí gọi LLM nhỏ, mọi kết quả đều kèm giới hạn đã nêu thay vì mở rộng phạm vi quá sức.
