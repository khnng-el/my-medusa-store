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

## 6.7 Đánh giá đầu-cuối agent tư vấn sản phẩm trên catalog 240 sản phẩm (25/10/2026, ngoài protocol đã freeze)

Phần này **không thuộc** `eval-protocol-v1`. Đối tượng là trợ lý demo (B2, runtime Python, `AI_PYTHON_TOOL_SELECTION=server`: Coordinator là lần gọi model duy nhất ở lượt sản phẩm) trên catalog Fashion Product Images 240 sản phẩm. Bộ `catalog-ui-fpi-v1`: 35 lượt trong 26 hội thoại, gửi qua đúng API công khai mà giao diện dùng; mỗi sản phẩm trả về được đọc lại từ Medusa và so với kỳ vọng (loại hàng theo danh mục, nam/nữ theo bộ sưu tập, màu, size, giá, đúng sản phẩm được nhắc tới, rẻ hơn lần trước, có trích nguồn với câu chính sách, có hỏi lại hoặc tư vấn size). Chấm tự động, không dùng model làm giám khảo. Một lần chạy.

| Nhóm | Lượt | Đạt |
|---|---|---|
| Tìm một lần (loại hàng, nam/nữ, màu, size, ngân sách, không dấu, từ địa phương, gõ sai) | 15 | 14 |
| Hỏi tiếp (màu khác, đổi nam/nữ, đổi loại, "cái thứ 2", so sánh, "rẻ hơn", bỏ điều kiện) | 13 | 13 |
| Chính sách đổi trả | 3 | 2 |
| Hỏi lại câu quá chung, tư vấn size | 4 | 2 |
| **Tổng** | **35** | **31 (89%)** |

- **Độ chính xác điều kiện 1,00**: 29 lượt có sản phẩm, 115 sản phẩm, không sản phẩm nào sai loại, sai nam/nữ, sai màu, sai size hay vượt ngân sách.
- **Thời gian** (phía người gọi API): trung vị 6,6 s, p95 18,5 s, trung bình 7,5 s; 3 lượt trên 15 s. **Lần gọi model**: 37 cho 35 lượt (33 lượt 1 lần, 2 lượt chính sách 2 lần).
- **4 lượt không đạt**: "kurta nữ" không ra sản phẩm (model ghi "nữ" vào trường danh mục, thành bộ lọc chính xác không khớp gì); "chính sách đổi trả" quá hạn 20 s (gateway chậm); "tư vấn cho tôi đồ đẹp" model tự hỏi lại bằng câu khác (bộ chấm lúc đó chỉ nhận đúng câu của cửa hàng; sau đó chấm nhận mọi câu hỏi lại không kèm sản phẩm); lượt tiếp theo "váy & đầm nữ" lỗi `invalid_output` một lần.
- **Sau khi sửa** (giá trị danh mục không phải danh mục cửa hàng chuyển thành từ khóa; câu hỏi lại thống nhất), chạy lại riêng 4 lượt không đạt: 4/4 đạt. Đây không phải lần chạy toàn bộ thứ hai; lỗi `invalid_output` không tái hiện, nguyên nhân chưa xác định (nhiều khả năng một câu trả lời model sai định dạng).
- **Thêm vào giỏ** trên giao diện thật: thẻ có size còn hàng thêm được vào giỏ (trang giỏ hiện sản phẩm, header "Cart (1)"); thẻ có size hết hàng bị khóa nút.

Giới hạn: một lần chạy; bộ câu hỏi và kỳ vọng do chính nhóm viết nên kết quả có xu hướng lạc quan; bộ chấm kiểm tra điều kiện cứng, không đánh giá chất lượng tư vấn hay thứ tự hợp lý (ví dụ sản phẩm hết size vẫn có thể đứng đầu danh sách); số liệu không so sánh trực tiếp được với 6.1 vì khác catalog, khác bộ câu và khác runtime. Tóm tắt máy đọc (không chứa tên sản phẩm của dataset): [summary.json](../../ai-evals/runs/catalog-ui-fpi-v1-20261025/summary.json).

**Bổ sung cùng ngày** (sau các sửa do chủ dự án phát hiện khi thử giao diện và hai luật mới): thêm 5 hội thoại, 9 lượt: size không mang sang loại hàng khác, nhớ số đo, hỏi từ trang sản phẩm (đúng sản phẩm đó), mẫu tương tự (không lặp lại mẫu gốc), phối đồ cơ bản (áo thun nam → quần nam). Chạy riêng từng hội thoại: **9/9 đạt**, 9 lần gọi model, mỗi lượt 2,9-8,6 s. Bộ `catalog-ui-fpi-v1` nay có 44 lượt; chưa chạy lại toàn bộ trong một lần (cần khoảng 50 lần gọi). Tóm tắt: [summary.json](../../ai-evals/runs/catalog-ui-fpi-v1-20261025-additions/summary.json).

**Bổ sung lần hai** (ba luật mới: ngoài phạm vi cửa hàng, ngân sách bằng đồng, "rẻ nhất"): thêm 3 hội thoại, 3/3 đạt khi chạy riêng (2 lần gọi model; bằng chứng `ai-evals/runs/catalog-ui-fpi-v1-20261025-scope-vnd-cheapest/summary.json`). "giày thể thao nam" được trả lời bằng phạm vi cửa hàng trong 0,1 s, không gọi model. "áo sơ mi nam dưới 500k" lần đầu không ra sản phẩm vì model hỏi lại đơn vị tiền và bỏ điều kiện; sau khi sửa (giữ loại hàng và nam/nữ khách đã nêu), một lần quá hạn 20 s do gateway (model được gọi 0,03 s sau khi lượt bắt đầu), lần sau đạt với 5 áo sơ mi nam ≤ 20 USD. "áo thun nữ rẻ nhất" chỉ trả 1 sản phẩm nên thứ tự giá chỉ được kiểm bằng unit test.

**Bổ sung lần ba** (26/10, đặc tính sản phẩm `vi-traits-v1`, đo truy xuất không gọi model): trên 12 câu hỏi về họa tiết, tay áo, dịp mặc, tỷ lệ thẻ hiển thị đúng đặc tính khách hỏi tăng từ 0,433 lên 0,633 (35/38 so với số sản phẩm phù hợp có trong catalog); riêng truy xuất top-10 từ 0,247 lên 0,306 (`ai-evals/runs/catalog-traits-v1-20261026/summary.json`). Chưa chạy đầu-cuối trên giao diện.

**Bổ sung lần bốn** (26/10, đường nhanh `vi-fastpath-v1`): câu hỏi đầu mà luật đọc được trọn (mọi từ được nhận ra) được lập kế hoạch không cần Coordinator LLM. Chạy thật 15 hội thoại một lượt thuộc loại này: 15/15 đạt, độ chính xác điều kiện 1,00 trên 67 sản phẩm, trung vị 0,17 s, 0 lần gọi model (`ai-evals/runs/catalog-ui-fpi-v1-20261026-fastpath/summary.json`). Đây là các câu dễ, được chọn vì luật đọc được; số liệu không đại diện cho mọi câu hỏi, nhưng cho thấy với khoảng 70% câu hỏi đầu trong bộ đánh giá, LLM không cần thiết. Mở rộng sang câu nối tiếp (`vi-fastpath-v2`): 11 hội thoại nhiều lượt, 23/23 lượt đạt, 0 lần gọi model; tổng 38/52 lượt của bộ đánh giá giao diện không cần model. Sau `vi-fastpath-v3` (màu không dấu sau "màu", gõ lặp chữ, số đo, câu chung chung, câu hỏi từ trang sản phẩm): thêm 11/11 lượt đạt không gọi model, tổng 49/52; 3 lượt chính sách vẫn cần model ở Support (từ 2 lần gọi còn 1) và chưa chạy thật.

**Bổ sung lần năm** (26/10, câu gõ không dấu `vi-unaccented-v1`): nhiều khách Việt gõ không dấu. Viết lại các hội thoại của `catalog-ui-fpi-v1` không dấu, giữ nguyên kỳ vọng (`catalog-ui-fpi-unaccented-v1`, 32 hội thoại, 45 lượt; bỏ các hội thoại có chính sách, "do" đứng một mình và câu từ trang sản phẩm). Trước khi sửa, trong 37 câu mở đầu bỏ dấu chỉ 25 câu không cần LLM (bản có dấu: 36); sau khi sửa 34. Chạy thật với model bị khóa ở trần bằng sổ hiện tại (`CATALOG_NO_MODEL=1`, lượt nào cần model sẽ lỗi thay vì tốn lần gọi): **45/45 đạt**, độ chính xác điều kiện 1,00 trên 184 sản phẩm, trung vị 0,14 s, p95 0,18 s, 0 lần gọi model (`ai-evals/runs/catalog-ui-fpi-unaccented-v1-20261026/summary.json`). Giới hạn như trên: cùng bộ câu của nhóm, chỉ bỏ dấu; câu trộn có dấu và không dấu vẫn qua model.

**Tóm tắt các lần chạy của 6.7** (bộ câu tăng dần từ 35 lên 55 lượt; mỗi dòng chạy trên phiên bản code của ngày đó, không phải một lần chạy trọn bộ trên phiên bản cuối):

| Ngày | Phiên bản | Lượt chạy | Đạt | Lần gọi model | Ghi chú |
|---|---|---|---|---|---|
| 25/10 | sau PR #28 | 35 | 31 | 37 | lần chạy trọn bộ duy nhất |
| 25/10 | sau sửa 4 lỗi | 4 | 4 | không ghi riêng | chỉ chạy lại các lượt trượt |
| 25/10 | PR #36 | 9 | 9 | 9 | 5 hội thoại mới |
| 25/10 | PR #37 | 3 | 3 | 2 | thêm 2 lần thử trượt trước khi sửa (1 lỗi luật, 1 quá hạn ở gateway) |
| 26/10 | PR #40 (`vi-fastpath-v1`) | 15 | 15 | 0 | câu hỏi đầu luật đọc trọn |
| 26/10 | PR #41 (`vi-fastpath-v2`) | 23 | 23 | 0 | hội thoại nhiều lượt |
| 26/10 | PR #42 (`vi-fastpath-v3`) | 11 | 11 | 0 | màu không dấu, gõ lặp chữ, số đo, câu chung chung, trang sản phẩm |
| 26/10 | `vi-fastpath-v4` (gõ không dấu) | 45 | 45 | 0 | bộ `catalog-ui-fpi-unaccented-v1`: các hội thoại trên viết lại không dấu, cùng kỳ vọng; chạy với model bị khóa |
| 26/10 | sau sửa hỏi từ trang sản phẩm | 55 | 53 | 0 | **trọn bộ** `catalog-ui-fpi-v1` trên phiên bản cuối, model bị khóa: 2 lượt chính sách cần model nên chưa chạy (`budget_exceeded`); độ chính xác điều kiện 1,00 trên 207 sản phẩm, trung vị 0,13 s |
| 28/10 | `main` sau PR #48 | **55** | **55** | **2** | **lần chạy trọn bộ duy nhất trên phiên bản cuối, model bật**: 53 lượt không cần LLM, 2 lượt chính sách 1 lần gọi mỗi lượt (2,7 s và 2,0 s, có trích nguồn); độ chính xác điều kiện 1,00 trên 207 sản phẩm; trung vị 0,17 s, p95 0,98 s |

**Kết quả dùng cho bản demo là dòng cuối của bảng** (28/10, `ai-evals/runs/catalog-ui-fpi-v1-20261028-full/summary.json`): một lần chạy trọn bộ 55 lượt trên phiên bản cuối với model bật, **55/55 đạt, 2 lần gọi model**, độ chính xác điều kiện 1,00, trung vị 0,17 s, p95 0,98 s (trước khi có lớp luật, 25/10: 31/35, 37 lần gọi, trung vị 6,6 s, p95 18,5 s). Các dòng trước là lịch sử phát triển. Giới hạn không đổi: một lần chạy, bộ câu do nhóm viết và luật được viết từ lỗi trên chính bộ câu đó, chấm ràng buộc cứng. Ngoài bộ đánh giá, câu tự do của kịch bản demo ("mình là nữ, cần một bộ đầm đi đám cưới bạn thân, kín đáo một chút, dưới 40 đô") qua Coordinator LLM 1 lần gọi, 3,4 s, ra 5 mẫu đầm nữ dưới 40 USD; cách hỏi thiếu thông tin hơn ("mình cần một bộ mặc đi đám cưới bạn thân") được model hỏi lại kiểu, màu và ngân sách. Khi chạy trọn bộ này phát hiện một lỗi chưa có ca kiểm thử: hỏi từ trang sản phẩm **giữa** hội thoại thì điều kiện tìm kiếm cũ (màu, size, ngân sách) lọc mất chính sản phẩm đang xem; đã sửa (Medusa bỏ điều kiện cũ khi khách hỏi về một sản phẩm cụ thể) và thêm ca `product-page-focus-after-search` (trước khi sửa 1/6 chuỗi câu thử đạt, sau khi sửa 6/6).
