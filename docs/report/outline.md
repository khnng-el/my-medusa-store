# Báo cáo đồ án: dàn ý và trạng thái từng chương

Cập nhật 22/10/2026. Đề tài: *Design and Evaluation of a Tool-Grounded Multi-Agent Shopping Assistant on Medusa* ([định hướng](../do-an-ai-multi-agent.md)). Đây là báo cáo kỹ thuật độc lập; **rubric của trường chưa được cung cấp**, nên phần hình thức chưa đối chiếu và không tự nhận đáp ứng quy định nào của trường (xem [backlog](../implementation/backlog.md) BL-13, BL-16).

| Chương | File | Trạng thái | Phụ thuộc / lý do chưa xong |
|---|---|---|---|
| 1. Giới thiệu, mục tiêu, câu hỏi nghiên cứu, đóng góp | [introduction](introduction.md) | **bản nháp đầy đủ** | không |
| 2. Nghiên cứu liên quan | [related-work](related-work.md) | **bản nháp, mức đọc tóm tắt/HTML** | 18 nguồn đã truy cập thật 22/10/2026; chưa ai đọc toàn văn, chưa phải khảo sát có hệ thống (BL-14) |
| 3. Thiết kế hệ thống | [design](design.md) | **bản nháp đầy đủ** | khớp code và trace đến 20/10/2026 |
| 4. Triển khai và đóng góp so với starter | [implementation](implementation.md) | **bản nháp đầy đủ** | số test/CI sẽ cũ dần, ghi rõ ngày |
| 5. Thiết kế thực nghiệm | [evaluation-protocol](evaluation-protocol.md) | **đã freeze 22/10/2026** | hash `e20c5dd8...`; giá khai báo không có; ghi sai khác về số lần chạy ở [results](results.md) |
| 6. Kết quả | [results](results.md) | **bản nháp đầy đủ** | held-out vòng 1 (1 lần chạy mỗi cấu hình); thiếu lần chạy thứ hai và review người (backlog) |
| 7. Phân tích lỗi | [error-analysis](error-analysis.md) | **sơ bộ từ pilot dev** + loại lỗi held-out ở [results](results.md) mục 6.3 | chưa phân tích nội dung từng ca held-out |
| 8. Giới hạn | [limitations](limitations.md) | **bản nháp đầy đủ** | cập nhật khi có kết quả |
| 9. Kết luận | [conclusion](conclusion.md) | **bản nháp đầy đủ** | dựa trên held-out vòng 1; cập nhật nếu chạy đủ 2 lần |
| Phụ lục: ma trận yêu cầu | [requirements-matrix](requirements-matrix.md) | **bản nháp đầy đủ** | cập nhật theo evidence |
| Phụ lục: hồ sơ bảo vệ | [demo/script](../demo/script.md), [demo/slide-outline](../demo/slide-outline.md) | **bản nháp** | điền bảng B0/B1/B2 từ [results](results.md) (1 lần chạy mỗi cấu hình) |

## Quy ước

- Mọi con số có ngày, nguồn (run manifest hoặc evidence) và cỡ mẫu. Mục tiêu 85% task success, 90% citation, p95 12 giây là **mục tiêu đề xuất, chưa đo**.
- Phân biệt rõ phần của Medusa starter (catalog, giá, tồn kho, checkout, auth nền) với đóng góp của đồ án ([implementation](implementation.md) mục 2).
- Dữ liệu là fixture demo 24 sản phẩm và chính sách giả lập, có nhãn demo; không suy ra hiệu quả trên dữ liệu thật.
- Không viết kết quả, citation hay độ chính xác khi chưa có nguồn thật.


Phạm vi và phần dành cho đồ án tốt nghiệp: [scope](scope.md).

Bổ sung 23/10/2026: catalog thật và RAG sản phẩm nằm ở [design](design.md) 3.7, [implementation](implementation.md) 4.2, [results](results.md) 6.6, [limitations](limitations.md), [related-work](related-work.md) 2.1, [conclusion](conclusion.md), [demo](../demo/script.md).
