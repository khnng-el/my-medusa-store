# 1. Giới thiệu

Bản nháp 20/10/2026, cập nhật 22/10/2026. Nguồn: [định hướng đề tài](../do-an-ai-multi-agent.md), [requirements](../implementation/requirements.md).

## 1.1 Bài toán

Khách hàng của một cửa hàng trực tuyến diễn đạt nhu cầu bằng tiếng Việt, đổi điều kiện giữa các lượt hội thoại, yêu cầu so sánh sản phẩm hoặc hỏi chính sách. Một trợ lý hữu ích phải giữ đúng điều kiện (ngân sách, thuộc tính, số lượng, tiền tệ, kênh bán), chỉ dùng dữ liệu có nguồn (giá, tồn kho, thuộc tính, tài liệu chính sách), và hỏi lại hoặc nói rõ khi thiếu dữ liệu thay vì bịa. Ví dụ bám theo bộ kịch bản đánh giá: tìm áo thun trắng dưới 30 USD; thêm điều kiện ở lượt sau; so sánh túi và balo theo giá; hỏi điều kiện đổi trả và xem nguồn.

## 1.2 Câu hỏi nghiên cứu

1. Hệ thống nhiều tác tử có cải thiện tỷ lệ hoàn thành tác vụ so với **một** tác tử dùng cùng công cụ và dữ liệu không (B1 so với B0)?
2. Truy xuất và kiểm chứng bằng công cụ/RAG giúp giảm các phát biểu thiếu căn cứ như thế nào?
3. Chất lượng thay đổi ra sao khi đánh đổi số lượt gọi model, thời gian đáp ứng và chi phí, và việc bỏ riêng Advisor (B2) đóng góp bao nhiêu?

Trả lời tóm tắt (chi tiết và giới hạn ở [results](results.md), [conclusion](conclusion.md)):

1. **Câu 1:** trên 60 kịch bản held-out (một lần chạy mỗi cấu hình) B1 không cải thiện so với B0 (31,7% so với 61,7% đạt ràng buộc cứng); phần lớn thất bại của B1 là timeout 20 giây, nên chưa kết luận được về chất lượng thuần của kiến trúc.
2. **Câu 2:** **chưa trả lời được bằng số liệu**: held-out chỉ đo ràng buộc cứng, chưa có chấm citation/grounding bởi người.
3. **Câu 3:** trả lời một phần: có số lần gọi model, token và độ trễ theo cấu hình (B2 cao nhất, 70,0%, cùng độ trễ gần B0); chưa có chi phí bằng tiền vì giá gateway chưa xác minh.

Protocol: [evaluation-protocol](evaluation-protocol.md).

## 1.3 Đóng góp

- Kiến trúc điều phối **có giới hạn**: một Coordinator và ba chuyên viên (Product, Support, Advisor), quyền công cụ theo vai trò, ngân sách gọi model/tool/thời gian cố định, mọi đầu ra qua validator bằng code ([design](design.md)).
- Hợp đồng dữ liệu độc lập với dataset, nối Medusa theo region và sales channel; ngữ nghĩa thương mại (variant, số lượng, ngân sách, tiền tệ, tồn kho) có phiên bản.
- Bộ 120 kịch bản tiếng Việt có nhãn (60 dev, 60 held-out), runner tái lập, ba cấu hình so sánh B0/B1/B2 và quy trình freeze ([evaluation-protocol](evaluation-protocol.md)).
- Công cụ đánh giá có kiểm soát: review record, mẫu audit, sổ đếm lần gọi model, chẩn đoán lỗi ([review-rubric](../implementation/review-rubric.md), [live-pilot-runbook](../implementation/live-pilot-runbook.md)).
- Vận hành: hội thoại phía server có quyền sở hữu, bộ nhớ sở thích có đồng ý, quan sát đã làm sạch, đóng gói container và CI ([implementation](implementation.md)).

## 1.4 Phạm vi và những gì không làm

Nền thương mại (catalog, giá, tồn kho, giỏ hàng, thanh toán, xác thực khách) là **Medusa**, không tính là code đồ án. Dữ liệu là fixture demo và chính sách giả lập có nhãn; chưa chọn hay nhập dữ liệu thật. Ngoài phạm vi: marketing tự động, dự báo kho, phát hiện gian lận, tự hoàn tiền, ghi đơn hàng; các miền này cần dữ liệu, tiêu chí và quyền thực thi riêng và không được thêm vào chỉ để tăng số agent.

## 1.5 Bố cục báo cáo

Xem [outline](outline.md) cho trạng thái từng chương.
