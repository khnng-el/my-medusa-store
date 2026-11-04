# Lời nói chi tiết khi demo

Bản 04/11/2026. Đọc cùng [defense-plan](defense-plan.md) (khái niệm, hỏi đáp) và [script](script.md) (bản kịch bản cũ). Số liệu lấy từ [project-brief](project-brief.md) và [results](../report/results.md).

**Cách dùng file này.** Mỗi bước có bốn phần: **Làm** (thao tác), **Nói** (lời nói đủ câu, đọc thẳng được), **Chỉ vào** (chỗ trên màn hình), **Đằng sau** (kỹ thuật, chỉ nói thêm khi có người hỏi hoặc còn thời gian). Lời trong ngoặc kép là lời nói; chữ nghiêng là chỉ dẫn, không đọc to.

**Thời lượng:** đủ 9 câu khoảng 8 đến 10 phút. Rút gọn còn 4 câu (1, 4, 6, 8) khoảng 4 phút.

---

## 0. Chuẩn bị trước buổi

1. `scripts/catalog/demo-ui.sh up`, rồi `scripts/catalog/demo-ui.sh status`: ba dòng `200`.
2. Mở `http://localhost:8000/us/assistant`, zoom 110 đến 125%.
3. Đã đăng nhập tài khoản thử `khach.demo@example.test` (mật khẩu trong `data/catalog/demo-ui/test-account.env`, không đưa lên git). Đơn thử mã 6 nằm trong trang "Đơn hàng".
4. Sổ gọi model: `wc -l ai-evals/budget/gateway-ledger.jsonl`. Đã dùng 1460, trần hiện tại 1570. Cả buổi tốn khoảng 2 đến 3 lần (câu 4 và 7).
5. Video dự phòng ở cửa sổ riêng: `data/catalog/demo-video/demo-2026-10-28T0307.mp4`.
6. Tắt thông báo, đóng tab thừa, sạc đầy pin.

---

## 1. Mở đầu demo (khoảng 45 giây)

**Làm:** mở trang chủ cửa hàng `http://localhost:8000/us`, cuộn nhẹ cho thấy các nhóm.

**Nói:**
> "Phần này em demo trực tiếp trên một cửa hàng thời trang thật. Cửa hàng có 240 sản phẩm quần áo người lớn, có ảnh người mặc, chia bốn nhóm: Áo, Quần, Váy và đầm, Trang phục truyền thống. Giao diện, giỏ hàng, thanh toán, tài khoản là của Medusa, một nền tảng thương mại mã nguồn mở. Phần của em là trợ lý AI bằng tiếng Việt ở nút 'Hỏi trợ lý' này, cùng bộ đánh giá và giao diện chat."

**Chỉ vào:** thanh danh mục, nút "Hỏi trợ lý", chữ "Medusa Store".

**Nói tiếp:**
> "Trước khi gõ, em nói một nguyên tắc để mọi người theo dõi: **mô hình ngôn ngữ chỉ đề xuất, Medusa mới quyết định**. Giá, tồn kho, size đều do Medusa đọc lại trước khi hiện cho khách. Và sau mỗi câu, em sẽ mở bảng 'Hành trình xử lý' để cho thấy hệ thống đã làm những bước nào, bước nào có gọi mô hình."

**Đằng sau:**
- Dữ liệu: bộ Fashion Product Images, chọn 240 sản phẩm quần áo người lớn có ảnh người mặc. Tên sản phẩm được dịch sang tiếng Việt bằng model, chưa có người kiểm.
- **Tồn kho là dữ liệu tổng hợp có nhãn**, chính sách là tài liệu demo, giá gốc là rupee quy sang USD theo tỷ giá cố định. Nếu có ai hỏi "dữ liệu có thật không", nói đúng như vậy.
- Ảnh và dữ liệu chỉ dùng cho nghiên cứu, không đưa vào kho mã.

---

## 2. Vào trang chat và giới thiệu bảng "Hành trình xử lý" (khoảng 30 giây)

**Làm:** bấm "Hỏi trợ lý", vào trang chat.

**Nói:**
> "Đây là khung chat. Có một thanh gợi ý câu hỏi và ô nhập. Mỗi câu trả lời có một mục 'Hành trình xử lý'. Em xin giải thích cách đọc: bước màu **tím** là lần gọi mô hình ngôn ngữ. Các bước còn lại là luật, công cụ hoặc bước kiểm chứng do Medusa làm. Như vậy các bạn nhìn vào là biết câu này tốn mấy lần gọi mô hình."

**Đằng sau:**
- Mỗi lượt có trần: tối đa **4 lần gọi model, 6 lần gọi công cụ, 20 giây**. Số lần gọi được đếm trong một sổ ghi, có trần cứng.
- Hành trình lấy từ trace đã làm sạch, không lưu nội dung câu hỏi.

---

## 3. Câu 1: tìm sản phẩm cơ bản (khoảng 1 phút, 0 lần gọi model)

**Làm:** gõ `áo sơ mi nam size M dưới 30 đô`, chờ kết quả, mở "Hành trình xử lý".

**Nói (khi kết quả hiện):**
> "Hệ thống trả về năm lựa chọn. Mỗi thẻ có ảnh, giá kèm quy đổi tham khảo ra đồng, các size còn hàng, và một dòng 'vì sao hợp' giải thích tại sao sản phẩm này khớp với câu hỏi. Các bạn chú ý ba điều: tất cả đều là áo sơ mi nam, đều có size M còn hàng, và đều dưới 30 đô."

**Nói (khi mở hành trình):**
> "Trong hành trình, dòng đầu ghi rằng luật đã đọc trọn câu hỏi nên **không cần gọi mô hình**. Cả lượt mất khoảng hai phần mười giây. Nghĩa là câu hỏi rõ ràng thì hệ thống không tốn lần gọi nào."

**Chỉ vào:** thẻ sản phẩm (ảnh, giá, "≈ … đ", size), dòng "vì sao hợp", dòng đầu của hành trình.

**Đằng sau:**
- **Luật trước, LLM khi cần:** một bộ luật tiếng Việt (có phiên bản) nhận ra mọi từ trong câu thì lập kế hoạch ngay, không gọi Coordinator. Luật rất bảo thủ: một từ lạ, số lượng, hai loại hàng, phủ định thì nhường cho mô hình.
- **Bộ lọc cứng theo ý định:** "nam/nữ" và loại hàng được lọc ngay khi truy xuất, vì mô hình hay bỏ sót các từ này.
- **Truy xuất lai:** tìm theo từ khóa (BM25, đã bỏ dấu tiếng Việt) và tìm theo ngữ nghĩa (embedding `multilingual-e5-small`, chỉ mục Qdrant), gộp hai bảng xếp hạng bằng RRF.
- **Medusa lọc lại chính xác** theo danh mục, size, ngân sách, kênh bán, vùng, rồi **đọc lại giá** bằng `commerce_quote`. RAG chỉ đề xuất ứng viên.
- Quy đổi VND: **25.000 đ/USD**, cố định, chỉ để tham khảo. Thanh toán và kiểm chứng giá vẫn bằng USD.
- Nếu ai hỏi "AI nằm ở đâu nếu không gọi model": phần ngôn ngữ mơ hồ nhường cho mô hình (câu 4, 7); phần xác định được thì luật làm, nhanh hơn và kiểm được.

---

## 4. Câu 2: gõ không dấu và đổi điều kiện (khoảng 1 phút, 0 lần gọi)

**Làm:** gõ `con mau xanh khong`. Sau khi có kết quả, gõ `thế còn cho nữ thì sao`.

**Nói (câu đầu):**
> "Em cố ý gõ không dấu và gõ tắt: 'còn màu xanh không'. Người dùng thật rất hay gõ như vậy. Hệ thống hiểu đây là câu hỏi tiếp, giữ nguyên áo sơ mi nam dưới 30 đô, và chỉ đổi màu sang xanh."

**Nói (câu sau):**
> "Giờ em đổi tiếp sang nữ. Hệ thống giữ điều kiện cũ, chỉ sửa phần khách vừa đổi. Nó không bắt khách nói lại từ đầu."

**Chỉ vào:** màu của các thẻ mới, nhãn giới tính trên thẻ, hành trình ghi 0 lần gọi.

**Đằng sau:**
- **Chịu lỗi gõ:** câu không dấu thì giảm trọng số phần tìm bằng vector; sửa chính tả theo từ vựng của catalog; mở rộng từ địa phương (ví dụ "bóp", "nón kết", "quần bò").
- Đo ở tầng truy xuất (không gọi LLM, 30 ý truy vấn, bản catalog 600 sản phẩm trước khi thu về 240): hit@5 câu không dấu 0,90 lên 0,97; từ địa phương 0,77 lên 0,90. Con số cuối **lạc quan** vì từ điển và câu do cùng một người viết.
- **Hỏi tiếp dựa trên dữ liệu đã ghi:** "cái thứ 2", "rẻ hơn" lấy từ danh sách sản phẩm mà Medusa đã lưu cho phiên (`shown`), không tin danh sách do mô hình trả.
- Đổi loại hàng thì bộ lọc cũ bị bỏ, ví dụ từ áo sang quần thì bỏ "sơ mi".

---

## 5. Câu 3: so sánh hai sản phẩm (khoảng 45 giây, 0 lần gọi)

**Làm:** gõ `so sánh cái 1 và 2`.

**Nói:**
> "Em nhờ so sánh hai sản phẩm đầu tiên. Hệ thống đưa ra một đoạn 'So sánh nhanh' và một bảng. Điều quan trọng là **cả đoạn và bảng được dựng bằng mã từ dữ liệu của Medusa**. Mô hình không được tự viết số liệu so sánh, nên không có chuyện nó nhầm giá hay nhầm size."

**Chỉ vào:** đoạn "So sánh nhanh", bảng (giá, size, màu), hành trình ghi 0 lần gọi.

**Đằng sau:**
- Hệ thống hiểu "cái 1 và 2" nhờ danh sách `shown` của lượt trước.
- Nếu hỏi một vị trí không có (ví dụ "cái 7" khi chỉ hiện 5 sản phẩm), hệ thống báo không có, không bịa.
- Có thêm các lớp luật: tìm sản phẩm tương tự, phối đồ cơ bản, "rẻ nhất". Nếu còn thời gian có thể thử `tìm cái giống cái này`.

---

## 6. Câu 4: câu tự do, cần mô hình (khoảng 1 phút 15 giây, 1 lần gọi model)

**Làm:** gõ `mình là nữ, cần một bộ đầm đi đám cưới bạn thân, kín đáo một chút, dưới 40 đô`. Chờ vài giây.

**Nói (trong lúc chờ):**
> "Câu này khó hơn nhiều: có dịp mặc, có sở thích 'kín đáo', có ngân sách, nên luật không đọc trọn được. Hệ thống chuyển cho mô hình, nên các bạn thấy phải chờ vài giây."

**Nói (khi kết quả hiện):**
> "Kết quả là các mẫu đầm nữ dưới 40 đô. Mở hành trình lên, các bạn thấy ở đây có **một bước màu tím**, đó là Coordinator, tức mô hình đọc câu và lập kế hoạch tìm kiếm. Mất khoảng ba giây. Sau bước đó, mọi thứ vẫn do luật và Medusa làm: lọc đúng nữ, đúng đầm, đúng ngân sách, đọc lại giá. Đây chính là nguyên tắc **luật trước, mô hình khi cần**."

**Chỉ vào:** bước màu tím trong hành trình (và số lần gọi bằng 1), các thẻ có giá dưới 40 đô.

**Lưu ý:** kết quả có thể khác giữa các lần chạy. **Đừng hứa trước** sản phẩm nào sẽ hiện. Không chạy lại quá một lần (sổ gọi model có trần).

**Đằng sau:**
- Coordinator chọn một trong bốn nhánh: `clarify`, `product`, `policy`, `combined`. Nó chỉ lập kế hoạch, không viết số liệu.
- Server chọn công cụ ở bản demo (`AI_PYTHON_TOOL_SELECTION=server`): Product gọi một `catalog_search`, rồi `commerce_quote`.
- Phần soạn câu trả lời ở B2 là **mã**, không phải mô hình, nên bản demo chỉ tốn một lần gọi cho lượt này.
- Ở bản trước khi có lớp luật (ngày 25/10), cùng bộ câu tốn 37 lần gọi model, trung vị 6,6 giây. Bản cuối (28/10): 2 lần gọi, trung vị 0,17 giây. Số này **chỉ nói về bộ câu của nhóm**.
- Nếu hội đồng hỏi "luật có làm đẹp số liệu không": không ảnh hưởng held-out vì held-out đo cấu hình không có lớp luật; luật viết từ lỗi trên chính bộ câu nên có nguy cơ khớp quá, em đã ghi rõ.

---

## 7. Câu 5: tư vấn size theo số đo (khoảng 45 giây, 0 lần gọi)

**Làm:** gõ `tôi cao 1m6 nặng 50kg mặc size gì`. Sau đó bấm nút gợi ý `Quần nam …`.

**Nói:**
> "Em hỏi chọn size theo chiều cao và cân nặng. Hệ thống tư vấn dựa trên bảng size của cửa hàng chứ không đoán. Và nó **nhớ số đo của em**: khi em bấm nút gợi ý quần nam, nó không hỏi lại chiều cao, cân nặng nữa."

**Chỉ vào:** câu tư vấn size, nút gợi ý hỏi tiếp, kết quả quần nam với size đã chọn.

**Lưu ý:** nếu hỏi câu này **ngay sau câu 3**, câu trả lời về size có thể kèm lại đoạn "So sánh nhanh" của lượt trước. Theo thứ tự trên (câu 4 nằm giữa) không gặp. Nếu bị hỏi, nói đó là hành vi còn lại của lớp soạn câu khi lượt không có sản phẩm mới.

**Đằng sau:**
- Số đo được nhớ trong phiên. Bộ nhớ sở thích dài hạn là chuyện khác: chỉ cho khách đăng nhập đã đồng ý, có thời hạn 1 đến 30 ngày, xóa khi rút đồng ý, mặc định tắt.
- Nếu số đo ngoài bảng size (ví dụ 1m9, 120kg) hệ thống nên nói rõ chứ không ép một size. Có thể thử khi còn thời gian.

---

## 8. Câu 6: ngoài phạm vi (khoảng 30 giây, 0 lần gọi)

**Làm:** gõ `giày thể thao nam`.

**Nói:**
> "Cửa hàng này chỉ bán quần áo, không bán giày. Hệ thống trả lời thẳng là không bán, và nói rõ cửa hàng đang có những nhóm nào. Nó không bịa ra một sản phẩm cho đủ. Câu trả lời này cũng **không tốn lần gọi mô hình nào**."

**Chỉ vào:** câu trả lời nêu phạm vi, hành trình ghi 0 lần gọi.

**Đằng sau:**
- Bước đầu tiên của mỗi lượt kiểm "ngoài phạm vi" (giày, túi, đồ trẻ em...), trả lời ngay bằng luật.
- Đây là lỗi hay gặp của trợ lý dùng mô hình thuần: cố gắng đưa ra gì đó dù không có hàng.

---

## 9. Câu 7: hỏi chính sách có trích nguồn (khoảng 1 phút, 1 lần gọi model)

**Làm:** gõ `chính sách đổi trả thế nào`. Nếu còn thời gian, hỏi tiếp một điều tài liệu không có, ví dụ `bên bạn có bảo hành không`.

**Nói:**
> "Câu này hỏi chính sách. Ở đây hệ thống dùng agent **Support**: nó truy xuất đoạn chính sách liên quan, rồi trả lời và **ghi rõ nguồn**. Các bạn thấy phần trích nguồn ngay dưới câu trả lời. Mất khoảng hai đến ba giây vì có một lần gọi mô hình."

**Nói (nếu hỏi thêm câu không có trong tài liệu):**
> "Khi em hỏi điều mà tài liệu không có, hệ thống nói là chưa có thông tin chứ không bịa ra một chính sách. Đây là yêu cầu của lớp kiểm chứng: phát biểu nào cũng phải khớp với đoạn tài liệu được cấp."

**Chỉ vào:** phần trích nguồn, bước tím trong hành trình (1 lần gọi).

**Đằng sau:**
- **Trích dẫn có nguồn:** trích dẫn phải khớp passage được cấp; không có nguồn thì nói chưa có thông tin.
- **Tài liệu chính sách là bản demo** do nhóm viết, không phải chính sách của một cửa hàng thật.
- Hỏi sản phẩm kèm chính sách vẫn chỉ tốn 1 lần gọi (Coordinator), Support chỉ truy xuất.

---

## 10. Câu 8: hỏi từ trang sản phẩm (khoảng 45 giây, 0 lần gọi)

**Làm:** vào một trang sản phẩm bất kỳ, bấm "Hỏi trợ lý về sản phẩm này", hỏi `có size nào`.

**Nói:**
> "Từ trang sản phẩm em bấm 'Hỏi trợ lý về sản phẩm này'. Trợ lý tự biết em đang xem sản phẩm nào, nên câu 'có size nào' được hiểu là hỏi về đúng sản phẩm đó. Phía Medusa kiểm tra mã sản phẩm, nên không thể dùng nút này để hỏi về một sản phẩm khác."

**Chỉ vào:** tên sản phẩm trong khung chat, câu trả lời về size.

**Đằng sau:**
- Mã sản phẩm đi qua đường kiểm của Medusa, giống mọi ID khác: ID phải nằm trong bằng chứng, giá phải khớp lần đọc lại.
- Đây cũng là ví dụ cho nguyên tắc "đầu vào từ người dùng là dữ liệu không tin cậy".

---

## 11. Câu 9: thêm vào giỏ và thanh toán thử (khoảng 1 phút 30 giây, 0 lần gọi)

**Làm:** từ kết quả, bấm vào một thẻ sản phẩm, chọn size, bấm "Thêm vào giỏ". Thử bấm một size hết hàng. Vào giỏ, thanh toán: địa chỉ, giao hàng tiêu chuẩn, thanh toán thủ công (thử nghiệm), "Đặt hàng". Cuối cùng mở trang "Tài khoản" → "Đơn hàng".

**Nói:**
> "Từ gợi ý của trợ lý, khách có thể thêm thẳng vào giỏ. Các bạn thấy size nào hết hàng thì **nút bị khóa**, khách không thể chọn. Phần này là Medusa hoàn toàn, trợ lý không can thiệp."
>
> "Giờ em đi qua thanh toán thử: nhập địa chỉ, chọn giao hàng tiêu chuẩn, chọn thanh toán thủ công. Đây là phương thức thử nghiệm, **không thu tiền thật**. Bấm đặt hàng, ra trang xác nhận. Đơn này cũng hiện trong trang 'Đơn hàng' của tài khoản, và toàn bộ trang tài khoản, giỏ hàng, thanh toán đều đã được Việt hóa."

**Chỉ vào:** nút size bị khóa, tổng tiền kèm "≈ … đ", trang "Đặt hàng thành công", danh sách đơn.

**Đằng sau:**
- Ví dụ đơn thử đã có: mã 6, hai áo size M, giao hàng tiêu chuẩn $5,00, tổng $27,86 ≈ 697.000 đ.
- Thanh toán, kiểm chứng giá vẫn bằng USD. Đổi hẳn sang VND cần nạp lại catalog và chỉ mục.
- Tồn kho trong demo là dữ liệu tổng hợp có nhãn. Văn bản lỗi do backend hoặc Stripe trả nguyên văn vẫn là tiếng Anh.

---

## 12. Kết thúc demo (khoảng 45 giây)

**Làm:** quay lại slide.

**Nói:**
> "Tóm lại, qua chín câu các bạn thấy ba điều. Một, hầu hết câu hỏi rõ ràng được xử lý bằng luật, không tốn lần gọi mô hình nào: trên bộ 55 câu của nhóm, chỉ có 2 lần gọi, đều là câu chính sách. Hai, khi câu hỏi mơ hồ hoặc cần diễn đạt, mô hình tham gia đúng một bước, còn dữ kiện vẫn do Medusa đọc và kiểm. Ba, hệ thống nói thẳng khi hàng không có hoặc tài liệu không có."

**Nói thẳng giới hạn (bắt buộc):**
> "Em xin nói rõ ba giới hạn. Đây là bộ câu do nhóm viết, và các luật được viết từ lỗi trên chính bộ câu đó, nên có nguy cơ khớp quá. Em chỉ chạy một lần. Và bản demo này khác cấu hình đã đo ở phần held-out, nên hai bộ số không cộng gộp với nhau."

**Đằng sau:** 55/55 lượt đạt ràng buộc cứng, 2 lần gọi model, trung vị 0,17 giây, p95 0,98 giây, độ chính xác điều kiện 1,00 trên 207 sản phẩm (ngày 28/10/2026). Chấm ràng buộc cứng, không chấm chất lượng tư vấn.

---

## 13. Khi có sự cố

| Sự cố | Nói và làm |
|---|---|
| Model chậm hoặc quá 20 giây | "Đây là độ trễ của cổng gọi mô hình, đúng điều em nói ở phần phân tích: mỗi lượt có trần 20 giây." Rồi chuyển sang video dự phòng. Không gõ lại quá một lần. |
| Trang chat không tải | `scripts/catalog/demo-ui.sh status`; nếu có dòng khác 200 thì chạy `demo-ui.sh up`, chờ khoảng một phút; trong lúc đó chiếu video. |
| Hết lần gọi model | Chiếu video cho câu 4 và 7. Các câu không gọi model vẫn chạy trực tiếp. |
| Kết quả câu 4 khác dự kiến | "Câu này có mô hình tham gia nên mỗi lần có thể khác; điều em muốn cho thấy là bước tím và việc Medusa kiểm lại." |
| Hội đồng ngắt giữa chừng | Trả lời xong thì quay lại đúng câu đang dở. |
| Mất mạng | Dịch vụ chạy cục bộ nên chỉ ảnh hưởng lần gọi mô hình; dùng video. |

---

## 14. Hỏi đáp nhanh trong lúc demo

| Hỏi | Trả lời ngắn |
|---|---|
| Sao câu 1 không gọi AI mà vẫn gọi là trợ lý AI? | Lớp luật là một phần của hệ thống. Mô hình chỉ gọi khi câu mơ hồ. Đây là lựa chọn có đo: ở held-out, thêm lần gọi mô hình (B1) làm chậm đến quá hạn mà không tăng độ đúng. |
| Luật đọc sai thì sao? | Luật bảo thủ: từ lạ, số lượng, hai loại hàng, phủ định thì nhường cho mô hình. Dữ kiện vẫn qua Medusa và các lớp kiểm chứng. |
| Giá có thể sai không? | Giá trên thẻ do Medusa đọc lại ngay lượt đó và phải khớp với báo giá; mô hình không được tự viết giá. |
| Kho có thật không? | Không. Tồn kho tổng hợp có nhãn. Size, ảnh, sản phẩm là thật. |
| Sao hiện giá USD và VND? | Giá nguồn là rupee, quy về USD cố định. VND hiển thị tham khảo theo 25.000 đ/USD, cũng là tỷ giá trợ lý dùng khi khách nói ngân sách bằng đồng. |
| Trợ lý có chống được prompt injection không? | Không claim miễn nhiễm. Đầu vào từ người dùng, công cụ, mô hình đều là dữ liệu không tin cậy; mô hình không có quyền ngoài danh sách công cụ theo vai trò; Medusa và validator kiểm lại. |
| Vì sao dùng gateway bên thứ ba? | Đó là đường truy cập mô hình sẵn có; mô hình ghi là `deepseek-v4.1-flash`; không có bảo đảm độc lập về mô hình được phục vụ. Lỗi gateway bằng 0 ở held-out. |

---

## 15. Điều không được nói

- "B2 tốt nhất" hoặc "trợ lý luôn đúng".
- "Tồn kho thật" hoặc "dữ liệu dùng thương mại được" (chỉ dùng cho nghiên cứu, giấy phép do người đăng tự khai).
- Đặt số held-out cạnh số demo như cùng một thứ.
- "Em đã xác minh bằng người": audit người trên dev chỉ xác nhận bảng của judge, không mù, không độc lập.
- Hứa trước kết quả câu 4.
