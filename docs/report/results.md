# 6. Kết quả

Held-out, protocol `eval-protocol-v1` đã freeze (hash `e20c5dd85279a106c2039b38e99eb38d5df1ca4023347d70304923aa8fff7d11`), 60 kịch bản, fixture demo 24 sản phẩm, một model `alitp-intl/deepseek-v4.1-flash` qua gateway `9router.pmai.space` (gateway báo `deepseek-v4.1-flash`), nhiệt độ 0,2, trần 4 lần gọi model, 6 lần gọi tool, 20 s mỗi yêu cầu. Chi phí không báo (giá gateway chưa xác minh). Số liệu từ `ai-evals/runs/heldout-analysis.json` (`pnpm run ai:heldout-analysis`).

**Sai khác so với protocol:** protocol yêu cầu ít nhất 2 lần chạy mỗi cấu hình. Chỉ có **1 lần** mỗi cấu hình, do chủ dự án yêu cầu giới hạn số lần gọi LLM cho phù hợp phạm vi đồ án chuyên ngành. Một lần chạy B0 thứ hai bị dừng sau 3/60 kịch bản (`pl12-b0-held-20261022064938473`, giữ làm bằng chứng, loại khỏi phân tích). Vì vậy **không đo được biến thiên giữa các lần chạy ở held-out**; các khoảng dưới đây chỉ phản ánh độ không chắc chắn do lấy mẫu kịch bản.

## 6.1 Tỷ lệ đạt (ràng buộc cứng theo oracle), 60 kịch bản, 1 lần chạy

| Cấu hình | Đạt/60 | Tỷ lệ (Wilson 95%) | Thất bại có lỗi | Thất bại không lỗi |
|---|---|---|---|---|
| B0 (một agent) | 37 | 61,7% (49,0-72,9) | 15 | 8 |
| B1 (multi-agent đầy đủ) | 19 | 31,7% (21,3-44,2) | 30 | 11 |
| B2 (bỏ Advisor riêng) | 42 | 70,0% (57,5-80,1) | 2 | 16 |

"Đạt" nghĩa là thỏa mọi ràng buộc cứng của oracle, **không** chứng minh câu trả lời đúng hay hữu ích (chưa có review chất lượng của người trên held-out; review hiện có chỉ ở dev).

## 6.2 So sánh ghép cặp (bootstrap theo family, 10 000 lần, seed `pl12-s2-bootstrap-v1`, 10 family)

| So sánh | Chênh lệch (điểm %) | Khoảng 95% |
|---|---|---|
| B1 - B0 | -30,0 | [-56,7; -3,3] |
| B2 - B0 | +8,3 | [-15,0; +33,3] |
| B2 - B1 | +38,3 | [+21,7; +53,3] |

Chỉ B1 so với B0 và B2 so với B1 có khoảng không chứa 0; B2 so với B0 không kết luận được. Với 10 family và một lần chạy, các khoảng này rộng và chưa kiểm soát độ trễ của gateway.

## 6.3 Loại lỗi (lượt có lỗi)

| Cấu hình | Lỗi theo mã |
|---|---|
| B0 | `invalid_output` 8, `invalid_input` 6, `budget_exceeded` 1 |
| B1 | `timeout` 25, `invalid_response` 3, `truncated` 1, `invalid_output` 1 |
| B2 | `timeout` 1, `invalid_response` 1 |

B1 thất bại chủ yếu do **timeout 20 s** (25 lượt, phần lớn ở Advisor), không phải do nội dung sai: 30/41 lần thất bại có lỗi. Độ trễ mỗi lượt p50/p95: B0 6,8/11,7 s; B1 15,6/20,0 s; B2 7,9/15,5 s. B1 chạy sát trần 20 s vì thêm một lần gọi Advisor với bằng chứng dài. Không tách được phần do kiến trúc và phần do độ trễ gateway tại thời điểm chạy vì chỉ có một lần chạy; timeout vẫn nằm trong mẫu số theo protocol.

## 6.4 Tài nguyên (1 lần chạy, 60 kịch bản)

| Cấu hình | Lần gọi model | Token vào | Token ra |
|---|---|---|---|
| B0 | 180 | 970 795 | 32 982 |
| B1 | 217 | 587 070 | 27 996 |
| B2 | 193 | 847 915 | 41 252 |

B1 có ít token vào hơn vì nhiều kịch bản dừng sớm do timeout, nên không so sánh chi phí trực tiếp được.

## 6.5 Diễn giải và giới hạn

- Không có bằng chứng multi-agent đầy đủ (B1) tốt hơn một agent (B0) trong thiết lập này; B1 kém hơn chủ yếu vì độ trễ. B2 (bỏ Advisor) cao nhất nhưng chưa tách biệt có ý nghĩa với B0.
- Giới hạn: fixture demo, 10 family mỗi split, một nhà cung cấp, một model, một lần chạy, thời hạn 20 s cố định, chưa review chất lượng trên held-out, oracle chỉ đo ràng buộc cứng. Prompt/code đã được chỉnh trên dev trước freeze (in-sample với dev, không với held-out).
- Pilot dev trước đó (3/5/5, 8/7/7, 9/9/10 trên 10 case, trong mẫu) chỉ để định hướng sửa lỗi, không phải kết quả.

## 6.6 Truy xuất trên catalog thật (bổ sung 23/10/2026, ngoài protocol đã freeze)

Phần này **không thuộc** protocol `eval-protocol-v1` (bộ kịch bản 120 case và fixture 24 sản phẩm), mà đo riêng tầng truy xuất trên catalog thật 600 sản phẩm. Bộ truy vấn: 30 ý (mỗi ý có bản tiếng Anh và tiếng Việt), nhãn đúng/sai định nghĩa bằng từ khóa trên văn bản gốc trong cùng danh mục (`ai-evals/cases/catalog-retrieval-dev.json`); một lần chạy, không gọi LLM.

**Tác động của việc dịch catalog sang tiếng Việt** (hệ thống lai RRF, truy vấn tiếng Việt):

| Văn bản catalog | hit@5 | MRR@10 | nDCG@10 |
|---|---|---|---|
| Tiếng Anh (gốc) | 0,53 | 0,45 | 0,29 |
| Tiếng Việt (572/600 đã dịch) | 1,00 | 0,95 | 0,72 |

Trên văn bản tiếng Anh, chia đoạn tốt hơn một vector cho cả sản phẩm ở truy vấn tiếng Việt (hit@5 0,60 so với 0,50); trên văn bản tiếng Việt các hệ thống gần trần (hit@5 0,97-1,00). Hai lần đo khác cả ngôn ngữ lẫn độ dài văn bản (bản dịch cắt mô tả ở 700 ký tự), nên không tách riêng được tác động của dịch. Nhãn bằng từ khóa thiên về truy xuất từ vựng.

**Độ bền** (hit@5 / MRR@10 của hệ thống lai, trước và sau ba cải tiến ở 3.7):

| Kiểu câu hỏi | Trước | Sau |
|---|---|---|
| Tiếng Việt chuẩn | 1,00 / 0,95 | 1,00 / 0,95 |
| Không dấu | 0,90 / 0,83 | 0,97 / 0,89 |
| Sai một chữ | 0,97 / 0,85 | 0,97 / 0,88 |
| Diễn đạt khác, từ địa phương | 0,77 / 0,62 | 0,90 / 0,80 |

Con số "diễn đạt khác" sau cải tiến là **lạc quan**: từ điển từ địa phương và các câu diễn đạt do cùng một người viết. Biến thể không dấu và sai chữ được sinh tự động có seed.

**Một lượt qua agent với model thật**: "Tìm ví da nữ dưới 40 USD" (B2, 3 lần gọi model) trả 3 sản phẩm dưới 40 USD còn hàng, giá và tồn kho từ Medusa; sản phẩm thứ nhất đúng yêu cầu, hai sản phẩm còn lại là ví không phải da và túi điện thoại, vì dữ liệu gốc thiếu trường chất liệu nên "da" chỉ được tìm theo ngữ nghĩa; agent ghi "chất liệu: chưa có dữ liệu" thay vì khẳng định. Đây là một ví dụ, không phải đánh giá. Ba lần thử trước đó hết trần 20 giây vì gateway chậm.

**Thử ở tầng agent (23/10/2026, B2, 9 lần gọi)**: mỗi câu chạy agent một lần, câu truy vấn agent gửi xuống RAG được chạy lại không có cải tiến (`CATALOG_ASK_COMPARE=1`, không gọi model) để so sánh trên cùng truy vấn.

| Khách gõ | Agent gửi xuống RAG | Không cải tiến | Có cải tiến |
|---|---|---|---|
| "tim vi da nu duoi 40 usd" | "ví da nữ", giá <= 40 | ví da | ví da (giống nhau) |
| "có bóp da cho con gái không" | "bóp da" | quần da, dây xích bốt, bốt nữ | ví da |
| "đồng hồ nam dâyy da" | "đồng hồ nam da" | đồng hồ nam dây da | giống nhau |

Coordinator (LLM) tự thêm dấu và sửa lỗi gõ trước khi tìm, nên ở tầng agent hai cải tiến đó không tạo khác biệt (vẫn có ích khi tìm trực tiếp); **từ địa phương** thì LLM giữ nguyên ("bóp") và chỉ từ điển mới đưa về đúng ví da. Cả ba câu trả lời đều trong ngân sách, giá và tồn kho từ Medusa. Còn yếu: giới tính ("nữ", "con gái") không được lọc nên lẫn ví nam; danh sách ứng viên có lúc lẫn mặt hàng lạ. Ba lượt, không phải đánh giá.

Báo cáo máy đọc: [tiếng Anh](../../ai-evals/runs/catalog-retrieval-20261022-english-text/report.json), [tiếng Việt](../../ai-evals/runs/catalog-retrieval-20261022-vietnamese-text/report.json), [độ bền trước](../../ai-evals/runs/catalog-robustness-20261023-baseline/report.json), [sau](../../ai-evals/runs/catalog-robustness-20261023-improved/report.json).
