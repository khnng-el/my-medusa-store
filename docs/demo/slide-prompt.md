# Prompt làm slide bảo vệ (dán nguyên văn cho công cụ làm slide hoặc một AI khác)

Cách dùng: dán toàn bộ phần trong khung "PROMPT" bên dưới. Trước đó, chuẩn bị thư mục ảnh theo mục 7 của prompt (ảnh chụp màn hình thật) và đính kèm cùng. Số liệu trong prompt lấy từ [results](../report/results.md), [design](../report/design.md) và [script](script.md) (bản 28/10/2026); đổi số nào thì sửa cả ở đây.

---

## PROMPT

Bạn là nhà thiết kế bài thuyết trình, không phải người viết web. Hãy làm bộ slide 16:9 bằng tiếng Việt để một sinh viên bảo vệ đồ án chuyên ngành trước hội đồng trong 12 phút. Người xem phải hiểu được toàn bộ dự án chỉ qua slide: bài toán, cách làm, kết quả đo được, điều chưa chứng minh được. Đọc hết bản mô tả dự án ở mục 1 đến 3 trước khi thiết kế.

### 1. Dự án là gì

**Tên tạm:** Trợ lý mua sắm đa agent trên Medusa. Đồ án chuyên ngành, 2026.

**Bài toán.** Khách của một cửa hàng thời trang trực tuyến hỏi bằng tiếng Việt: đổi điều kiện giữa chừng ("còn màu xanh không?", "thế cho nữ thì sao?"), nhờ so sánh sản phẩm ("so sánh cái 1 và 2"), hỏi chính sách đổi trả, gõ không dấu hoặc gõ sai. Trợ lý phải giữ đúng ngân sách, thuộc tính, size, và chỉ nói điều cửa hàng kiểm chứng được. Giá, tồn kho, size sai làm khách mất tin.

**Nền tảng.** Medusa là cửa hàng mã nguồn mở có sẵn: catalog, giá, tồn kho, giỏ hàng, thanh toán, xác thực đều là của Medusa. Đóng góp của sinh viên là lớp trợ lý AI đặt trên Medusa, bộ đánh giá, và giao diện chat trong cửa hàng.

**Ba câu hỏi nghiên cứu.**
1. Nhiều agent có cải thiện tỷ lệ hoàn thành tác vụ so với một agent dùng cùng công cụ và dữ liệu không?
2. Truy xuất và kiểm chứng bằng công cụ giúp giảm phát biểu thiếu căn cứ đến đâu? (Chưa trả lời được bằng số liệu, vì held-out chỉ đo ràng buộc cứng, chưa có người chấm.)
3. Đánh đổi giữa chất lượng, số lần gọi model, thời gian, chi phí ra sao? (Trả lời một phần; chưa có chi phí bằng tiền vì giá gateway chưa xác minh.)

**Ba cấu hình so sánh** (cùng model, công cụ, dữ liệu, truy xuất, trần ngân sách, validator; chỉ prompt và vai trò khác): B0 một agent; B1 multi-agent đầy đủ (Coordinator + Product + Support + Advisor); B2 bỏ Advisor riêng, phần soạn câu trả lời bằng mã.

### 2. Kiến trúc và cách làm (nội dung cho các slide kỹ thuật)

**Ranh giới tin cậy, bốn khối từ trái sang phải:** Storefront (Next.js: chat, thẻ sản phẩm, giỏ, thanh toán) → Medusa backend (authority: phiên, quyền, giá, tồn kho, kiểm chứng rồi mới lưu) → AI service Python (Coordinator và chuyên viên, công cụ theo vai trò) → gateway LLM (chỉ đề xuất). Khóa gateway chỉ ở cấu hình backend, không tới trình duyệt. Nguyên tắc: Python và model đề xuất, Medusa kiểm chứng ID, giá, trích dẫn rồi mới lưu và hiển thị.

**Vai trò.** Coordinator đọc câu hỏi và lập kế hoạch. Product tìm và tư vấn sản phẩm (catalog_search, catalog_get, commerce_quote). Support trả lời chính sách có trích nguồn. Advisor tư vấn theo số đo; bản dùng model để cho đồ án tốt nghiệp.

**Kiểm chứng đầu ra bằng mã** (sáu lớp): hợp đồng dữ liệu có phiên bản; ID và giá do Medusa đọc lại; trích dẫn phải trỏ tới đoạn tài liệu, thiếu nguồn thì nói chưa có thông tin; lease một truy vấn mỗi lượt; luật hỏi tiếp ("cái thứ 2", "rẻ hơn") dùng danh sách sản phẩm Medusa đã ghi, không tin model; trần số lần gọi model do sổ ledger giữ.

**Thực nghiệm.** 120 kịch bản tiếng Việt có nhãn, chia 60 dev và 60 held-out (mỗi bên 10 family). Tinh chỉnh chỉ trên dev; runner từ chối chạy held-out khi protocol chưa freeze. Thống kê: khoảng Wilson 95% cho tỷ lệ, bootstrap ghép cặp theo family (10 000 lần) cho chênh lệch. Sai khác so với protocol: held-out chỉ chạy một lần mỗi cấu hình để giới hạn chi phí.

**Kết quả held-out** (60 kịch bản, một lần chạy; "đạt" nghĩa là thỏa mọi ràng buộc cứng của oracle, chưa phải chất lượng trả lời):

| Cấu hình | Đạt | Tỷ lệ | Khoảng Wilson 95% |
|---|---|---|---|
| B0 | 37/60 | 61,7% | 49,0 đến 72,9 |
| B1 | 19/60 | 31,7% | 21,3 đến 44,2 |
| B2 | 42/60 | 70,0% | 57,5 đến 80,1 |

Chênh lệch ghép cặp (điểm phần trăm, khoảng 95%): B1 so với B0 là −30,0 [−56,7; −3,3]; B2 so với B1 là +38,3 [+21,7; +53,3]; B2 so với B0 là +8,3 [−15,0; +33,3], khoảng chứa 0 nên chưa kết luận. B1 thất bại chủ yếu do quá hạn 20 giây (25 lượt, phần lớn ở Advisor). Độ trễ p50/p95 mỗi lượt: B0 6,8/11,7 s; B1 15,6/20,0 s; B2 7,9/15,5 s. Kết luận: không có bằng chứng multi-agent đầy đủ tốt hơn một agent trong thiết lập này.

**Quyết định sau held-out:** giữ kiến trúc multi-agent nhưng làm sâu một agent là tư vấn sản phẩm; B2 là trợ lý chính thức của bản demo (B0 và B1 giữ để so sánh); nguyên tắc "luật trước, LLM khi cần"; Advisor bằng model để cho đồ án tốt nghiệp.

**Catalog và truy xuất.** 240 sản phẩm thời trang người lớn, ảnh người mặc, từ bộ Fashion Product Images; tên dịch sang tiếng Việt; họa tiết, tay áo, dịp mặc lấy từ dữ liệu nguồn; chia đoạn và lập chỉ mục có phiên bản trong Qdrant; truy xuất lai BM25 kết hợp vector bằng RRF; Medusa lọc lại và quyết định giá, tồn kho. Số đo (tầng truy xuất, không gọi LLM, trên bản catalog 600 sản phẩm trước khi thu về 240, nhãn bằng từ khóa): hit@5 từ 0,53 (văn bản tiếng Anh gốc) lên 1,00 (văn bản đã dịch) trên 30 ý truy vấn. Thẻ hiển thị đúng họa tiết, tay áo, dịp mặc: 0,43 lên 0,63 trên 12 câu.

**Định tuyến lai trong bản demo.** (1) Câu ngoài phạm vi (giày, túi, đồ trẻ em): trả lời ngay phạm vi cửa hàng, 0 lần gọi model. (2) Luật đọc trọn câu hỏi hoặc câu nối tiếp: lập kế hoạch bằng luật, 0 lần gọi. (3) Có từ lạ, nhiều loại hàng, phủ định: Coordinator LLM, 1 lần gọi. (4) Chỉ hỏi chính sách: Support trả lời có trích nguồn, 1 lần gọi. Sau đó Product và Medusa tìm, kiểm chứng, và câu trả lời được soạn bằng mã. Luật cố tình bảo thủ: một từ lạ là nhường cho model. Các luật này chỉ bật ở chế độ demo, khác cấu hình đã đo ở held-out, nên không được cộng gộp số liệu.

**Đánh giá bản demo** (bộ câu do nhóm viết, chấm ràng buộc cứng: loại hàng, nam/nữ, màu, size, ngân sách, đúng sản phẩm được nhắc tới):

| Ngày | Phiên bản | Lượt | Đạt | Lần gọi model | Thời gian |
|---|---|---|---|---|---|
| 25/10 | trước lớp luật | 35 | 31 | 37 | trung vị 6,6 s, p95 18,5 s |
| 28/10 | phiên bản cuối | 55 | 55 | 2 | trung vị 0,17 s |

Độ chính xác điều kiện 1,00. Giới hạn nói thẳng: một lần chạy mỗi dòng; luật được viết từ lỗi trên chính bộ câu nên có nguy cơ khớp quá; bộ câu tăng từ 35 lên 55 lượt; không đặt cạnh số held-out.

**Kỹ thuật.** 726 test backend (63 suite), 657 test Python kèm ruff và mypy, CI bốn job trên mọi pull request, đóng gói container có sao lưu và khôi phục, quan sát đã làm sạch dữ liệu cá nhân, sổ đếm lần gọi model. Chưa có trong CI: kiểm thử giao diện Playwright và telemetry dùng Docker.

**Giới hạn.** Bản demo khác cấu hình đã đo; bộ câu do nhóm viết; một model, một nhà cung cấp, held-out chỉ chạy vòng 1; chưa có người chấm chất lượng (audit người trên dev chỉ xác nhận bảng của judge, không mù); chưa có chi phí bằng tiền; dữ liệu demo gồm sản phẩm, ảnh, size thật nhưng tồn kho tổng hợp có nhãn, chính sách là tài liệu demo, giá quy từ INR sang USD theo tỷ giá cố định (giao diện hiện thêm "≈ … đ" theo tỷ giá demo 25.000 đ/USD).

**Hướng tiếp theo.** Bộ câu hỏi do người ngoài viết cùng người chấm chất lượng; Advisor bằng model so với bản soạn bằng mã; held-out vòng 2 đủ hai lần chạy và đo riêng độ trễ gateway.

### 3. Cấu trúc 16 slide (có thể gộp xuống 14, không được bỏ ý)

Mỗi slide chỉ một ý. Tiêu đề là câu khẳng định hoặc tên chủ đề, cùng một văn phong cả bộ.

1. **Bìa.** Tên đề tài, một câu bài toán, họ tên sinh viên và giảng viên để trống trong ngoặc vuông.
2. **Bối cảnh.** Ba tình huống của khách (đổi điều kiện, so sánh và chính sách, rủi ro bịa) và bài toán.
3. **Câu hỏi nghiên cứu** và ba cấu hình B0, B1, B2.
4. **Ranh giới tin cậy.** Sơ đồ bốn khối ở mục 2.
5. **Vai trò.** Coordinator và ba chuyên viên; B2 bỏ Advisor riêng.
6. **Kiểm chứng đầu ra.** Sáu lớp kiểm chứng bằng mã.
7. **Thiết kế thực nghiệm.** 120 kịch bản, 60/60, freeze, thống kê, sai khác so với protocol.
8. **Kết quả held-out.** Ba tỷ lệ kèm khoảng tin cậy và ba chênh lệch ghép cặp.
9. **Quyết định sau held-out.** Ba quyết định.
10. **Catalog và truy xuất.** Quy trình năm bước và hai số đo.
11. **Định tuyến lai.** Sơ đồ rẽ nhánh và bảng số lần gọi model.
12. **Demo.** Chín câu hỏi và điều cần chỉ ra ở từng câu (xem mục 6).
13. **Đánh giá bản demo.** Hai lần chạy, giới hạn.
14. **Kỹ thuật và vận hành.**
15. **Giới hạn.**
16. **Hướng tiếp theo** và cảm ơn.

Ghi chú diễn giả cho mỗi slide: 3 đến 6 câu nói tự nhiên, nêu nguồn số liệu, nêu giới hạn của chính con số đó.

### 4. Hướng thiết kế: để bộ slide không có vẻ do AI làm

Hướng thiết kế: tài liệu kỹ thuật biên tập kỹ, kiểu báo cáo nghiên cứu in đẹp, không phải trang giới thiệu sản phẩm. Hãy làm theo các điểm sau.

- **Ảnh thật làm trọng tâm.** Ít nhất 8 trong 16 slide có ảnh chụp màn hình thật của hệ thống (mục 7) hoặc ảnh sản phẩm thật, đặt lớn, có chú thích bằng đường dẫn mảnh chỉ vào đúng chỗ cần xem. Không dùng ảnh stock, không vẽ minh họa người máy, bóng đèn, bánh răng, mạng nơ-ron.
- **Sơ đồ vẽ từ cơ chế thật.** Sơ đồ ở slide 4 và 11 phải thể hiện đúng luồng dữ liệu và chỗ rẽ nhánh đã mô tả ở mục 2, có nhãn trên mũi tên (ví dụ "đề xuất", "kiểm chứng", "0 lần gọi model"), không phải chuỗi hộp giống nhau nối bằng mũi tên.
- **Biểu đồ vẽ từ số thật.** Slide 8 dùng biểu đồ có thanh khoảng tin cậy cho ba cấu hình và biểu đồ chênh lệch có vạch 0. Slide 13 dùng hai cột cạnh nhau với trục riêng. Không dùng vòng tròn phần trăm, không dùng thanh tiến độ trang trí.
- **Mỗi slide một bố cục riêng khi nội dung khác nhau.** Tránh lưới ba thẻ giống hệt nhau lặp qua nhiều slide. Dùng xen kẽ: một con số rất lớn kèm một dòng giải thích; bảng gọn có kẻ ngang mảnh; ảnh tràn nửa slide kèm cột chữ hẹp; một câu trích lớn; hai cột so sánh không đối xứng.
- **Chữ là hệ thống phân cấp, không phải trang trí.** Một font chữ sans có đủ dấu tiếng Việt (Be Vietnam Pro hoặc tương đương) cho tất cả, độ đậm 400 và 700, bốn đến năm cỡ chữ dùng lại cả bộ. Chữ nội dung không dưới 24 px trên khung 1920×1080. Căn trái, lề rộng, khoảng trắng hào phóng.
- **Màu tiết chế.** Nền trắng hoặc xám rất nhạt, một màu nhấn xanh dương đậm, một màu navy cho chữ và vài slide nền tối làm nhịp. Không dùng gradient tím hồng, không bóng đổ nổi, không viền phát sáng, không góc bo lớn; góc vuông hoặc bo rất nhỏ. Màu không được tự nói một mình: trạng thái luôn kèm chữ.
- **Cấm các dấu hiệu quen thuộc của slide do AI sinh:** emoji; biểu tượng tròn nhỏ đặt trên đầu mọi thẻ; ba cột thẻ đều nhau ở mọi slide; chữ "Không chỉ là X, mà là Y"; tiêu đề khoa trương ("Cách mạng hóa", "Tương lai của..."); gạch đầu dòng ba chữ song song kiểu quảng cáo; dấu chấm than; slide cuối "Cảm ơn!" chiếm cả trang với hình trang trí.
- **Giọng văn của người làm đồ án.** Câu ngắn, cụ thể, có con số và ngày tháng. Nói điều hệ thống làm được, đo bằng số, và nói luôn điều chưa làm được. Không hứa hẹn thổi phồng.
- **Nhịp bộ slide.** Chen một slide nền tối ở quyết định (9), demo (12) và kết (16). Slide 12 là slide có nhiều ảnh nhất.
- **Chi tiết nhỏ cho thấy có người làm thật:** mỗi con số có nhãn nguồn ở chân slide (ví dụ "Nguồn: kết quả 6.1, 60 kịch bản, một lần chạy"); số trang dạng "8 / 16"; con số lớn dùng chữ số tabular; tên file hoặc tên công cụ thật khi nhắc tới (catalog_search, commerce_quote, Qdrant, RRF).

### 5. Quy tắc trung thực (bắt buộc, không được làm đẹp số liệu)

- Không thêm, làm tròn hay suy ra con số nào ngoài mục 2.
- Không đặt số held-out (slide 8) và số bản demo (slide 13) trên cùng một biểu đồ hay bảng; hai thiết lập khác nhau về dữ liệu, cấu hình và bộ câu.
- Mỗi con số có cỡ mẫu, ngày và phiên bản ở bên cạnh. Với slide 13 ghi rõ "một lần chạy, bộ câu do nhóm viết, chấm ràng buộc cứng".
- Số hit@5 0,53 lên 1,00 phải ghi "đo trên bản catalog 600 sản phẩm, trước khi thu về 240".
- Đừng viết "B2 tốt nhất". Viết đúng: B2 cao nhất nhưng so với B0 khoảng tin cậy chứa 0 nên chưa kết luận.
- Đừng viết rằng trợ lý "miễn nhiễm prompt injection" hoặc "luôn đúng".
- Không dùng tên hay logo của công ty, trường nếu tôi chưa cung cấp.

### 6. Slide demo (slide 12), nội dung chi tiết

Chín câu, mỗi câu một ảnh chụp thật của giao diện, kèm một dòng "điều cần nhìn":
1. "áo sơ mi nam size M dưới 30 đô": thẻ có ảnh, giá kèm ≈ VND, size còn hàng, nhãn "vì sao hợp"; 0 lần gọi model.
2. Gõ không dấu "con mau xanh khong", rồi "thế còn cho nữ thì sao": điều kiện được giữ và sửa đúng phần khách đổi; 0 lần gọi.
3. "so sánh cái 1 và 2": đoạn "So sánh nhanh" dựng từ dữ liệu cùng bảng so sánh; 0 lần gọi.
4. Câu tự do về đầm đi đám cưới dưới 40 đô: Coordinator LLM xử lý; 1 lần gọi.
5. "tôi cao 1m6 nặng 50kg mặc size gì": tư vấn size theo bảng size của cửa hàng; số đo được nhớ; 0 lần gọi.
6. "giày thể thao nam": nói rõ cửa hàng không bán và phạm vi đang có; 0 lần gọi.
7. "chính sách đổi trả thế nào": trả lời có trích nguồn; 1 lần gọi.
8. Nút "Hỏi trợ lý về sản phẩm này" trên trang sản phẩm: trả lời đúng sản phẩm đang xem.
9. Thêm vào giỏ từ thẻ, thanh toán thử: size hết hàng bị khóa, ra trang "Cảm ơn bạn!" (đơn thử, không thu tiền).

Có thể dựng slide 12 thành một dải ảnh nối tiếp theo thứ tự, hoặc tách làm hai slide nếu chật. Cạnh mỗi ảnh nhắc đến bảng "Hành trình xử lý": bước tím là LLM, các bước còn lại là luật, công cụ và kiểm chứng của Medusa.

### 7. Ảnh và tư liệu tôi sẽ đính kèm

Nếu thiếu ảnh nào, hãy để một khung trống có nhãn "[ẢNH: mô tả cần chụp]" đúng kích thước dự kiến, không tự vẽ thay thế:
- trang chủ cửa hàng; trang chat với một câu trả lời có thẻ sản phẩm;
- bảng "Hành trình xử lý" mở rộng sau một câu (có bước tím);
- đoạn "So sánh nhanh" và bảng so sánh; trang sản phẩm với nút "Hỏi trợ lý về sản phẩm này";
- thẻ có size hết hàng bị khóa; giỏ hàng; trang thanh toán; trang "Cảm ơn bạn!";
- một trace hoặc ledger (không lộ khóa) để minh họa sổ đếm lần gọi model.

Ảnh sản phẩm lấy từ bộ Fashion Product Images chỉ để minh họa trong buổi bảo vệ; ghi nguồn bộ dữ liệu ở chân slide.

### 8. Đầu ra mong muốn

- Bộ slide 16:9 (1920×1080), tiếng Việt, đầy đủ dấu, 14 đến 16 slide.
- Ghi chú diễn giả cho từng slide, tổng khoảng 12 phút.
- Cuối cùng liệt kê: những ảnh còn thiếu cần tôi chụp, những chỗ trống cần điền (họ tên sinh viên, giảng viên, tên đề tài chính thức), và mọi chỗ bạn buộc phải giả định.
