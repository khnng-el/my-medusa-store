# Lời nói chi tiết khi demo

Bản 04/11/2026. Đọc cùng [defense-plan](defense-plan.md) (khái niệm, hỏi đáp) và [script](script.md) (bản kịch bản cũ). Số liệu lấy từ [project-brief](project-brief.md) và [results](../report/results.md).

**Cách dùng file này.** Mỗi bước có bốn phần: **Làm** (thao tác), **Nói** (lời nói đủ câu, đọc thẳng được), **Chỉ vào** (chỗ trên màn hình), **Đằng sau** (kỹ thuật, chỉ nói thêm khi có người hỏi hoặc còn thời gian). Lời trong ngoặc kép là lời nói; chữ nghiêng là chỉ dẫn, không đọc to.

**Thời lượng:** đủ 9 câu khoảng 8 đến 10 phút. Rút gọn còn 4 câu (1, 4, 6, 8) khoảng 4 phút.

---

## 0. Chuẩn bị trước buổi

1. `scripts/catalog/demo-ui.sh up`, rồi `scripts/catalog/demo-ui.sh status`: ba dòng `200`.
2. Mở `http://localhost:8000/us/assistant`, zoom 110 đến 125%.
3. Đã đăng nhập tài khoản thử `khach.demo@example.test` (mật khẩu trong `data/catalog/demo-ui/test-account.env`, không đưa lên git). Đơn thử mã 6 nằm trong trang "Đơn hàng".
4. Sổ gọi model: `wc -l ai-evals/budget/gateway-ledger.jsonl`. Ngày 04/11/2026 sổ ở 1491, trần đã nâng lên **1770** (`AI_GATEWAY_MAX_MODEL_CALLS` trong `apps/backend/.env.gateway`, file không lên git; dịch vụ phải khởi động lại mới nhận trần mới). Cả buổi demo tốn khoảng 2 đến 3 lần (câu 4 và 7). Không đổi model khi chưa có quyết định của chủ dự án.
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

---

# PHẦN II. Giải thích toàn bộ dự án: mọi cách làm và kỹ thuật

Phần này để **hiểu thật sâu** và trả lời khi bị hỏi xoáy. Mỗi mục có: nó là gì, đã làm thế nào trong dự án, vì sao chọn cách đó, và một câu nói gọn. Tên file là file thật trong kho mã. Số liệu lấy từ [project-brief](project-brief.md) và [results](../report/results.md); khi nói luôn kèm điều kiện đi kèm số.

## II.1 Bài toán, phạm vi, ai làm gì

- **Bài toán:** khách hỏi mua sắm bằng tiếng Việt (nhiều điều kiện trong một câu, gõ không dấu, đổi ý giữa chừng, nhắc kết quả lượt trước, hỏi chính sách). Trợ lý phải giữ đúng ngân sách, size, màu, số lượng, tiền tệ; chỉ nói điều có nguồn; nói thiếu khi thiếu dữ liệu.
- **Đồ án chuyên ngành, không phải sản phẩm thương mại:** hệ thống chạy được, đo được, dễ trình bày. Các việc cố ý để cho đồ án tốt nghiệp: bộ câu do người ngoài viết cùng người chấm chất lượng, Advisor bằng mô hình, held-out chạy hai lần theo protocol, đo riêng độ trễ gateway, hosting thật.
- **Của Medusa (không phải đóng góp):** catalog, giá theo vùng, tồn kho, giỏ hàng, thanh toán, xác thực khách, trang quản trị, storefront Next.js nền.
- **Của sinh viên:** (1) dịch vụ AI Python `apps/ai-service` (LangGraph, bốn agent, bộ soạn B2, grounding, truy xuất, bộ nhớ, quan sát), khoảng 6,4 nghìn dòng; (2) logic AI phía Medusa và bộ đánh giá bằng TypeScript `apps/backend/src/lib/ai`, khoảng 5,7 nghìn dòng; (3) module phiên, tin nhắn, workflow lượt và API; (4) giao diện chat tiếng Việt; (5) catalog thật và RAG; (6) agent tư vấn sản phẩm của bản demo; (7) tích hợp, đánh giá, vận hành, CI, tài liệu.
- **Câu nói:** "Medusa là cửa hàng. Phần của em là bộ não tư vấn đặt cạnh cửa hàng đó, cùng cách đo xem bộ não đó có đáng tin không."

## II.2 Kiến trúc: bốn khối và một nguyên tắc

| Khối | Công nghệ | Việc |
|---|---|---|
| Storefront | Next.js | Chat, thẻ sản phẩm, "Hành trình xử lý", giỏ hàng, thanh toán, tài khoản (tiếng Việt). Chỉ gọi API phía server. |
| Medusa backend | TypeScript | **Có quyền quyết định**: xác thực khách và kênh bán, phiên hội thoại, quota, đặt trước lượt, công cụ catalog và báo giá, kiểm chứng đầu ra, lưu kết quả. |
| Dịch vụ AI | Python, FastAPI, LangGraph | Chạy đồ thị agent, gọi mô hình, soạn câu. Chỉ nhận ngữ cảnh do Medusa cấp. |
| Mô hình | `alitp-intl/deepseek-v4.1-flash` qua gateway | Chỉ nằm trong lớp provider; không có quyền công cụ ngoài danh sách theo vai trò. |
| Lưu trữ | PostgreSQL, Qdrant | Phiên, tin nhắn, sở thích ở Postgres của Medusa; chỉ mục sản phẩm và chính sách ở Qdrant. |

**Nguyên tắc cốt lõi:** Medusa quyết định ai được làm gì, Python chỉ thực thi trong phạm vi được cấp. Đầu vào từ người dùng, từ công cụ, từ mô hình **đều là dữ liệu không tin cậy**. Khóa gateway chỉ nằm ở backend (`apps/backend/.env.gateway`, git-ignored).

### Một lượt hội thoại đi qua những đâu (nói theo thứ tự này nếu được hỏi "chạy thế nào")
1. Khách gõ; storefront gọi API server (không chạm khóa, không chạm mô hình).
2. Medusa xác thực, kiểm quyền sở hữu phiên **trước bất kỳ lần gọi mô hình nào**, kiểm quota, **đặt trước lượt** (ngân sách và hạn chót bền vững).
3. Medusa gửi cho dịch vụ Python một **envelope** có lease (giấy phép một truy vấn mỗi lượt) và token.
4. Python: kiểm "ngoài phạm vi" → "đường nhanh" nếu luật đọc trọn → nếu không thì Coordinator (một lần gọi mô hình).
5. Lớp luật sau kế hoạch chạy luôn (giữ từ của khách, hỏi tiếp, so sánh, tương tự, size, ngân sách bằng đồng...).
6. Product gọi **một** `catalog_search` hoặc `catalog_get` rồi `commerce_quote` qua cầu nối tới Medusa.
7. Soạn câu trả lời (bộ soạn bằng mã ở B2); Support truy xuất chính sách nếu cần.
8. Medusa **kiểm chứng** (ID, giá, trích dẫn, lease) rồi **cam kết** kết quả nguyên tử, ghi lại `shown`.
9. Storefront hiện thẻ sản phẩm và bảng Hành trình xử lý.

## II.3 Các kỹ thuật, từng cái một

### 1. Tool grounding: dữ kiện đến từ công cụ, không từ trí nhớ mô hình
- **Là gì:** mô hình không trả giá hay tồn kho từ "kiến thức". Nó chỉ gọi công cụ (`catalog_search`, `catalog_get`, `commerce_quote`, truy xuất chính sách); mã chạy công cụ ở Medusa; kết quả đưa lại.
- **Trong dự án:** `medusa_tools.py` (cầu nối), `agents/product.py` (`catalog_search`, rồi `commerce_quote`). Ở bản demo **server chọn công cụ** (`AI_PYTHON_TOOL_SELECTION=server`): Product chỉ có một việc cố định là tìm rồi báo giá, nên không cần hai lần gọi mô hình cho việc đó.
- **Vì sao:** giá và tồn kho sai làm khách mất tin; công cụ cho dữ liệu kiểm được.

### 2. Agent, multi-agent, LangGraph
- **Agent:** vòng lặp "nhìn ngữ cảnh → chọn công cụ → nhận kết quả → trả lời", có trần bước. Ở đây mỗi agent là một **vai trò có quyền công cụ hạn chế**.
- **Bốn vai trò (B1):** Coordinator (đọc câu, chọn nhánh `clarify | product | policy | combined`, lập kế hoạch); Product (tìm và báo giá); Support (truy xuất chính sách và chọn câu có trích dẫn); Advisor (chọn và diễn đạt, nhận gợi ý bộ nhớ).
- **LangGraph:** thư viện chạy đồ thị trạng thái; mỗi nút là một bước. Nó là **mã chạy đồ thị**, không phải agent thứ hai. Validator cũng là mã, không phải vai trò thứ năm. Không phải lượt nào cũng gọi đủ bốn vai trò: clarify 1 lần, product 4, policy 3, combined 4 (B1).
- **Ba cấu hình thí nghiệm:** B0 một agent dùng toàn bộ công cụ; B1 bốn vai trò; B2 giống B1 nhưng **bỏ lời gọi mô hình của Advisor**, phần soạn do bộ soạn bằng mã `no-advisor-composer-v1` đảm nhận. Cùng mô hình, công cụ, dữ liệu, truy xuất, trần ngân sách, validator; chỉ prompt và vai trò khác. Cấu hình do server đọc, không bao giờ chọn theo request.
- **Trần mỗi lượt:** 4 lần gọi mô hình, 6 lần gọi công cụ, 20 giây. Số lần gọi do **ledger** (sổ ghi) giữ; hết trần thì lượt cần mô hình báo lỗi (fail-closed).

### 3. Hợp đồng dữ liệu có phiên bản
- **Là gì:** mọi thứ đi qua biên (Medusa ↔ Python ↔ mô hình) có kiểu và phiên bản; sai kiểu thì từ chối.
- **Trong dự án:** `contracts.py` (Pydantic, `parse` nghiêm ngặt), `commerce-semantics-v2` (giá theo số lượng, ngân sách `lt/lte`, phạm vi `unit/total`, tiền tệ, tồn kho `available/unavailable/unknown`), handoff có kiểu `ai-handoff-v1` chỉ đi qua cạnh hợp lệ. Hai bản Python và TypeScript dùng chung bộ ca (`vi-intent-parity-v1`, golden grounding) để không lệch nhau.
- **Vì sao:** lỗi thường gặp nhất của mô hình là sai định dạng (JSON bọc hàng rào markdown, `attributes` là chuỗi thay vì mảng). Hợp đồng bắt lỗi này ngay ở biên.

### 4. Kiểm chứng đầu ra bằng mã (sáu lớp)
1. Hợp đồng có phiên bản (mục 3).
2. **ID và giá do Medusa đọc lại:** ID sản phẩm phải nằm trong bằng chứng; giá phải khớp báo giá; kênh và tiền tệ đúng ngữ cảnh (`grounding.py`).
3. **Trích dẫn có nguồn:** phải khớp đoạn chính sách được cấp; không có nguồn thì nói chưa có thông tin.
4. **Một truy vấn mỗi lượt** (lease do Medusa cấp).
5. **Hỏi tiếp dựa trên dữ liệu đã ghi:** "cái thứ 2", "rẻ hơn" dùng danh sách `shown` mà Medusa đã lưu, không tin danh sách do mô hình trả.
6. **Trần số lần gọi mô hình** do ledger giữ, fail-closed.
- **Không dùng mô hình thứ hai để kiểm.** Kiểm bằng mã vì mã quyết định được, lặp lại được, không bịa.
- **Không claim miễn nhiễm prompt injection:** nguyên văn nguồn độc hại vẫn có thể hiển thị; chỉ nói đã có các lớp chặn.

### 5. RAG: tìm sản phẩm và chính sách
- **Catalog:** bộ Fashion Product Images; chọn 240 sản phẩm quần áo người lớn có ảnh người mặc; xếp 4 nhóm cửa hàng (Áo, Quần, Váy & đầm, Trang phục truyền thống), 11 loại; tên và mô tả dịch sang tiếng Việt bằng mô hình (chưa có người kiểm); thêm đặc tính lấy từ dữ liệu nguồn (họa tiết, tay áo, chất liệu, dịp mặc). **Tồn kho tổng hợp có nhãn**, giá quy từ INR sang USD theo tỷ giá cố định.
- **Chia đoạn:** theo trường (tóm tắt; mô tả khoảng 450 ký tự, tối đa 600; đặc điểm), mỗi đoạn có tiêu đề ngữ cảnh.
- **Embedding:** `multilingual-e5-small`, chạy cục bộ (`embeddings.py`). Văn bản thành vector; gần nghĩa thì vector gần nhau.
- **Chỉ mục Qdrant có phiên bản:** collection tên là hash của bộ chia đoạn, mô hình và nội dung; nạp xong, kiểm số điểm, mới đổi alias. Đổi chỉ mục không làm hỏng bản đang chạy.
- **Truy xuất lai:** vector (ngữ nghĩa) + **BM25** (từ khóa, bỏ dấu tiếng Việt, `retrieval.py`), gộp bằng **RRF** (điểm = tổng 1/(k + hạng), không cần chuẩn hóa điểm hai bên).
- **Medusa lọc lại chính xác** theo danh mục, size, ngân sách, kênh, vùng. **RAG chỉ đề xuất ứng viên; Medusa quyết định.**
- **Số đo tầng truy xuất** (không gọi mô hình, một lần chạy, 30 ý truy vấn, bản 600 sản phẩm trước khi thu về 240): hit@5 từ 0,53 (văn bản tiếng Anh gốc) lên 1,00 (đã dịch); hai lần đo khác cả ngôn ngữ lẫn độ dài văn bản nên không tách riêng được tác động của dịch. Đặc tính: thẻ đúng đặc tính 0,43 lên 0,63 (12 câu).

### 6. Xử lý tiếng Việt
- **Không dấu:** `normalize_text` và hàm `find` trong `intent.py`: từ có dấu phải khớp đúng; từ gõ không dấu khớp dạng không dấu. Câu không dấu giảm trọng số phần tìm bằng vector (vì mô hình embedding kém hơn với văn bản không dấu).
- **Từ mơ hồ không dấu:** "do" (đỏ hay đó), "nhung", "hay", "dam" sau một từ màu (đậm hay đầm), "tim" (tìm hay tím) → luật nhường cho mô hình thay vì đoán.
- **Sai chính tả:** sửa theo từ vựng catalog; sửa lặp chữ ("thunn", "jeanss"); từ hôm 04/11 đọc "nma"/"anm" là "nam".
- **Từ địa phương:** "bóp", "nón kết", "quần bò" → từ trong catalog.
- **Ý định (`vi-intent-v1`):** nhận nam/nữ và loại hàng; khi truy xuất lọc ngay vì mô hình hay bỏ các từ này. Hai bản TypeScript và Python chung bộ ca.
- **Đặc tính (`vi-traits-v1`):** họa tiết, tay áo, chất liệu, dịp mặc lấy từ dữ liệu nguồn; "dịp" thành từ khóa tìm.

### 7. Định tuyến lai: luật trước, mô hình khi cần
Thứ tự một lượt ở bản demo:
1. **Ngoài phạm vi** (giày, túi, phụ kiện, đồ trẻ em): trả lời ngay phạm vi cửa hàng, 0 lần gọi (`shopping_help.py`).
2. **Đường nhanh (`vi-fastpath` v1 đến v4):** nếu luật nhận ra **mọi** từ trong câu (loại hàng, nam/nữ, màu, size, ngân sách USD hoặc đồng, họa tiết, tay áo, dịp, "rẻ nhất", từ đệm như "tìm", "cho", "mình"), kế hoạch được lập bằng luật, 0 lần gọi. v2 thêm câu hỏi tiếp; v3 thêm màu không dấu, lỗi một chữ, số đo cơ thể, câu quá chung; v4 thêm câu hoàn toàn không dấu.
3. Không thì **Coordinator** (1 lần gọi mô hình).
4. **Lớp luật sau kế hoạch** (luôn chạy, mọi luật có phiên bản và test): giữ từ của khách; đổi loại hàng thì bỏ bộ lọc cũ (`for_new_kind`); hỏi tiếp trên `shown`; tương tự và phối đồ; tư vấn size theo chiều cao, cân nặng; hỏi lại câu quá chung; ngân sách bằng đồng; "rẻ nhất".
5. Product → soạn câu bằng mã → Support nếu hỏi chính sách → Medusa kiểm chứng.

**Luật bảo thủ có chủ đích:** một từ lạ, một số không phải size/ngân sách/thứ tự, hai loại hàng, phủ định, từ không dấu hai nghĩa → nhường cho mô hình. Test bắt hai lỗi "luật quá rộng" ngay khi viết. **Mỗi luật có test cả ca nên đọc và ca phải nhường.**

| Loại lượt | Lần gọi mô hình |
|---|---|
| Luật đọc trọn; ngoài phạm vi; quá chung (hỏi lại); chỉ có số đo | 0 |
| Từ lạ, nhiều loại hàng, phủ định, số lượng, câu mơ hồ | 1 (Coordinator) |
| Chỉ hỏi chính sách | 1 (Support) |
| Sản phẩm kèm chính sách | 1 (Coordinator; Support chỉ truy xuất) |

### 8. Hỏi tiếp, so sánh, tương tự, size, ngân sách (đều bằng mã)
- **`shown` và hỏi tiếp (`followup.py`, `vi-followup-v1`):** "cái thứ 2", "cái cuối", "so sánh cái 1 và 3", "rẻ hơn", "bỏ điều kiện màu". `shown` do Medusa ghi từ câu trả lời đã kiểm chứng, nên không tin mô hình khi nói "cái thứ 2 là gì".
- **Sửa 04/11/2026:** "rẻ hơn cái đầu" là tìm dưới giá cái đầu; "xem thêm / xem váy khác" bỏ các mẫu đã hiện và mở rộng tìm kiếm; "cái 7" khi chỉ có 5 sản phẩm thì báo không có; "thứ 7" đứng một mình không bị hiểu thành vị trí.
- **So sánh (`compare.py`, `vi-compare-v1`):** đoạn "So sánh nhanh" và bảng dựng từ dữ liệu Medusa (chênh giá, tồn kho, thuộc tính giống và khác). Không có gì mà thẻ không hiện.
- **Tương tự và phối đồ (`vi-related-v1`):** tìm mẫu từ loại và giới tính đã xác minh của sản phẩm; áo đi với quần hoặc chân váy, đầm đi với áo khoác. Luật cơ bản, bước nhẹ hướng tới Advisor của đồ án tốt nghiệp.
- **Tư vấn size (`vi-size-chart-v1`):** từ chiều cao, cân nặng theo bảng size tham khảo của cửa hàng (không phải số đo thật); số đo được nhớ trong phiên.
- **Hỏi lại câu quá chung (`vi-clarify-v1`).**
- **Ngân sách bằng đồng:** "dưới 500k" quy đổi theo tỷ giá demo 25.000 đ/USD, ghi rõ trong câu trả lời, không hỏi lại.
- **Câu rỗng:** nói "Đang tìm: …" (giao diện dùng dòng này để tạo nút nới điều kiện) rồi "Cửa hàng chưa có sản phẩm nào khớp đủ các điều kiện này".

### 9. Phiên, bộ nhớ, quan sát, vận hành
- **Phiên phía server:** khách đăng nhập hoặc khách ẩn danh có capability; quyền sở hữu kiểm ở Medusa trước mọi lần gọi mô hình; replay trả kết quả đã cam kết, không gọi lại mô hình; **không claim exactly-once**.
- **Đặt trước lượt (reservation):** ngân sách và hạn chót bền vững ở Medusa, cam kết nguyên tử.
- **Bộ nhớ sở thích:** chỉ khách đăng nhập đã đồng ý, theo kênh bán, TTL 1 đến 30 ngày, xóa khi rút đồng ý; chỉ Advisor nhận gợi ý xếp hạng; mặc định tắt. Chưa tự trích sở thích từ hội thoại; tác động lên xếp hạng chưa đo.
- **Quan sát:** trace đã làm sạch (không lưu nội dung câu hỏi) ra Langfuse khi bật. Bảng "Hành trình xử lý" trên giao diện liệt kê các bước của lượt (luật, công cụ, kiểm chứng, lần gọi mô hình) do dịch vụ trả về cùng câu trả lời.
- **Vận hành:** container staging cục bộ (gateway TLS, Postgres, Redis, Qdrant); sao lưu, khôi phục, rollback đã thử cục bộ (sao lưu không mã hóa, không PITR); **CI GitHub 4 job** (node, python, db, db-python) chạy trên mọi PR.
- **Mặc định an toàn:** bộ nhớ, checkpoint, xuất trace đều tắt; cấu hình lệch phiên bản giữa Medusa và Python thì dừng.

### 10. Đánh giá: cách đo
- **Protocol `eval-protocol-v1`:** 120 kịch bản tiếng Việt có nhãn, 60 dev (tinh chỉnh prompt, truy xuất, luật) và 60 held-out (chỉ chấm cuối), mỗi bên 10 family. Kịch bản nhiều lượt và biến thể gần trùng nằm cùng split.
- **Freeze 22/10/2026:** protocol gắn với hai file case bằng sha256; đổi một case thì kiểm `ai:protocol check` đỏ; runner **từ chối** chạy held-out khi chưa freeze; sửa sau khi xem held-out thì run mới có version mới, không ghi đè kết quả xấu.
- **Chỉ số chính:** task success theo **oracle** (đúng mục tiêu và mọi điều kiện bắt buộc), tự động, không có mô hình chấm. Lỗi provider, timeout, đầu ra sai **nằm trong mẫu số**.
- **Thống kê:** đơn vị là kịch bản, **family là cụm** (kịch bản cùng family tương quan); tỷ lệ kèm **khoảng Wilson 95%**; so sánh cấu hình bằng **bootstrap ghép cặp theo family** (10 000 lần, seed `pl12-s2-bootstrap-v1`), báo hiệu số kèm khoảng, không báo p-value đơn lẻ.
- **Sai khác so với protocol:** protocol yêu cầu hai lần chạy held-out mỗi cấu hình, thực tế **một lần** vì giới hạn chi phí.
- **Kết quả:** B0 37/60 (61,7%; 49,0–72,9), B1 19/60 (31,7%; 21,3–44,2), B2 42/60 (70,0%; 57,5–80,1). B1−B0 −30,0 [−56,7; −3,3]; B2−B1 +38,3 [+21,7; +53,3]; B2−B0 +8,3 [−15,0; +33,3] chứa 0. B1 thua chủ yếu vì quá hạn 20 giây (25 trên 41 lượt lỗi).
- **Đánh giá bản demo (`catalog-ui-fpi-v1`, `scripts/catalog/eval-ui.mjs`):** gửi đúng qua API công khai mà giao diện dùng; mỗi sản phẩm trả về được đọc lại từ Medusa và so với kỳ vọng (loại hàng, giới tính, màu, size, ngân sách, đúng sản phẩm được nhắc), **không có mô hình chấm**. 25/10: 31/35 lượt, 37 lần gọi, trung vị 6,6 s. 28/10 (phiên bản cuối): **55/55**, 2 lần gọi, trung vị 0,17 s, độ chính xác điều kiện 1,00 trên 207 sản phẩm. Chạy lại 04/11 sau khi sửa: vẫn 55/55.
- **Tự kiểm bằng câu mới (04/11):** 47 câu qua API công khai tìm ra 5 điểm yếu mà bộ 55 câu không bắt được; đã sửa có test. Đây là minh chứng cho giới hạn "bộ câu do nhóm viết".

### 11. Cách làm (quy trình kỹ thuật)
- **Tách kiểm thử kỹ thuật và nghiệm thu bằng mô hình thật:** test không thay cho kết quả mô hình thật.
- **Không ghi đè bằng chứng thô:** run, manifest, ledger giữ nguyên; đổi hành vi thì có phiên bản mới.
- **Mặc định an toàn, fail-closed**, trung thực về giới hạn (mỗi báo cáo có mục giới hạn).
- **Gọi mô hình vừa đủ**, khớp lời khuyên *Building effective agents* của Anthropic: tìm giải pháp đơn giản nhất, chỉ tăng độ phức tạp khi cần.
- **Viết test trước, sửa theo lỗi quan sát thật:** đọc lượt thật từ bảng `ai_message` của DB demo; mỗi luật có test cho ca nên đọc và ca nhường.
- **Quy mô:** 49 PR (nay là 50) vào `main`, mỗi PR chỉ gộp khi CI đạt. Kiểm thử: 692 test Python (ruff và mypy sạch), 726 test backend (63 suite, số 26/10, kiểm lại trước buổi); suite DB và suite khởi động service thật chạy riêng.
- **Bài học đã ghi:** đừng `git add -A` sau khi chạy script CI tại máy; chạy pytest sau khi sửa file case của `ai-evals`.

### 12. Quan sát bằng Langfuse (tùy chọn, mặc định tắt)
- **Là gì:** mỗi lượt là một trace gồm các span `medusa.turn → medusa.dispatch → python.turn → agent.* → tool / model → validation → medusa.commit`, xuất theo chuẩn OpenTelemetry sang Langfuse chạy cục bộ (`127.0.0.1:13090`). Chỉ gửi **metadata đã làm sạch** (tên bước, thời gian, số token, phiên bản prompt), **không gửi nội dung** câu hỏi hay câu trả lời. Mặc định tắt; bật bằng `AI_TELEMETRY_MODE=metadata` kèm khóa.
- **Đã chạy trên bản demo 04/11/2026** ([evidence](../evidence/2026-11-04-langfuse-demo.md)): 6 lượt thật cho ra 6 trace. Lượt luật đọc trọn **không có span `model`**; lượt chính sách và lượt câu tự do có **đúng một** span `model` (khoảng 1,6 s và 1,9 s). Payload không chứa chữ nào của nội dung.
- **Câu nói:** "Em mở trace của một lượt: các bước màu tím trong bảng Hành trình chính là span `model` ở đây. Lượt này luật xử lý hết nên không có span model nào."
- **Giới hạn:** sáu lượt, một lần chạy, kiểm bằng API; chưa có chi phí bằng tiền (`costState` luôn `unknown`); Langfuse chưa nằm trong CI.
- **Chạy lại để cho hội đồng xem:**
  1. `uv run --project apps/ai-service --frozen python apps/ai-service/scripts/langfuse_local.py start`
  2. `uv run --project apps/ai-service --frozen python apps/ai-service/scripts/langfuse_local.py run -- scripts/catalog/demo-ui.sh up`
  3. Mở `http://127.0.0.1:13090`; email đăng nhập `pl09-local@example.test`, mật khẩu do script sinh nằm trong file trạng thái tạm (đường dẫn ở `docs/evidence/logs/2026-10-13-pl09-s1/langfuse-owned-path.txt`; không ghi vào tài liệu).
  4. Xong buổi: `... langfuse_local.py stop`, rồi `scripts/catalog/demo-ui.sh up` (telemetry tắt).

## II.4 Mỗi kỹ thuật, một câu để nói khi demo

| Đang chỉ vào | Câu nói |
|---|---|
| Thẻ sản phẩm có giá | "Giá này Medusa vừa đọc lại; mô hình không được tự viết giá." |
| "luật đọc trọn câu hỏi: không cần gọi LLM" | "Câu rõ ràng thì luật làm hết, mô hình chỉ tham gia khi câu mơ hồ." |
| Bước màu tím | "Đây là lần gọi mô hình duy nhất của lượt; các bước còn lại là luật và Medusa. Trong Langfuse nó là span `model`." |
| Câu không dấu | "Tìm bằng từ khóa đã bỏ dấu kết hợp tìm theo nghĩa, gộp bằng RRF." |
| "Cái thứ 2" / "rẻ hơn" | "Lấy từ danh sách Medusa đã ghi, không từ trí nhớ mô hình." |
| "So sánh nhanh" | "Dựng bằng mã từ dữ liệu; thẻ không hiện thì đoạn này cũng không nói." |
| Trả lời chính sách có trích nguồn | "Phải khớp đoạn tài liệu được cấp; không có thì nói chưa có thông tin." |
| Ngoài phạm vi | "Nói thẳng không bán, không bịa sản phẩm cho đủ." |
| Size hết hàng bị khóa | "Phần này là Medusa hoàn toàn; trợ lý không can thiệp." |

## II.5 Ba điều luôn kèm theo số

Held-out chỉ chạy một lần. 55/55 là bộ câu do nhóm viết, luật viết từ lỗi trên chính bộ câu đó, chấm ràng buộc cứng. Bản demo khác cấu hình đã đo ở held-out, hai bộ số không cộng gộp.
