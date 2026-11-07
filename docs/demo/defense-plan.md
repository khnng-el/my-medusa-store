# Kế hoạch bảo vệ: hiểu dự án, nói từng slide, thao tác giao diện

Lập 04/11/2026. Deck 15 slide, không có phụ lục: https://claude.ai/artifact/Dz3125nGCqY7m1nGW695ix. Số liệu lấy từ [project-brief](project-brief.md) và [results](../report/results.md). Thời lượng giả định **15 phút nói, 10 phút hỏi đáp**, có thể thêm **5 đến 6 phút demo trực tiếp** (phần D). Chưa biết thời lượng thật thì dùng phương án nói ở phần C.

Cách đọc: A để hiểu, B để biết vì sao chọn kỹ thuật đó, C để nói, D để thao tác, E để trả lời, F để tránh nói sai.

---

## A. Hiểu dự án từ nền tảng

### A1. Một câu và một sơ đồ trong đầu

> Khách hỏi bằng tiếng Việt, mô hình ngôn ngữ **đề xuất**, còn Medusa **quyết định và kiểm chứng** giá, tồn kho, trích dẫn. Rồi đo xem chia việc cho nhiều agent có tốt hơn một agent không.

```
Khách ─► Storefront (Next.js) ─► Medusa backend ─► Dịch vụ AI (Python, LangGraph) ─► LLM (gateway)
                                  ▲ authority         ▲ chỉ chạy trong phạm vi được cấp   ▲ chỉ đề xuất
                                  └──── kết quả luôn quay về Medusa kiểm chứng rồi mới tới khách ────┘
```

### A2. Các khái niệm nền, mỗi khái niệm: là gì, dùng ở đâu, nói thế nào

| Khái niệm | Hiểu đơn giản | Dùng trong đồ án | Câu nói an toàn |
|---|---|---|---|
| **LLM** | Mô hình sinh văn bản theo xác suất; trôi chảy nhưng có thể bịa | `deepseek-v4.1-flash` qua gateway; lập kế hoạch, chọn công cụ, soạn câu | "Mô hình chỉ đề xuất; không có quyền quyết định giá hay tồn kho." |
| **Tool calling** | Model trả về lời gọi hàm có cấu trúc (tên công cụ và tham số), mã chạy hàm rồi đưa kết quả lại | `catalog_search`, `catalog_get`, `commerce_quote`, truy xuất chính sách | "Dữ kiện đến từ công cụ, không từ trí nhớ của model." |
| **Agent** | Vòng lặp: model nhìn ngữ cảnh, chọn công cụ, nhận kết quả, tiếp tục đến khi xong, có trần số bước | Mỗi vai trò là một agent có danh sách công cụ riêng | "Agent ở đây là vai trò có quyền công cụ hạn chế." |
| **Multi-agent** | Chia việc cho nhiều vai trò, có người điều phối | Coordinator + Product + Support + Advisor (B1) | "Đây là điều đồ án đem ra đo, không phải điều mặc định đúng." |
| **LangGraph** | Thư viện chạy đồ thị trạng thái, mỗi nút là một bước | Chạy đồ thị agent | "LangGraph là mã chạy đồ thị, không phải agent thứ hai." |
| **RAG** | Truy xuất tài liệu liên quan rồi mới đưa cho model | Tìm sản phẩm và đoạn chính sách | "RAG chỉ đề xuất ứng viên; Medusa lọc lại và quyết định." |
| **Embedding / vector** | Biến văn bản thành vector; gần nhau về nghĩa thì vector gần nhau | `multilingual-e5-small`, chạy cục bộ | "Tìm theo ngữ nghĩa, không cần trùng từ." |
| **BM25** | Xếp hạng theo từ khóa (tần suất, độ hiếm) | Bỏ dấu tiếng Việt để khớp câu không dấu | "Từ khóa bắt chính xác, vector bắt ý." |
| **RRF** | Gộp hai bảng xếp hạng: điểm = tổng 1/(k + hạng) | Gộp BM25 và vector | "Không cần chuẩn hóa điểm hai bên." |
| **Qdrant** | CSDL vector | Chỉ mục có phiên bản: collection tên là hash, kiểm số điểm rồi mới đổi alias | "Đổi chỉ mục không làm hỏng bản đang chạy." |
| **Grounding** | Mọi phát biểu phải có nguồn kiểm được | Sáu lớp kiểm chứng bằng mã | "Không có nguồn thì nói chưa có thông tin." |
| **Authority** | Bên duy nhất có quyền quyết | Medusa (xác thực, phiên, giá, tồn kho) | "Python chỉ thực thi trong phạm vi Medusa cấp." |
| **Lease / reservation** | Giấy phép một truy vấn mỗi lượt / đặt trước ngân sách và hạn chót của lượt | Chặn gọi tùy tiện, cho phép replay không gọi lại model | "Không claim exactly-once." |
| **Ablation** | Bỏ đúng một thành phần để thấy tác động | B2 = B1 bỏ lời gọi model của Advisor | "B2 đo đúng một cách bỏ Advisor." |
| **Dev / held-out / freeze** | Tập tinh chỉnh / tập chấm cuối / chốt protocol bằng hash trước khi chấm | 60/60 kịch bản, freeze 22/10 | "Runner từ chối chạy held-out khi chưa freeze." |
| **Wilson 95%** | Khoảng tin cậy cho một tỷ lệ | Mỗi tỷ lệ B0/B1/B2 | "Rộng vì chỉ 60 kịch bản." |
| **Bootstrap ghép cặp theo family** | Lấy mẫu lại theo cụm để so hai cấu hình trên cùng kịch bản | 10 000 lần, seed cố định | "Kịch bản cùng family tương quan nên coi family là cụm." |
| **Oracle** | Bộ chấm tự động theo ràng buộc cứng | Đúng mục tiêu và mọi điều kiện bắt buộc | "Đạt nghĩa là thỏa ràng buộc, chưa chứng minh hữu ích." |

### A3. Cách một lượt hội thoại chạy (bản demo)

1. Khách gõ câu. Storefront gọi API server (không bao giờ chạm khóa).
2. Medusa xác thực, kiểm quyền phiên, **đặt trước lượt**.
3. Dịch vụ Python nhận ngữ cảnh qua envelope có lease và token.
4. **Ngoài phạm vi** (giày, túi...) → trả lời ngay, 0 lần gọi model.
5. **Đường nhanh**: luật nhận ra mọi từ → lập kế hoạch bằng luật, 0 lần gọi. Nếu không → **Coordinator LLM** (1 lần).
6. **Lớp luật sau kế hoạch**: giữ từ của khách, đổi loại hàng thì bỏ bộ lọc cũ, hỏi tiếp trên sản phẩm đã hiện, tương tự, phối đồ, size theo chiều cao cân nặng, ngân sách bằng đồng, "rẻ nhất".
7. **Product** gọi một `catalog_search`/`catalog_get` rồi `commerce_quote`.
8. **Soạn câu bằng mã** (B2), kèm "So sánh nhanh" nếu có.
9. **Support** nếu hỏi chính sách (có trích nguồn).
10. **Medusa kiểm chứng** (ID, giá, trích dẫn, lease), lưu, ghi `shown` (danh sách sản phẩm vừa hiện). Khách thấy kết quả.

| Loại lượt | Lần gọi model |
|---|---|
| Luật đọc trọn câu; ngoài phạm vi; câu quá chung; chỉ có số đo | 0 |
| Có từ lạ, nhiều loại hàng, phủ định, số lượng | 1 (Coordinator) |
| Chỉ hỏi chính sách | 1 (Support) |
| Sản phẩm kèm chính sách | 1 (Coordinator; Support chỉ truy xuất) |

### A4. Hai thiết lập khác nhau, đừng lẫn

| | Held-out (slide 11, 12) | Demo (slide 13) |
|---|---|---|
| Cấu hình | B0/B1/B2, model lập kế hoạch và chọn công cụ, **không có lớp luật** | B2 + đường nhanh + lớp luật + công cụ do server chọn |
| Dữ liệu | fixture 24 sản phẩm | catalog thật 240 sản phẩm |
| Bộ câu | 60 kịch bản freeze, 10 family | 55 lượt do nhóm viết |
| Số | 37 · 19 · 42 /60 | 55/55, 2 lần gọi |
| Chạy | một lần | một lần |

**Không cộng gộp, không đặt chung biểu đồ.** Lớp luật viết sau held-out nên không được đo trên held-out.

### A5. Ba điều tự nói trước khi bị hỏi

1. Held-out chỉ chạy **một lần** (protocol yêu cầu hai), khoảng tin cậy rộng.
2. 55/55 là bộ câu **do nhóm viết**, luật viết từ lỗi trên chính bộ câu đó, chấm ràng buộc cứng.
3. Demo khác cấu hình đã đo; hai bộ số không cộng gộp.

---

## B. Kỹ thuật đã dùng và lý do

| Kỹ thuật | Vấn đề giải quyết | Bằng chứng / chỗ xem |
|---|---|---|
| Medusa là authority, AI ở trong phạm vi được cấp | Model không được quyết giá, tồn kho, quyền | Thiết kế 3.1; slide 5 |
| Trần 4 model / 6 tool / 20 s mỗi lượt, ledger | Chi phí và độ trễ có chặn | Ledger 1460/1470; slide 5 |
| Coordinator + 3 chuyên viên (B1) | Giả thuyết: chia vai trò giúp đúng hơn | Kết quả held-out: không hơn B0; slide 6, 11 |
| B2: bỏ lời gọi model của Advisor, soạn bằng mã | Giảm độ trễ, giữ validator | B2 70,0%, p50 7,9 s; slide 12 |
| Sáu lớp kiểm chứng bằng mã | Chặn bịa giá, ID, trích dẫn | Slide 7 |
| Phiên phía server, đặt trước lượt, replay | Không gọi lại model khi lặp; quyền sở hữu kiểm trước | Thiết kế 3.5 |
| Bộ nhớ sở thích có đồng ý, TTL, mặc định tắt | Riêng tư | Memory study; chưa đo tác động xếp hạng |
| Catalog thật 240 sản phẩm, dịch sang tiếng Việt | Dữ liệu gần thực tế | Slide 8; tồn kho tổng hợp có nhãn |
| Truy xuất lai BM25 + E5 bằng RRF, chỉ mục Qdrant có phiên bản | Bắt cả từ khóa lẫn ngữ nghĩa | hit@5 0,53 → 1,00; slide 9 |
| Chịu lỗi gõ: bỏ dấu, sửa chính tả theo từ vựng catalog, từ địa phương | Người Việt gõ không dấu, sai chữ | Slide 9 |
| Bộ lọc cứng theo ý định (`vi-intent-v1`) | Model hay bỏ "nam/nữ", loại hàng | Hai bản TS và Python chung bộ ca `vi-intent-parity-v1` |
| Định tuyến lai: luật trước, LLM khi cần | Giảm gọi model, giảm độ trễ | 37 → 2 lần gọi trên bộ câu của nhóm; slide 13 |
| Protocol freeze bằng hash, Wilson, bootstrap theo family | Đánh giá không rò rỉ, có khoảng tin cậy | Slide 10 |
| CI 4 job, 726 test backend, 657 Python | Kiểm thử hồi quy | Số của 26/10, kiểm lại trước buổi |

Quyết định đáng nêu khi bị hỏi "vì sao": **không tinh chỉnh model** (đề tài là AI ứng dụng có thực nghiệm), **gateway bên thứ ba** (đường truy cập sẵn có, lỗi gateway bằng 0 ở held-out), **luật bảo thủ có chủ đích** (một từ lạ thì nhường cho model).

---

## C. Kịch bản nói từng slide (15 phút)

Quy ước: **[số]** là số phải nói đúng. "Chuyển" là câu nối sang slide sau. Mỗi slide đã có ghi chú đầy đủ hơn trong phần diễn giả của deck.

| # | Slide | Thời lượng | Cộng dồn |
|---|---|---|---|
| 1 | Bìa | 0:30 | 0:30 |
| 2 | Bài toán | 0:45 | 1:15 |
| 3 | Câu hỏi nghiên cứu | 1:00 | 2:15 |
| 4 | Nghiên cứu liên quan | 0:45 | 3:00 |
| 5 | Kiến trúc | 1:30 | 4:30 |
| 6 | Multi-agent, B0/B1/B2 | 1:15 | 5:45 |
| 7 | Tin cậy | 1:15 | 7:00 |
| 8 | Catalog thật và RAG | 0:45 | 7:45 |
| 9 | Đánh giá truy xuất | 0:45 | 8:30 |
| 10 | Phương pháp đánh giá | 1:15 | 9:45 |
| 11 | Kết quả held-out | 1:30 | 11:15 |
| 12 | Phân tích độ trễ | 1:00 | 12:15 |
| 13 | Kiểm chứng đầu-cuối | 1:15 | 13:30 |
| 14 | Thảo luận | 1:00 | 14:30 |
| 15 | Kết luận | 0:45 | 15:15 |

### 1. Bìa (0:30)
- **Nói:** "Em xin trình bày đồ án: hệ thống trợ lý mua sắm đa agent bằng tiếng Việt trên nền tảng Medusa. Giảng viên hướng dẫn là thầy Trần Đình Tân."
- **Phân định ngay:** Medusa lo catalog, giá, tồn kho, giỏ hàng, thanh toán, xác thực. Phần của em là lớp trợ lý AI, bộ đánh giá có kiểm soát và giao diện chat.
- **Chuyển:** "Trước hết là bài toán."

### 2. Bài toán (0:45)
- Chỉ vào bốn câu thật bên trái, nói mỗi câu đặt một yêu cầu: nhiều điều kiện, không dấu, đổi điều kiện giữa chừng, hỏi chính sách.
- **Ý chính:** trợ lý mua sắm không chỉ phải trôi chảy mà phải **đúng**: giá, tồn kho, size sai làm khách mất tin; chính sách phải có nguồn.
- **Nói vấn đề nghiên cứu ở khung navy:** làm sao để trợ lý chỉ nói điều cửa hàng kiểm chứng được.
- **Chuyển:** "Từ đó em đặt ba câu hỏi."

### 3. Câu hỏi nghiên cứu (1:00)
- Đọc RQ1 đến RQ3 ngắn gọn.
- **Nói trước:** RQ2 **chưa trả lời được bằng số liệu**; RQ3 trả lời **một phần** vì chưa có chi phí bằng tiền.
- Nêu bốn đóng góp: kiến trúc có ranh giới tin cậy; bộ so sánh B0/B1/B2 có freeze; catalog thật tiếng Việt với truy xuất lai; lớp tin cậy.
- **Chuyển:** "Các hướng này đã có tiền lệ."

### 4. Nghiên cứu liên quan (0:45)
- **Ý chính:** không tuyên bố ý tưởng mới. Dùng công cụ (ReAct), RAG (Lewis 2020, RRF), điều phối nhiều agent (AutoGen, bài *Building effective agents* khuyên đơn giản trước). Benchmark mua sắm (WebShop, τ-bench) đều tiếng Anh.
- **Khoảng trống:** bộ so sánh có kiểm soát trên miền nhỏ tiếng Việt, công khai lỗi và giới hạn.
- **Trung thực:** phần lớn nguồn mới đọc ở mức tóm tắt (có ghi ở ghi chú).
- **Chuyển:** "Hệ thống được thiết kế như sau."

### 5. Kiến trúc (1:30)
- Đi từ trái sang phải: Storefront → Medusa → AI service → Gateway LLM.
- **Câu then chốt:** "Medusa quyết định ai được làm gì; Python chỉ thực thi trong phạm vi được cấp. Đầu vào từ người dùng, công cụ và model đều là dữ liệu không tin cậy."
- Mũi tên xám: kết quả luôn quay về Medusa trước khi tới khách. Khóa gateway chỉ ở backend.
- Trần mỗi lượt: **[4] lần gọi model, [6] lần gọi công cụ, [20] giây**.
- **Chuyển:** "Bên trong dịch vụ AI là các agent."

### 6. Multi-agent, B0/B1/B2 (1:15)
- Chỉ một điểm điều hướng: Coordinator chọn clarify/product/policy/combined.
- LangGraph là mã chạy đồ thị, validator là mã, **không phải agent thứ hai hay thứ năm**.
- B1 số lần gọi model: clarify **[1]**, product **[4]**, policy **[3]**, combined **[4]**.
- Ba cấu hình: B0 một agent; B1 đầy đủ; B2 bỏ **lời gọi model** của Advisor, soạn bằng mã. Cùng model, công cụ, dữ liệu, trần, validator.
- **Chuyển:** "Nhưng làm sao biết trợ lý không bịa?"

### 7. Tin cậy (1:15)
- Sáu lớp, **tất cả bằng mã**: hợp đồng có phiên bản; ID và giá do Medusa đọc lại; trích dẫn khớp passage; một truy vấn mỗi lượt (lease); hỏi tiếp dựa trên `shown`; trần gọi model (fail-closed).
- Chỉ vào ảnh hai thẻ sản phẩm: thẻ hết hàng thì nút bị khóa.
- **Giới hạn:** không claim miễn nhiễm prompt injection.
- **Chuyển:** "Hệ thống cần dữ liệu thật để thử."

### 8. Catalog thật và RAG (0:45)
- **[240]** sản phẩm quần áo người lớn có ảnh người mặc (Fashion Product Images). Size thật; **tồn kho tổng hợp có nhãn**; giá quy từ INR theo tỷ giá cố định.
- Năm bước: chọn → dịch và thêm đặc tính → chia đoạn và lập chỉ mục Qdrant (E5) → truy xuất lai BM25 + vector bằng RRF → Medusa lọc lại.
- **Câu then chốt:** "RAG chỉ đề xuất, Medusa quyết định dữ kiện."
- **Chuyển:** "Em đo riêng tầng truy xuất."

### 9. Đánh giá truy xuất (0:45)
- Không gọi LLM, một lần chạy, 30 ý truy vấn, **bản catalog 600 sản phẩm trước khi thu về 240**.
- hit@5: tiếng Anh gốc **[0,53]** → văn bản tiếng Việt **[1,00]**. Hai lần đo khác cả ngôn ngữ lẫn độ dài nên không tách được tác động của dịch.
- Độ bền: không dấu 0,90 → 0,97; từ địa phương 0,77 → 0,90, và nói số này **lạc quan** vì cùng một người viết từ điển và câu.
- **Chuyển:** "Giờ đến phần đánh giá hệ thống."

### 10. Phương pháp đánh giá (1:15)
- **[120]** kịch bản: 60 dev, 60 held-out, mỗi bên 10 family. Freeze bằng hash ngày 22/10; runner từ chối chạy held-out khi chưa freeze.
- Công bằng: chung model, công cụ, dữ liệu, truy xuất, trần, validator; chỉ prompt và vai trò khác.
- Chỉ số chính: đạt mọi ràng buộc cứng, tự động; lỗi và timeout vẫn nằm trong mẫu số.
- Thống kê: Wilson 95%; bootstrap ghép cặp theo family, **[10 000]** lần.
- **Nói thẳng sai khác:** protocol yêu cầu hai lần, thực tế **một lần** vì giới hạn chi phí.
- **Chuyển:** "Kết quả như sau."

### 11. Kết quả held-out (1:30)
- B0 **[37/60, 61,7%]**, B1 **[19/60, 31,7%]**, B2 **[42/60, 70,0%]**; khoảng Wilson **[49,0–72,9]**, **[21,3–44,2]**, **[57,5–80,1]**.
- Hiệu số: B1−B0 **[−30,0; −56,7 đến −3,3]**; B2−B1 **[+38,3; +21,7 đến +53,3]**; B2−B0 **[+8,3; −15,0 đến +33,3] chứa 0**.
- **Kết luận RQ1:** không có bằng chứng multi-agent đầy đủ tốt hơn một agent trong thiết lập này. Không nói "B2 tốt nhất".
- "Đạt" chỉ nghĩa là thỏa ràng buộc cứng.
- **Chuyển:** "Vì sao B1 thấp như vậy?"

### 12. Phân tích độ trễ (1:00)
- B1 p50 **[15,6 s]**, p95 **[20,0 s]** chạm trần. Trong **[41]** lượt thất bại của B1, **[25]** là timeout.
- B2 bỏ lời gọi Advisor: p50 **[7,9 s]** gần B0 **[6,8 s]**, chỉ **[1]** timeout.
- **Giới hạn:** chưa tách được độ trễ gateway khỏi kiến trúc (chưa đo riêng).
- **Chuyển:** "Sau held-out, em làm sâu một agent và kiểm chứng trên cửa hàng thật."

### 13. Kiểm chứng đầu-cuối (1:15; hoặc 0:45 + demo trực tiếp)
- Nguyên tắc **luật trước, LLM khi cần**. Chỉ vào bước tím trong bảng Hành trình xử lý: đó là lần gọi LLM duy nhất.
- 28/10: **[55/55]** lượt, **[2]** lần gọi model, trung vị **[0,17 s]**, độ chính xác điều kiện **[1,00]** trên 207 sản phẩm. Trước lớp luật (25/10): 31/35, 37 lần gọi, trung vị 6,6 s.
- **Giới hạn (khung navy):** bộ câu của nhóm, một lần chạy, khác held-out, không cộng gộp.
- **Chuyển:** "Từ đó em rút ra điều gì?"

### 14. Thảo luận (1:00)
- Trái, ba điều có bằng chứng: thêm vai trò là thêm độ trễ; kiểm chứng bằng mã giữ ràng buộc; luật trước LLM giảm số lần gọi (37 → 2 trên bộ câu của nhóm).
- Phải, chưa chứng minh: chất lượng tư vấn do người chấm; B2 hơn B0; người dùng ngoài nhóm, nhiều model, nhiều lần chạy; chi phí tiền; triển khai thật.
- **Chuyển:** "Em xin kết luận."

### 15. Kết luận (0:45)
- RQ1: **chưa** có bằng chứng nhiều agent hơn một agent. RQ2: **chưa đo**. RQ3: **một phần**.
- Hướng tiếp: bộ câu của người ngoài và người chấm; Advisor bằng model; held-out vòng 2 và đo riêng độ trễ gateway.
- Kết: "Em xin mời hội đồng đặt câu hỏi."

### Nếu thiếu thời gian
- Còn 12 phút: gộp slide 4 vào 3 (nói một câu về khoảng trống), gộp 9 vào 8 (chỉ nói 0,53 → 1,00).
- Còn 10 phút: bỏ thêm slide 7 (nói trong slide 5) và rút slide 14 còn một câu mỗi cột.
- Không bao giờ bỏ: slide 10, 11, 12, 15.

---

## D. Kế hoạch thao tác giao diện

### D1. Trước buổi (làm 60 phút trước)

Chạy lần lượt (mỗi lệnh một khối):

```bash
cd /Users/ngockhanh/Documents/my-medusa-store
```
```bash
scripts/catalog/demo-ui.sh up
```
```bash
scripts/catalog/demo-ui.sh status
```
Kỳ vọng: ba dòng `200` (Python `:9100/readyz`, Medusa `:9000/health`, storefront `:8000/us/assistant`).
```bash
wc -l ai-evals/budget/gateway-ledger.jsonl
```
Kỳ vọng: 1460 (trần 1470, còn 10 lần). Cả buổi tốn khoảng 2 đến 3 lần.

- Mở `http://localhost:8000/us/assistant` trên trình duyệt, **zoom 110 đến 125%**, tắt thông báo, đóng tab thừa.
- Mở sẵn một trang sản phẩm bất kỳ (cho câu 8).
- Mở sẵn bảng **Hành trình xử lý** (mỗi câu mở lại sau khi trả lời).
- Có **video dự phòng**: `data/catalog/demo-video/demo-2026-10-28T0307.mp4` (4,3 MB). Để sẵn ở một cửa sổ riêng.
- Chuột, pin laptop, chế độ không làm phiền, đầu ra HDMI đã thử.

**Tập dượt không tốn lần gọi:** `CATALOG_NO_MODEL=1 scripts/catalog/demo-ui.sh up` (câu 4 và 7 sẽ báo lỗi vì cần model). **Trước buổi thật phải khởi động lại không có biến này** (`demo-ui.sh up`).

**Không** nâng trần, **không** đổi model khi chưa có quyết định của chủ dự án.

### D2. Chín câu demo, theo thứ tự

Khi demo chen vào slide 13, nói câu mở: "Đây là cửa hàng thật với 240 sản phẩm; em sẽ cho thấy luật trước, LLM khi cần."

| # | Thao tác | Chỉ ra | Gọi model | Nếu lỗi |
|---|---|---|---|---|
| 1 | Gõ `áo sơ mi nam size M dưới 30 đô` | Thẻ có ảnh, giá kèm ≈ VND, size còn hàng, nhãn "vì sao hợp". Mở Hành trình: "luật đọc trọn câu hỏi: không cần gọi LLM", khoảng 0,2 s | 0 | Tải lại trang, gõ lại |
| 2 | Gõ `con mau xanh khong`, rồi `thế còn cho nữ thì sao` | Giữ điều kiện cũ, chỉ đổi phần khách đổi; câu không dấu đọc như có dấu | 0 | Nói "đường nhanh nhường cho model", chuyển tiếp |
| 3 | Gõ `so sánh cái 1 và 2` | Đoạn "So sánh nhanh" và bảng dựng từ dữ liệu Medusa | 0 | Bỏ qua |
| 4 | Gõ `mình là nữ, cần một bộ đầm đi đám cưới bạn thân, kín đáo một chút, dưới 40 đô` | Hành trình có bước **tím** (Coordinator LLM), ~3 s, 5 mẫu đầm nữ dưới 40 USD. **Đừng hứa trước kết quả**, có thể khác giữa các lần | 1 | Quá hạn 20 s thì nói đó chính là bài học độ trễ gateway, chuyển sang video |
| 5 | Gõ `tôi cao 1m6 nặng 50kg mặc size gì`, rồi bấm nút `Quần nam …` | Tư vấn size theo bảng size; số đo được nhớ | 0 | Bỏ qua |
| 6 | Gõ `giày thể thao nam` | Nói rõ cửa hàng không bán, nêu phạm vi | 0 | |
| 7 | Gõ `chính sách đổi trả thế nào`; nếu còn thời gian hỏi một điều tài liệu không có | Support trả lời có **trích nguồn demo**; câu không có trong tài liệu thì "chưa có thông tin" | 1 | Quá hạn thì nói rõ, không gõ lại quá một lần |
| 8 | Vào trang sản phẩm, bấm "Hỏi trợ lý về sản phẩm này" | Trả lời đúng sản phẩm đang xem (Medusa kiểm ID) | 0 | |
| 9 | Thêm vào giỏ từ thẻ, chọn giao hàng tiêu chuẩn, thanh toán thủ công | Size hết hàng bị khóa; ra trang đơn hàng thử, không thu tiền | 0 | Chỉ cần tới giỏ hàng nếu thiếu thời gian |

**Thời lượng:** đủ chín câu khoảng 5 đến 6 phút. Rút gọn còn bốn câu (1, 4, 6, 8) khoảng 3 phút.

**Chỗ cần tránh:** nếu hỏi câu 5 **ngay sau câu 3**, câu trả lời size vẫn kèm lại đoạn "So sánh nhanh" của lượt trước. Theo thứ tự trên (câu 4 nằm giữa) không gặp. Nếu hội đồng thấy, nói đây là hành vi còn lại của lớp soạn câu khi lượt không có sản phẩm mới.

### D3. Nói gì trong khi thao tác
- Trước khi gõ: "Em gõ câu này, các bạn chú ý số lần gọi model ở bảng Hành trình."
- Sau mỗi câu: một câu chỉ ra điều ở cột "Chỉ ra"; không đọc lại toàn bộ trả lời.
- Khi chờ model (câu 4, 7): nói "Câu này cần model nên chờ vài giây", đừng im lặng.

### D4. Khi có sự cố
| Sự cố | Làm gì |
|---|---|
| Trang chat không tải | `scripts/catalog/demo-ui.sh status`; nếu có dòng khác 200, chạy `demo-ui.sh up` rồi chờ ~1 phút; trong lúc đó chuyển sang video |
| Model quá hạn hoặc lỗi | Nói đúng điều đang xảy ra (trần 20 s, đây là độ trễ gateway), chuyển sang video, không gõ lại hơn một lần (còn 10 lần) |
| Hết 10 lần gọi | Chuyển video cho câu 4 và 7; các câu 0 lần gọi vẫn chạy trực tiếp |
| Mạng hội trường kém | Dịch vụ chạy cục bộ nên không phụ thuộc mạng, trừ lần gọi model; dùng video |
| Hội đồng ngắt giữa chừng | Trả lời xong thì quay lại đúng câu đang dở, không tua |

---

## E. Câu hỏi hội đồng và câu trả lời

Phần này thay cho phụ lục trong deck. Mỗi câu kèm slide để chỉ vào.

| # | Câu hỏi | Trả lời ngắn | Slide |
|---|---|---|---|
| 1 | AI nằm ở đâu nếu phần lớn lượt không gọi LLM? | LLM nhận phần ngôn ngữ mơ hồ (câu tự do, nhiều điều kiện, chính sách có trích nguồn); luật làm phần xác định được; Medusa quyết dữ kiện. Held-out cho thấy thêm một lần gọi model (B1) làm chậm đến quá hạn mà không tăng độ đúng. | 13, 12 |
| 2 | Luật có làm đẹp số liệu không? | Không ảnh hưởng held-out: held-out đo cấu hình không có lớp luật. 55/55 chỉ nói về bộ câu của nhóm; luật viết từ lỗi trên chính bộ câu nên có nguy cơ khớp quá, em đã ghi. | 13, 14 |
| 3 | Luật đọc sai thì sao? | Luật bảo thủ: từ lạ, số lượng, hai loại hàng, phủ định thì nhường cho model; mỗi luật có test cả ca đọc và ca nhường; dữ kiện vẫn qua Medusa và validator. | 13 |
| 4 | Vì sao cần nhiều agent? | Đó chính là câu hỏi nghiên cứu. Kết quả: B1 không hơn B0; B2 hơn B1 rõ, chưa tách được với B0. | 11 |
| 5 | So sánh B0/B1/B2 có công bằng không? | Cùng model, công cụ, dữ liệu, truy xuất, trần, validator; chỉ prompt và vai trò khác; cấu hình do server đọc, không chọn theo request. | 10 |
| 6 | Có rò rỉ held-out không? | Protocol freeze bằng hash; runner từ chối chạy khi chưa freeze; tinh chỉnh chỉ trên dev; lớp luật của demo viết sau held-out và không đo trên held-out. | 10 |
| 7 | Vì sao held-out chỉ một lần? | Giới hạn chi phí gọi model; protocol yêu cầu hai; đã ghi là sai khác, nên khoảng tin cậy rộng. | 10, 11 |
| 8 | B1 thua do kiến trúc hay do độ trễ? | 25/41 lỗi là timeout 20 s, nên chủ yếu là độ trễ; chưa tách khỏi độ trễ gateway vì chưa đo riêng; đó là việc hướng tiếp. | 12 |
| 9 | Sao B2 không gọi là tốt nhất? | Cao nhất nhưng so với B0 khoảng tin cậy [−15,0; +33,3] chứa 0 và chỉ một lần chạy. | 11 |
| 10 | "Đạt" có nghĩa câu trả lời hay không? | Không. Đạt là thỏa mọi ràng buộc cứng của oracle. Chưa có người chấm chất lượng. | 11, 14 |
| 11 | RQ2 trả lời chưa? | Chưa đo: held-out chỉ đo ràng buộc cứng; cần người chấm citation và grounding. | 3, 15 |
| 12 | Độ trễ và chi phí? | Held-out p50/p95: B0 6,8/11,7; B1 15,6/20,0; B2 7,9/15,5 s. Demo: trung vị 0,17 s, p95 0,98 s. Chi phí tiền chưa có vì giá gateway chưa xác minh; chỉ đếm số lần gọi và token. | 12, 13 |
| 13 | Dữ liệu có thật không? | Sản phẩm, ảnh, size thật (Fashion Product Images, chỉ dùng cho nghiên cứu, giấy phép do người đăng tự khai); tồn kho tổng hợp có nhãn; chính sách là tài liệu demo; giá quy từ INR theo tỷ giá cố định. | 8 |
| 14 | Sao giá bằng USD mà hiện VND? | Giá nguồn INR quy về USD; giao diện hiện thêm "≈ … đ" theo 25.000 đ/USD, đúng tỷ giá trợ lý dùng khi khách nói ngân sách bằng đồng; thanh toán vẫn USD. | 13 |
| 15 | RAG làm gì? | Chỉ đề xuất ứng viên theo ngữ nghĩa; Medusa lọc lại và quyết định giá, tồn kho. | 8 |
| 16 | hit@5 0,53 → 1,00 có do dịch không? | Hai lần đo khác cả ngôn ngữ lẫn độ dài văn bản nên không tách riêng được; đo trên 30 ý truy vấn, bản 600 sản phẩm, không gọi LLM. | 9 |
| 17 | Phần nào do sinh viên làm? | Lớp AI (Python và TypeScript), bộ đánh giá, giao diện chat, catalog thật và RAG, vận hành và CI. Medusa lo catalog, giá, tồn kho, giỏ hàng, thanh toán, xác thực. | 1, 3 |
| 18 | Vì sao không tinh chỉnh model? | Đề tài là AI ứng dụng có thực nghiệm: dùng LLM có sẵn, tự xây điều phối, hợp đồng công cụ, kiểm chứng và bộ đánh giá. | 6 |
| 19 | Chống prompt injection? | Không claim miễn nhiễm. Đầu vào từ người dùng, công cụ, model đều không tin cậy; model không có quyền công cụ ngoài danh sách; Medusa và validator kiểm chứng. Nguyên văn nguồn độc hại vẫn có thể hiển thị. | 7 |
| 20 | Bộ nhớ có rò chéo người dùng không? | Quyền sở hữu kiểm ở Medusa trước mọi lần gọi model; chỉ khách đăng nhập đã đồng ý, TTL, xóa khi rút đồng ý, mặc định tắt; rò chéo giữa owner bằng 0 là blocker của memory study. | 7 |
| 21 | Vì sao dùng gateway bên thứ ba? | Đường truy cập model có sẵn; gateway báo model là `deepseek-v4.1-flash` nhưng không có bảo đảm độc lập; lỗi gateway bằng 0 ở held-out. | 14 |
| 22 | Triển khai thật được chưa? | Chưa: chạy trên một máy phát triển và CI; chưa TLS và hosting thật, nhiều instance. | 14 |
| 23 | Khác gì đồ án tốt nghiệp? | Chuyên ngành: so sánh B0/B1/B2, catalog thật có RAG, agent tư vấn, giao diện, CI. Tốt nghiệp: bộ câu của người ngoài và người chấm, Advisor bằng model, held-out lặp, đo độ trễ gateway. | 15 |
| 24 | Có lỗi nào còn biết không? | Hết trần thì lượt cần model báo lỗi; sau câu so sánh, câu về size có thể kèm lại "So sánh nhanh"; văn bản lỗi từ Stripe còn tiếng Anh. | 13 |
| 25 | Có quan sát hệ thống không? Dùng Langfuse chưa? | Có, theo chuẩn OpenTelemetry sang Langfuse cục bộ, chỉ metadata đã làm sạch, không lưu nội dung, mặc định tắt. Đã chạy trên bản demo (04/11/2026): 6 lượt, 6 trace; lượt luật đọc trọn không có span model, lượt chính sách và câu tự do có đúng một. Chưa có chi phí bằng tiền, chưa nằm trong CI. | 14 |

### Nội dung của các slide đã bỏ khỏi deck, dùng khi bị hỏi
- **Phiên, bộ nhớ, vận hành:** quyền sở hữu phiên kiểm ở Medusa trước mọi lần gọi model; replay trả kết quả đã cam kết, không gọi lại; đặt trước lượt, không claim exactly-once; bộ nhớ có đồng ý; trace đã làm sạch ra Langfuse khi bật; sao lưu và khôi phục thử cục bộ.
- **Phần việc đồ án:** dịch vụ Python ~6,4 nghìn dòng; logic AI và đánh giá TypeScript ~5,7 nghìn; hội thoại và API ~2,2 nghìn; giao diện chat ~2,0 nghìn; catalog và RAG ~1,6 nghìn; agent tư vấn ~1,2 nghìn; test tích hợp ~7,4 nghìn. 726 test backend (63 suite), 657 test Python, 4 job CI. Số dòng chỉ cho thấy cỡ công việc. Một phần logic AI có hai bản (TypeScript là baseline và cho runner đánh giá, Python là runtime).
- **Định tuyến lai chi tiết:** bảng ở phần A3.
- **Bộ kịch bản và chỉ số:** 120 kịch bản, 10 family; đã đo task success, độ trễ, token, số lần gọi; chưa đo citation, grounding bằng người, chi phí tiền.
- **Phân tích lỗi:** truy vấn catalog trả rỗng, JSON bọc hàng rào markdown, `attributes` là chuỗi, không biểu diễn được hai sản phẩm (D1, D2 đã sửa và port sang Python **sau** held-out nên held-out đo bản trước), timeout 20 s (D3, lỗi chính của B1), lỗi riêng của B0 (D4, D5 chưa chẩn đoán đủ).

---

## F. Điều không được nói

| Đừng nói | Nói thế này |
|---|---|
| "B2 tốt nhất" | B2 cao nhất nhưng so với B0 khoảng tin cậy chứa 0 nên chưa kết luận. |
| "Hệ thống đạt 55/55" (một mình) | 55/55 lượt trên bộ câu do nhóm viết, một lần chạy, chấm ràng buộc cứng, 2 lần gọi model. |
| "Multi-agent kém hơn một agent" | Trong thiết lập này B1 không hơn B0, chủ yếu vì quá hạn 20 s; chưa tách khỏi độ trễ gateway. |
| Đặt số held-out cạnh số demo | Hai thiết lập khác nhau; không cộng gộp. |
| "Trợ lý luôn đúng" hoặc "chống được prompt injection" | Có kiểm chứng bằng mã; chưa có người chấm chất lượng; không claim miễn nhiễm. |
| "Đã tối ưu chi phí" | Đã đếm số lần gọi và token; chưa có chi phí bằng tiền. |
| "Tồn kho thật" | Tồn kho tổng hợp có nhãn. |
| "Dữ liệu dùng thương mại được" | Chỉ dùng cho nghiên cứu; giấy phép do người đăng tự khai. |
| "Em đã xác minh bằng người" | Audit người trên dev chỉ xác nhận bảng của judge, không mù, không độc lập. |

---

## G. Việc còn lại trước buổi bảo vệ

- [ ] Xác nhận **tên đề tài chính thức** (trường chốt) và sửa trên slide bìa nếu khác.
- [ ] Xác nhận **mẫu và rubric của trường**; nếu có, làm lại theo mẫu.
- [ ] Mở deck trên claude.ai, **xem từng slide một lần**: mình chưa xem được bản render thật.
- [ ] Kiểm lại số test (726 backend, 657 Python) nếu có commit mới: `git log` từ 26/10.
- [ ] Đồng bộ báo cáo với số 28/10 (55/55): `limitations.md` (mục "Dữ liệu và phạm vi", "Bản demo và lớp luật") còn viết 52 lượt/49/52; `design.md` 3.8 và cuối `requirements-matrix.md` còn nói chưa có lần chạy trọn bộ trên phiên bản cuối. Hội đồng đọc báo cáo sẽ thấy lệch.
- [ ] Tập nói đủ 15 slide có bấm giờ ít nhất **hai lần**; một lần có demo, một lần không.
- [ ] Tập demo với `CATALOG_NO_MODEL=1` một lần, rồi khởi động lại bình thường.
- [ ] Chuẩn bị video dự phòng ở cửa sổ riêng; thử phát có tiếng và không tiếng.
- [ ] Ngủ đủ; mang sạc và cáp chuyển.
