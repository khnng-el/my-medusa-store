# Phạm vi: đồ án chuyên ngành và hướng đồ án tốt nghiệp

**Đồ án chuyên ngành (phạm vi này).** Một trợ lý mua sắm tiếng Việt multi-agent trên Medusa với dữ liệu demo 24 sản phẩm, so sánh B0/B1/B2 trên protocol đã freeze (một model, một lần chạy held-out mỗi cấu hình), kèm CI, review và báo cáo trung thực về giới hạn. Mục tiêu là hệ thống chạy được, đo được và dễ trình bày, không phải sản phẩm thương mại.

**Đã làm ở mức cơ bản (bổ sung 23/10/2026)**: catalog thời trang thật 600 sản phẩm, dịch tiếng Việt, RAG có phiên bản với truy xuất lai trong Docker, agent đọc catalog qua RAG; đánh giá ở tầng truy xuất ([results](results.md) 6.6).

**Cố ý để cho đồ án tốt nghiệp** (đã ghi trong [backlog](../implementation/backlog.md)): đánh giá agent trên catalog thật (protocol mới, câu hỏi do người khác viết), dữ liệu có giấy phép rõ, tồn kho thật và catalog lớn hơn; chạy lặp theo protocol (>= 2 lần held-out) và đo độ trễ gateway riêng; chấm chất lượng bởi người trên held-out, rubric của trường; hỗ trợ gateway trong runtime Python và đồng bộ `alternatives`/chuẩn hóa `null`; hosting thật, nhiều instance, giá chi phí xác minh; thử Advisor nhẹ hơn và nhiều model.

Lý do giữ gọn: dễ bảo vệ, chi phí gọi LLM nhỏ, mọi kết quả đều kèm giới hạn đã nêu thay vì mở rộng phạm vi quá sức.
