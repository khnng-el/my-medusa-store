# Báo cáo đồ án: dàn ý và trạng thái từng chương

Cập nhật 20/10/2026. Đề tài: *Design and Evaluation of a Tool-Grounded Multi-Agent Shopping Assistant on Medusa* ([định hướng](../do-an-ai-multi-agent.md)). Đây là báo cáo kỹ thuật độc lập; **rubric của trường chưa được cung cấp**, nên phần hình thức chưa đối chiếu và không tự nhận đáp ứng quy định nào của trường (xem [backlog](../implementation/backlog.md) BL-13, BL-16).

| Chương | File | Trạng thái | Phụ thuộc / lý do chưa xong |
|---|---|---|---|
| 1. Giới thiệu, mục tiêu, câu hỏi nghiên cứu, đóng góp | [introduction](introduction.md) | **bản nháp đầy đủ** | không |
| 2. Nghiên cứu liên quan | [related-work](related-work.md) | **bản nháp, mức đọc tóm tắt/HTML** | 18 nguồn đã truy cập thật 22/10/2026; chưa ai đọc toàn văn, chưa phải khảo sát có hệ thống (BL-14) |
| 3. Thiết kế hệ thống | [design](design.md) | **bản nháp đầy đủ** | khớp code và trace đến 20/10/2026 |
| 4. Triển khai và đóng góp so với starter | [implementation](implementation.md) | **bản nháp đầy đủ** | số test/CI sẽ cũ dần, ghi rõ ngày |
| 5. Thiết kế thực nghiệm | [evaluation-protocol](evaluation-protocol.md) | **bản nháp, chưa freeze** | còn mục pending (BL-08) |
| 6. Kết quả | [results](results.md) | **chưa có kết quả** | cần held-out sau freeze (BL-08, BL-15); pilot dev không thay thế |
| 7. Phân tích lỗi | [error-analysis](error-analysis.md) | **sơ bộ từ pilot dev** | phân loại lỗi đã chẩn đoán; chưa có phân tích trên held-out |
| 8. Giới hạn | [limitations](limitations.md) | **bản nháp đầy đủ** | cập nhật khi có kết quả |
| 9. Kết luận | [conclusion](conclusion.md) | **chưa viết** | cần kết quả thật |
| Phụ lục: ma trận yêu cầu | [requirements-matrix](requirements-matrix.md) | **bản nháp đầy đủ** | cập nhật theo evidence |
| Phụ lục: hồ sơ bảo vệ | [demo/script](../demo/script.md), [demo/slide-outline](../demo/slide-outline.md) | **bản nháp** | bảng B0/B1/B2 chờ kết quả thật |

## Quy ước

- Mọi con số có ngày, nguồn (run manifest hoặc evidence) và cỡ mẫu. Mục tiêu 85% task success, 90% citation, p95 12 giây là **mục tiêu đề xuất, chưa đo**.
- Phân biệt rõ phần của Medusa starter (catalog, giá, tồn kho, checkout, auth nền) với đóng góp của đồ án ([implementation](implementation.md) mục 2).
- Dữ liệu là fixture demo 24 sản phẩm và chính sách giả lập, có nhãn demo; không suy ra hiệu quả trên dữ liệu thật.
- Không viết kết quả, citation hay độ chính xác khi chưa có nguồn thật.


Phạm vi và phần dành cho đồ án tốt nghiệp: [scope](scope.md).
