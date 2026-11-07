# Tài liệu nắm dự án để bảo vệ

Lập 03/11/2026 từ báo cáo trong `docs/report`, kịch bản demo, backlog, git log và các lần chạy thật; số liệu đối chiếu với [results](../report/results.md), [design](../report/design.md), [limitations](../report/limitations.md), [implementation](../report/implementation.md). Mỗi con số ghi nguồn mục trong báo cáo để tra lại. Đây là tài liệu để **hiểu và nhớ**, không phải slide; slide nằm ở artifact đã xuất bản, prompt làm slide ở [slide-prompt](slide-prompt.md).

---

## 0. Nếu chỉ nhớ một trang

**Một câu.** Đồ án xây một trợ lý mua sắm tiếng Việt chạy trên Medusa (cửa hàng mã nguồn mở), trong đó mô hình ngôn ngữ chỉ *đề xuất* còn Medusa *kiểm chứng* giá, tồn kho, trích dẫn; rồi đo xem nhiều agent có hơn một agent không.

**Ba kết quả.**
1. Held-out (60 kịch bản, một lần chạy mỗi cấu hình): một agent B0 37/60, multi-agent đầy đủ B1 19/60, bỏ Advisor B2 42/60. **B1 không hơn B0**; B1 thua chủ yếu vì quá hạn 20 giây.
2. Từ đó chọn B2 làm trợ lý chính, làm sâu agent tư vấn sản phẩm bằng **định tuyến lai**: luật trước, LLM khi cần.
3. Trên giao diện cửa hàng demo (240 sản phẩm), bộ câu của nhóm: 31/35 lượt, 37 lần gọi model, trung vị 6,6 s (25/10, trước lớp luật) rồi **55/55 lượt, 2 lần gọi model, trung vị 0,17 s** (28/10, phiên bản cuối).

**Ba điều phải tự nói trước khi bị hỏi.** (a) Held-out chỉ chạy một lần, khoảng tin cậy rộng. (b) Số 55/55 là bộ câu do nhóm viết, luật viết từ lỗi trên chính bộ câu đó, chấm ràng buộc cứng. (c) Bản demo khác cấu hình đã đo ở held-out, hai bộ số không cộng gộp.

---

## 1. Đề tài, phạm vi, ai làm gì

**Tên đề tài (theo định hướng 05/10/2026).** Tiếng Việt: *Xây dựng và đánh giá hệ thống trợ lý mua sắm đa tác tử dựa trên LLM, công cụ truy xuất sản phẩm và RAG trên nền tảng Medusa.* Tiếng Anh: *Design and Evaluation of a Tool-Grounded Multi-Agent Shopping Assistant on Medusa.* (Tên chính thức do trường chốt; slide đang ghi tạm "Trợ lý mua sắm đa agent trên Medusa".)

**Đây là đồ án chuyên ngành.** Mục tiêu: hệ thống chạy được, đo được, dễ trình bày, không phải sản phẩm thương mại. Phân bổ công sức đề xuất khoảng 65% hệ thống và tích hợp, 35% đánh giá và tài liệu (không phải thang điểm của trường).

**Của Medusa starter, không tính là đóng góp:** catalog, variant, giá theo region, tồn kho, giỏ hàng, thanh toán, xác thực khách, trang quản trị, storefront Next.js nền. Đồ án dùng chúng qua module service, `query.graph` và API công khai.

**Đóng góp của sinh viên** ([implementation](../report/implementation.md) 4.2):

| Khu vực | Nội dung | Quy mô |
|---|---|---|
| Dịch vụ AI Python (`apps/ai-service`) | đồ thị LangGraph, bốn agent, bộ soạn B2, grounding, handoff, truy xuất BM25/E5, cầu nối tới Medusa (lease, token, replay), bộ nhớ, quan sát, provider, gateway | ~6,4 nghìn dòng, test ~5,7 nghìn |
| Logic AI phía Medusa và đánh giá (TypeScript, `apps/backend/src/lib/ai`) | hợp đồng, ngữ nghĩa thương mại, adapter catalog/commerce/knowledge, validator, runner đánh giá, công cụ review/protocol | ~5,7 nghìn dòng, test ~4,9 nghìn |
| Hội thoại và API | module phiên/tin nhắn/sở thích, workflow phiên và lượt (đặt trước, replay, cam kết), route công khai và nội bộ, job dọn dẹp | ~2,2 nghìn dòng |
| Giao diện chat | tiếng Việt, thẻ sản phẩm có ảnh/size/thêm giỏ, nhãn "vì sao hợp", bảng so sánh, nút gợi ý hỏi tiếp, bảng "Hành trình xử lý", hỏi từ trang sản phẩm, trang chủ và đường mua hàng Việt hóa | ~2,0 nghìn dòng |
| Catalog thật và RAG | tải, lọc, dịch, nạp vào Medusa demo, chia đoạn, chỉ mục Qdrant có phiên bản, truy xuất lai, đặc tính sản phẩm, `RagCatalog` | ~1,6 nghìn dòng, test ~0,6 nghìn |
| Agent tư vấn sản phẩm của bản demo | `intent`, `followup`, `shopping_help`, `compare`, `fastpath`, phía Medusa `shown.ts`, `presentation.ts` | ~1,2 nghìn dòng Python, test ~0,8 nghìn |
| Tích hợp và đánh giá | suite tích hợp, bộ 120 kịch bản + 23 case memory, manifest, protocol | ~7,4 nghìn dòng test tích hợp |
| Vận hành | compose staging, quan sát, sao lưu/khôi phục, CI, Dockerfile | ~2,7 nghìn dòng |
| Tài liệu | thiết kế, runbook, evidence, báo cáo | 200+ file Markdown |

Lưu ý khi nói về quy mô: một phần logic AI tồn tại hai bản. Bản TypeScript là baseline ban đầu và phục vụ runner đánh giá; bản Python là runtime của đường production và của bản demo (quyết định 07/10/2026). Số dòng chỉ cho thấy cỡ công việc.

**Phân định đồ án chuyên ngành và đồ án tốt nghiệp** ([scope](../report/scope.md)). *Làm ở chuyên ngành:* so sánh B0/B1/B2 trên protocol đã freeze, catalog thật có RAG, agent tư vấn sản phẩm sâu, giao diện cửa hàng, CI, báo cáo trung thực. *Cố ý để cho tốt nghiệp:* bộ câu do người ngoài viết cùng người chấm chất lượng; Advisor bằng model; dữ liệu có giấy phép rõ, tồn kho thật, catalog lớn hơn và cân bằng nam/nữ; chạy lặp theo protocol (ít nhất 2 lần held-out) và đo riêng độ trễ gateway; rubric của trường; đồng bộ lớp luật sang runtime Node; hosting thật; nhiều model. Lý do giữ gọn: dễ bảo vệ, chi phí gọi LLM nhỏ, mọi kết quả kèm giới hạn.

---

## 2. Bài toán và ba câu hỏi nghiên cứu

**Bài toán.** Khách của cửa hàng trực tuyến diễn đạt nhu cầu bằng tiếng Việt, đổi điều kiện giữa các lượt ("còn màu xanh không?", "thế cho nữ thì sao?"), nhờ so sánh sản phẩm ("so sánh cái 1 và 2"), hỏi chính sách, gõ không dấu hoặc gõ sai. Trợ lý phải giữ đúng ngân sách, thuộc tính, số lượng, tiền tệ, kênh bán, chỉ dùng dữ liệu có nguồn (giá, tồn kho, chính sách), và nói thiếu khi thiếu dữ liệu.

| Câu hỏi | Trả lời hiện có |
|---|---|
| 1. Nhiều agent có cải thiện tỷ lệ hoàn thành so với **một** agent dùng cùng công cụ và dữ liệu (B1 so với B0)? | **Không** trong thiết lập này: 31,7% so với 61,7% đạt ràng buộc cứng. Phần lớn thất bại của B1 là timeout 20 s, nên chưa kết luận được về chất lượng thuần của kiến trúc. |
| 2. Truy xuất và kiểm chứng bằng công cụ/RAG giúp giảm phát biểu thiếu căn cứ đến đâu? | **Chưa trả lời được bằng số liệu**: held-out chỉ đo ràng buộc cứng, chưa có người chấm citation hay grounding. Chủ dự án đã xác nhận ghi thẳng điều này. |
| 3. Chất lượng đổi ra sao khi đánh đổi số lần gọi model, thời gian, chi phí; bỏ riêng Advisor (B2) đóng góp bao nhiêu? | **Một phần**: có số lần gọi model, token, độ trễ theo cấu hình (B2 cao nhất, 70,0%, độ trễ gần B0). Chưa có chi phí bằng tiền vì giá gateway chưa xác minh (backlog BL-09). |

Mục tiêu đề xuất (chủ dự án xác nhận ghi là "đề xuất, chưa đo"): 85% task success, 90% citation, p95 12 giây.

---

## 3. Kiến trúc

### 3.1 Bốn khối và ranh giới tin cậy ([design](../report/design.md) 3.1)

| Khối | Công nghệ | Trách nhiệm |
|---|---|---|
| Storefront | Next.js | Chat, thẻ sản phẩm, nguồn, lỗi, cài đặt sở thích. Chỉ gọi API server; khóa và capability ở phía server. |
| Medusa backend | TypeScript | **Authority**: xác thực khách và kênh bán, phiên hội thoại, quota, đặt trước lượt (reservation), cam kết kết quả, công cụ catalog/commerce đọc đúng region/channel. |
| Dịch vụ AI | Python (FastAPI, LangGraph) | Đồ thị agent, gọi model, kiểm chứng đầu ra. Chỉ nhận ngữ cảnh do Medusa cấp qua envelope có lease và token. |
| Model | LLM qua adapter | Chỉ nằm trong provider; không có quyền công cụ ngoài danh sách theo vai trò. |
| Lưu trữ | PostgreSQL, Qdrant tùy chọn | Phiên, tin nhắn, sở thích ở Medusa; chỉ mục ở Qdrant; checkpoint tùy chọn ở DB riêng. |

**Nguyên tắc: Medusa quyết định ai được làm gì, Python chỉ thực thi trong phạm vi được cấp.** Đầu vào từ người dùng, từ tool và từ model đều là dữ liệu không tin cậy. Khóa gateway chỉ nằm trong cấu hình backend (`apps/backend/.env.gateway`), không tới trình duyệt.

### 3.2 Một Coordinator và ba chuyên viên

Chỉ một điểm điều hướng: **Coordinator** chọn nhánh `clarify`, `product`, `policy`, `combined`. LangGraph là mã chạy đồ thị, không phải agent thứ hai; validator là mã, không phải vai trò thứ năm. **Không phải lượt nào cũng gọi đủ bốn vai trò.**

| Nhánh | Vai trò | Lần gọi model (B1) |
|---|---|---|
| clarify | Coordinator | 1 |
| product | Coordinator, Product, Advisor | 4 (Product dùng 2 vòng tool) |
| policy | Coordinator, Support | 3 |
| combined | cả bốn | 4 |

Trần mỗi lượt: **4 lần gọi model, 6 lần gọi tool, 20 giây**. Vai trò: Coordinator đọc câu hỏi và lập kế hoạch; Product tìm và tư vấn sản phẩm (`catalog_search`, `catalog_get`, `commerce_quote`); Support truy xuất chính sách và chọn claim có trích dẫn; Advisor chọn và diễn đạt, nhận gợi ý bộ nhớ.

### 3.3 Ba cấu hình thực nghiệm

| Cấu hình | Nội dung |
|---|---|
| B0 | Một agent dùng cùng công cụ và dữ liệu, không tách vai trò. |
| B1 | Coordinator + Product + Support + Advisor, đầy đủ. |
| B2 | B1 bỏ **lời gọi model** của Advisor; bộ soạn bằng mã (`no-advisor-composer-v1`) chọn theo thứ tự evidence và gắn nguồn chính sách ở mức `partial`. Ablation đúng **một** thành phần; validator giữ nguyên. |

Cả ba dùng chung model, công cụ, dữ liệu, truy xuất, trần ngân sách, validator; chỉ prompt và vai trò khác. Cấu hình là cài đặt triển khai do server đọc, không bao giờ chọn theo request. B2 đo đúng **một** quy tắc bỏ Advisor, không nói về mọi cách bỏ Advisor.

### 3.4 Kiểm chứng đầu ra (sáu lớp, bằng mã)

1. **Hợp đồng có phiên bản**: `commerce-semantics-v2` (giá theo số lượng, ngân sách `lt/lte`, phạm vi `unit/total`, tiền tệ, tồn kho `available/unavailable/unknown`); handoff có kiểu `ai-handoff-v1` chỉ qua cạnh hợp lệ.
2. **ID và giá do Medusa đọc lại**: ID sản phẩm phải nằm trong bằng chứng, giá phải khớp quote, kênh và tiền tệ đúng ngữ cảnh.
3. **Trích dẫn có nguồn**: phải khớp passage được cấp; không có nguồn thì nói chưa có thông tin.
4. **Một truy vấn mỗi lượt** (lease do Medusa cấp).
5. **Hỏi tiếp dựa trên dữ liệu đã ghi**: "cái thứ 2", "rẻ hơn" dùng danh sách sản phẩm Medusa đã lưu (`shown`), không tin model.
6. **Trần số lần gọi model** do sổ ledger giữ; hết trần thì lượt cần model báo lỗi (fail-closed).

### 3.5 Phiên, bộ nhớ, độ tin cậy, vận hành

- **Phiên phía server**: khách đã đăng nhập hoặc khách ẩn danh có capability; quyền sở hữu kiểm ở Medusa **trước** bất kỳ model call nào; replay trả kết quả đã cam kết, không gọi lại model.
- **Đặt trước lượt**: ngân sách và hạn chót bền vững ở Medusa, cam kết nguyên tử; **không** claim "exactly-once".
- **Bộ nhớ sở thích**: chỉ khách đăng nhập đã đồng ý, theo kênh bán, TTL 1 đến 30 ngày, xóa khi rút đồng ý; chỉ Advisor nhận gợi ý xếp hạng; mặc định tắt. Hệ thống chưa tự trích sở thích từ hội thoại; tác động lên xếp hạng chưa đo.
- **Quan sát**: trace đã làm sạch (không lưu nội dung) ra Langfuse loopback khi bật. **Vận hành**: container staging cục bộ (gateway TLS, Postgres, Redis, Qdrant), sao lưu/khôi phục/rollback đã thử cục bộ (sao lưu không mã hóa, không PITR), CI GitHub 4 job.
- **Mặc định an toàn**: bộ nhớ, checkpoint, export trace tắt; cấu hình lệch phiên bản giữa Medusa và Python thì dừng.

---

## 4. Thực nghiệm và kết quả held-out

### 4.1 Protocol `eval-protocol-v1` ([evaluation-protocol](../report/evaluation-protocol.md))

- **Dữ liệu**: 120 kịch bản tiếng Việt có nhãn: 60 dev (tinh chỉnh prompt, truy xuất, luật) và 60 held-out (chỉ đánh giá cuối). Mỗi bên 10 family, 6 kịch bản nhiều lượt; kịch bản nhiều lượt và biến thể gần trùng nằm cùng split. Protocol gắn với hai file case bằng sha256; đổi một case thì `ai:protocol check` đỏ.
- **Freeze 22/10/2026** (hash `e20c5dd8…ff7d11`, pricing khai báo không có). Sau freeze sửa nội dung làm hash lệch; runner từ chối chạy held-out khi chưa freeze; nếu phải sửa sau khi xem held-out thì run mới được version hóa, không ghi đè kết quả xấu.
- **Metric chính**: task success theo oracle (đúng mục tiêu và mọi điều kiện bắt buộc), tự động. Phụ: ràng buộc, grounding, citation, nhất quán nhiều lượt, độ trễ p50/p95, token, số lần gọi model/tool. Lỗi provider, timeout, output sai **nằm trong mẫu số**.
- **Thống kê**: đơn vị là kịch bản, **family là cụm**; tỷ lệ kèm khoảng **Wilson 95%**; so sánh cấu hình bằng **bootstrap ghép cặp theo family** (10 000 lần, seed `pl12-s2-bootstrap-v1`), báo hiệu số và khoảng, không báo p-value đơn lẻ.
- **Sai khác so với protocol**: protocol yêu cầu ≥ 2 lần chạy held-out mỗi cấu hình (≥ 360 scenario run); thực tế **một lần** vì giới hạn chi phí (chủ dự án chọn). Vì vậy chưa đo biến thiên giữa các lần.
- Hai nghiên cứu riêng trên dev: retrieval study (BM25 so với E5, không gọi LLM) và memory study (23 case, chưa model live).

### 4.2 Kết quả ([results](../report/results.md) 6.1 đến 6.5)

| Cấu hình | Đạt/60 | Tỷ lệ | Wilson 95% | Thất bại có lỗi | Thất bại không lỗi |
|---|---|---|---|---|---|
| B0 | 37 | 61,7% | 49,0 đến 72,9 | 15 | 8 |
| B1 | 19 | 31,7% | 21,3 đến 44,2 | 30 | 11 |
| B2 | 42 | 70,0% | 57,5 đến 80,1 | 2 | 16 |

| So sánh ghép cặp | Chênh lệch (điểm %) | Khoảng 95% | Đọc |
|---|---|---|---|
| B1 − B0 | −30,0 | [−56,7; −3,3] | B1 kém hơn |
| B2 − B1 | +38,3 | [+21,7; +53,3] | B2 hơn |
| B2 − B0 | +8,3 | [−15,0; +33,3] | khoảng chứa 0: chưa kết luận |

**"Đạt" nghĩa là thỏa mọi ràng buộc cứng của oracle, không chứng minh câu trả lời đúng hay hữu ích** (chưa có review chất lượng của người trên held-out).

| Cấu hình | Mã lỗi (lượt có lỗi) | p50 / p95 mỗi lượt | Lần gọi model | Token vào / ra |
|---|---|---|---|---|
| B0 | `invalid_output` 8, `invalid_input` 6, `budget_exceeded` 1 | 6,8 / 11,7 s | 180 | 970 795 / 32 982 |
| B1 | `timeout` 25, `invalid_response` 3, `truncated` 1, `invalid_output` 1 | 15,6 / 20,0 s | 217 | 587 070 / 27 996 |
| B2 | `timeout` 1, `invalid_response` 1 | 7,9 / 15,5 s | 193 | 847 915 / 41 252 |

- B1 thất bại chủ yếu do **timeout 20 s** (25 lượt, phần lớn ở Advisor, vì thêm một lần gọi với bằng chứng dài), không phải do nội dung sai. B1 có ít token vào hơn vì nhiều kịch bản dừng sớm, nên **không so chi phí trực tiếp**.
- Lỗi gateway (mạng, xác thực, upstream) bằng 0: các lỗi là của prompt, hợp đồng công cụ và hành vi model.
- **Diễn giải đúng**: không có bằng chứng multi-agent đầy đủ tốt hơn một agent trong thiết lập này; B2 cao nhất nhưng chưa tách biệt có ý nghĩa với B0. Giới hạn: fixture demo 24 sản phẩm, 10 family mỗi split, một nhà cung cấp, một model, một lần chạy, thời hạn 20 s cố định, oracle ràng buộc cứng, prompt và code đã chỉnh trên dev trước freeze (in-sample với dev, không với held-out).
- Pilot dev (3/5/5, 8/7/7, 9/9/10 trên 10 case) chỉ để định hướng sửa lỗi, **không phải kết quả**.

### 4.3 Phân tích lỗi sơ bộ ([error-analysis](../report/error-analysis.md))

Truy vấn catalog trả rỗng (model thêm khóa thuộc tính không có, dịch sang tiếng Anh, dùng nguyên tên sản phẩm làm term); không chép đúng tham số tool (đã sửa: server điền tham số tìm kiếm); JSON bọc hàng rào markdown (đã sửa); `attributes` là chuỗi thay vì mảng (D1, sửa ở `coordinator-v4`); không biểu diễn được hai sản phẩm trong một truy vấn (D2, sửa bằng `alternatives`); hết hạn 20 s (D3, lỗi chính của B1, chưa tách khỏi độ trễ gateway); lỗi riêng của B0 (sai citation, quote ở case so sánh: D4, D5, chưa chẩn đoán đủ); kết quả không ổn định giữa các lần (chưa đo). D1/D2 được sửa và port sang Python **sau** held-out nên held-out đo bản trước khi port.

---

## 5. Sau held-out: bản demo

### 5.1 Quyết định (26/10/2026)

Giữ kiến trúc multi-agent nhưng **làm sâu một agent: tư vấn sản phẩm**. B2 là trợ lý chính thức của bản demo; B0 và B1 giữ để so sánh; Advisor bằng model để cho đồ án tốt nghiệp. Nguyên tắc **"luật trước, LLM khi cần"** (cũng là yêu cầu gọi LLM vừa đủ; khớp lời khuyên của Anthropic trong *Building effective agents*: tìm giải pháp đơn giản nhất, chỉ tăng độ phức tạp khi cần).

### 5.2 Catalog thật và RAG ([design](../report/design.md) 3.7, [results](../report/results.md) 6.6)

- **Lịch sử catalog.** 23/10: 600 sản phẩm Amazon Fashion (Amazon Reviews 2023, nguồn không nêu giấy phép), 572 đã dịch. **24/10: đổi sang Fashion Product Images** (Kaggle, người đăng khai MIT, ảnh gốc Myntra, chưa xác minh quyền với chủ ảnh), thu về **240 sản phẩm quần áo người lớn có ảnh người mặc**, xếp 4 nhóm cửa hàng (Áo, Quần, Váy & đầm, Trang phục truyền thống) và 11 loại; tên dịch sang tiếng Việt do model, chưa người kiểm. Dữ liệu và ảnh **không đưa vào repo**.
- **Dữ liệu thật và tổng hợp.** Sản phẩm, ảnh, size là thật; **tồn kho là tổng hợp có nhãn**; giá quy từ INR sang USD theo tỷ giá cố định; chính sách là tài liệu demo. Tập con lệch nam/nữ ở một số loại hàng; nhãn dịp mặc mỏng.
- **Quy trình RAG.** Chia đoạn theo trường (tóm tắt; mô tả ~450 ký tự, tối đa 600; đặc điểm) có tiêu đề ngữ cảnh; embedding `multilingual-e5-small` chạy cục bộ; **chỉ mục Qdrant có phiên bản** (collection tên là hash của bộ chia đoạn, model và nội dung; kiểm số điểm rồi mới đổi alias); **truy xuất lai** vector + BM25 (bỏ dấu tiếng Việt) gộp bằng **RRF**; Medusa lọc lại chính xác (danh mục, size, ngân sách, kênh, region). **RAG chỉ đề xuất, Medusa quyết định.**
- **Độ bền với cách gõ**: câu không dấu giảm trọng số vector; sửa chính tả theo từ vựng catalog; mở rộng từ địa phương ("bóp", "nón kết", "quần bò").
- **Bộ lọc cứng theo ý định** (`vi-intent-v1`, hai bản TS và Python, chung bộ ca `vi-intent-parity-v1`): nam/nữ và loại hàng lọc ngay khi truy xuất vì model hay bỏ các từ này. **Đặc tính** (`vi-traits-v1`): họa tiết, tay áo, chất liệu, dịp mặc lấy từ dữ liệu nguồn.
- **Số đo tầng truy xuất** (không gọi LLM, một lần chạy, nhãn bằng từ khóa, **trên bản catalog 600 sản phẩm trước khi thu về 240**, 30 ý truy vấn): hit@5 / MRR@10 / nDCG@10 văn bản tiếng Anh gốc 0,53 / 0,45 / 0,29; văn bản đã dịch 1,00 / 0,95 / 0,72. Hai lần đo khác cả ngôn ngữ lẫn độ dài văn bản nên không tách riêng được tác động của dịch. Độ bền (hit@5): tiếng Việt chuẩn 1,00; không dấu 0,90 → 0,97; sai một chữ 0,97 → 0,97; diễn đạt khác/từ địa phương 0,77 → 0,90 (con số này **lạc quan**: từ điển và câu do cùng một người viết). Đặc tính (12 câu): thẻ hiển thị đúng đặc tính 0,433 → 0,633; top-10 0,247 → 0,306.

### 5.3 Định tuyến lai ([design](../report/design.md) 3.9)

Thứ tự xử lý một lượt ở bản demo:
1. **Ngoài phạm vi** (giày, túi, đồ trẻ em…): trả lời ngay phạm vi cửa hàng, 0 lần gọi model.
2. **Đường nhanh**: nếu luật nhận ra **mọi** từ trong câu thì lập kế hoạch bằng luật, 0 lần gọi.
3. Nếu không: **Coordinator LLM** (1 lần gọi).
4. **Lớp luật sau kế hoạch** (luôn chạy, mọi luật có phiên bản và test): giữ từ của khách, đổi loại hàng thì bỏ bộ lọc cũ, hỏi tiếp trên sản phẩm đã hiện, mẫu tương tự, phối đồ cơ bản, tư vấn size theo chiều cao/cân nặng, hỏi lại câu quá chung, họa tiết/tay áo/dịp mặc, quy đổi ngân sách bằng đồng, "rẻ nhất".
5. **Product** (server chọn công cụ): một `catalog_search` hoặc `catalog_get`, rồi `commerce_quote`.
6. **Soạn câu trả lời bằng mã** (B2), kèm "So sánh nhanh" hoặc dòng "Đang tìm…" khi rỗng.
7. **Support** khi có hỏi chính sách. 8. **Medusa kiểm chứng** (ID, giá, trích dẫn, lease) rồi lưu và ghi lại `shown`.

| Loại lượt | Lần gọi model |
|---|---|
| Câu đầu hoặc câu nối tiếp mà luật đọc trọn | 0 |
| Ngoài phạm vi, câu quá chung (hỏi lại), chỉ có số đo | 0 |
| Có từ luật chưa nhận ra, nhiều loại hàng, phủ định, số lượng | 1 (Coordinator) |
| Chỉ hỏi chính sách | 1 (Support) |
| Hỏi sản phẩm kèm chính sách | 1 (Coordinator; Support chỉ truy xuất) |

**Ba điểm giữ ranh giới.** (1) Medusa vẫn là authority: đường nhanh chỉ thay *đầu ra của Coordinator*; lease, giá, tồn kho, validator giữ nguyên. (2) Luật **bảo thủ có chủ đích**: một từ lạ, một con số không phải size/ngân sách/thứ tự, hai loại hàng, phủ định, từ không dấu hai nghĩa ("do" là đỏ hay đó, "nhung", "hay") thì nhường cho model; test đã bắt hai lỗi luật quá rộng khi viết. (3) **Bản demo khác cấu hình đã đo**: đường nhanh và công cụ chọn bởi server chỉ bật ở chế độ demo (`AI_PYTHON_TOOL_SELECTION=server`); held-out đo B0/B1/B2 có model lập kế hoạch và chọn công cụ, không có các luật này.

### 5.4 Đánh giá đầu-cuối bản demo ([results](../report/results.md) 6.7)

Bộ `catalog-ui-fpi-v1` do nhóm viết, gửi qua đúng API công khai mà giao diện dùng; mỗi sản phẩm trả về được đọc lại từ Medusa và so với kỳ vọng (loại hàng, nam/nữ, màu, size, ngân sách, đúng sản phẩm được nhắc tới…), chấm **ràng buộc cứng**, không chấm chất lượng tư vấn.

- **25/10, lần chạy trọn bộ đầu (35 lượt, 26 hội thoại)**: 31/35 (89%); độ chính xác điều kiện 1,00 (115 sản phẩm); 37 lần gọi model; trung vị 6,6 s, p95 18,5 s. Theo nhóm: tìm một lần 14/15, hỏi tiếp 13/13, chính sách 2/3, hỏi lại và tư vấn size 2/4. Bốn lượt trượt: "kurta nữ" (model ghi "nữ" vào trường danh mục), chính sách đổi trả quá hạn 20 s (gateway chậm), "tư vấn cho tôi đồ đẹp" (bộ chấm lúc đó chỉ nhận một câu hỏi lại), lượt "váy & đầm nữ" lỗi `invalid_output` một lần không tái hiện. Sau sửa, chạy lại riêng 4 lượt: 4/4 (**không phải** lần chạy trọn bộ thứ hai).
- **Các lần bổ sung (không tách riêng cần nhớ)**: 9/9 (size không mang sang loại khác, nhớ số đo, hỏi từ trang sản phẩm, mẫu tương tự, phối đồ), 3/3 (ngoài phạm vi, ngân sách bằng đồng, "rẻ nhất"); đường nhanh v1 15/15 với 0 lần gọi, trung vị 0,17 s; v2 23/23; v3 11/11; v4 (gõ không dấu, 45 lượt, model bị khóa) 45/45; số câu mở đầu không dấu không cần LLM tăng từ 25 lên 34 trên 37 (bản có dấu 36).
- **28/10, phiên bản cuối, model bật (kết quả dùng cho bản demo)**: bộ đã tăng lên **55 lượt**; **55/55 đạt, 2 lần gọi model** (hai lượt chính sách, 2,7 s và 2,0 s, có trích nguồn), 53 lượt không cần LLM; độ chính xác điều kiện 1,00 trên 207 sản phẩm; trung vị 0,17 s, p95 0,98 s. Bằng chứng: `ai-evals/runs/catalog-ui-fpi-v1-20261028-full/summary.json`.
- Câu tự do của kịch bản demo ("mình là nữ, cần một bộ đầm đi đám cưới bạn thân…") qua Coordinator LLM: 1 lần gọi, 3,4 s, ra 5 mẫu đầm nữ dưới 40 USD. Đây là một ví dụ, không phải đánh giá.
- **Giới hạn phải đi kèm mọi lần nêu 55/55**: một lần chạy; bộ câu do nhóm viết và luật viết từ lỗi trên chính các câu đó (nguy cơ khớp quá, 49/52 hay 53/55 chỉ nói về bộ câu này); chấm ràng buộc cứng; bộ câu tăng từ 35 lên 55 nên hai dòng không so trực tiếp tuyệt đối; không so được với held-out vì khác catalog, bộ câu, runtime.

### 5.5 Giao diện cửa hàng (đã có)

Trang chủ kiểu cửa hàng, thanh danh mục, nút "Hỏi trợ lý" nổi và trang chat; thẻ sản phẩm có ảnh, size còn hàng (size hết hàng bị khóa), nút thêm vào giỏ, nhãn "vì sao hợp", giá kèm "≈ … đ" theo tỷ giá demo cố định **25.000 đ/USD** (thanh toán và kiểm chứng giá vẫn bằng USD); bảng so sánh và đoạn "So sánh nhanh" dựng từ dữ liệu; nút gợi ý hỏi tiếp; bảng **"Hành trình xử lý"** (bước tím là LLM, còn lại là luật, công cụ và kiểm chứng của Medusa); nút "Hỏi trợ lý về sản phẩm này" trên trang sản phẩm (Medusa kiểm ID); giỏ hàng, thanh toán thử (giao hàng tiêu chuẩn, thanh toán thủ công, ra đơn thử, không thu tiền); trang tài khoản và đơn hàng tiếng Việt. Văn bản lỗi backend/Stripe trả nguyên văn vẫn tiếng Anh.

---

## 6. Demo: chạy thế nào

**Chuẩn bị.** Catalog dựng một lần bằng `scripts/catalog/setup.sh`. Trước buổi: `scripts/catalog/demo-ui.sh up`, rồi `scripts/catalog/demo-ui.sh status` (ba dòng 200: Python `:9100/readyz`, Medusa `:9000/health`, storefront `:8000/us/assistant`), mở `http://localhost:8000/us/assistant`. Muốn tập chắc chắn không tốn lần gọi: `CATALOG_NO_MODEL=1 scripts/catalog/demo-ui.sh up` (câu 4 và 7 sẽ báo lỗi; nhớ khởi động lại không có biến này trước buổi thật). Video dự phòng: `node scripts/catalog/demo-video.mjs --with-model` (đã có bản 28/10 trong `data/catalog/demo-video/`).

**Sổ gọi model.** Trần 1470, đã dùng **1460**, còn **10** lần (đọc bằng `wc -l ai-evals/budget/gateway-ledger.jsonl`). Cả buổi demo chỉ tốn khoảng 2 đến 3 lần (câu 4, câu 7, một lần dự phòng). **Không nâng trần và không đổi model khi chưa có quyết định của chủ dự án** (model đang dùng `alitp-intl/deepseek-v4.1-flash` qua gateway bên thứ ba).

| # | Gõ vào chat | Cần chỉ ra | Lần gọi |
|---|---|---|---|
| 1 | `áo sơ mi nam size M dưới 30 đô` | thẻ có ảnh, giá ≈ VND, size còn hàng, nhãn "vì sao hợp"; hành trình "luật đọc trọn câu hỏi: không cần gọi LLM" (0,2 s) | 0 |
| 2 | `con mau xanh khong`, rồi `thế còn cho nữ thì sao` | giữ điều kiện cũ, chỉ sửa phần khách đổi; câu không dấu đọc như câu có dấu | 0 |
| 3 | `so sánh cái 1 và 2` | đoạn "So sánh nhanh" và bảng dựng từ dữ liệu | 0 |
| 4 | `mình là nữ, cần một bộ đầm đi đám cưới bạn thân, kín đáo một chút, dưới 40 đô` | đường nhanh nhường cho Coordinator (bước tím), luật phía sau vẫn chạy; kết quả có thể khác giữa các lần, đừng hứa trước | 1 |
| 5 | `tôi cao 1m6 nặng 50kg mặc size gì`, rồi bấm nút `Quần nam …` | tư vấn size theo bảng size, số đo được nhớ | 0 |
| 6 | `giày thể thao nam` | nói rõ cửa hàng không bán và phạm vi đang có | 0 |
| 7 | `chính sách đổi trả thế nào` | Support trả lời có trích nguồn demo; hỏi điều tài liệu không có để thấy "chưa có thông tin" | 1 |
| 8 | trang sản phẩm, nút "Hỏi trợ lý về sản phẩm này" | trả lời đúng sản phẩm đang xem | 0 |
| 9 | thêm vào giỏ từ thẻ, thanh toán thử | size hết hàng bị khóa; ra đơn thử | 0 |

Quan sát khi chụp ảnh 02/11 (chưa ghi vào backlog): nếu hỏi câu 5 **ngay sau câu 3**, câu trả lời về size vẫn kèm lại đoạn "So sánh nhanh" của lượt trước. Theo thứ tự demo chính thức (câu 4 nằm giữa) không gặp; nếu bị hỏi, nói đó là hành vi còn lại của lớp soạn câu khi lượt không có sản phẩm mới.

**Dòng thời gian 12 phút** ([script](script.md)): 0:00 bài toán, 1:00 kiến trúc, 2:30 held-out và quyết định, 3:30 demo, 7:30 tin cậy và an toàn, 8:30 đánh giá bản demo, 10:00 giới hạn, 11:00 kết luận.

---

## 7. Kỹ thuật và vận hành

- **Repo**: Turborepo (Node 20+, PostgreSQL 15+), gốc là Medusa DTC starter; `apps/backend`, `apps/storefront`, `apps/ai-service`, `ai-evals`, `infra`, `scripts`, `docs`. Remote: đẩy lên `mine` (khnng-el), `origin` là starter Medusa. Đã có 49 PR; mỗi PR chỉ merge khi CI đạt.
- **Kiểm thử** (số lấy từ [implementation](../report/implementation.md) 4.3, cập nhật 26/10; kiểm lại trước buổi nếu có commit mới): unit backend **726 test, 63 suite**; unit Python **657 test** kèm ruff và mypy; unit storefront 14; suite DB (Medusa + PostgreSQL riêng) 5 mode, 87 test; suite khởi động service Python thật 11 mode, 154 test. **CI GitHub 4 job** (node, python, db, db-python) chạy trên mọi PR. **Chưa nằm trong CI**: Playwright E2E trình duyệt, Langfuse/Docker, Qdrant/E5 thật (chạy cục bộ). Lint storefront đầy đủ đỏ do code upstream.
- **Nguyên tắc triển khai đáng nêu**: tách engineering và live acceptance (test không thay thế kết quả model thật); không ghi đè bằng chứng thô (run, manifest, ledger giữ nguyên, thay đổi hành vi có phiên bản mới); mặc định an toàn; fail-closed; trung thực về giới hạn (mỗi evidence có mục giới hạn); gọi LLM vừa đủ; mỗi luật có test cho cả ca nên đọc và ca phải nhường cho model; sửa theo lỗi quan sát thật (đọc lượt từ bảng `ai_message` của DB demo).
- **Bài học đã ghi**: đừng `git add -A` sau khi chạy script CI tại máy (đã từng đưa 54 file log vào repo, đã gỡ và thêm `.gitignore`); chạy pytest sau khi sửa file case của `ai-evals` (có test đọc chúng).

---

## 8. Điều chưa chứng minh (nói thẳng, kèm lý do)

| Chưa có | Vì sao | Nằm ở |
|---|---|---|
| Chất lượng tư vấn do người chấm | chưa có người chấm trên held-out; audit người trên dev chỉ xác nhận bảng của judge (9/33 lượt, **không mù, không độc lập**; 0 bất đồng chỉ cho thấy chủ dự án đồng ý, không chứng minh judge đáng tin) | BL-07, limitations |
| Mức giảm phát biểu thiếu căn cứ (RQ2) | held-out chỉ đo ràng buộc cứng | results 6.5 |
| Chi phí bằng tiền | giá gateway chưa xác minh; protocol cấm tự đặt số | BL-09 |
| B2 hơn B0 có ý nghĩa | khoảng tin cậy chứa 0, một lần chạy | results 6.2 |
| Biến thiên giữa các lần chạy | held-out chỉ một lần mỗi cấu hình | limitations |
| Tách kiến trúc khỏi độ trễ gateway (B1) | chưa đo riêng độ trễ gateway; trần 20 s là ràng buộc runtime | BL-03 |
| Kết quả với người dùng ngoài nhóm | bộ câu do nhóm viết; luật viết từ lỗi trên bộ câu | limitations |
| Nhiều model, nhiều nhà cung cấp | một model qua một gateway bên thứ ba, không có bảo đảm độc lập về model được phục vụ | limitations |
| Triển khai thật | chạy trên một máy dev và CI; chưa TLS/hosting thật, nhiều instance, tự khởi động lại sau crash | BL-18 |
| Tác động bộ nhớ lên xếp hạng | từ vựng sở thích chưa ánh xạ sang catalog | BL-11 |
| Đáp ứng rubric/mẫu của trường | chưa có rubric; chưa tuyên bố đáp ứng quy định hình thức | BL-13, BL-16 |

Dữ liệu demo: sản phẩm, ảnh, size thật; tồn kho tổng hợp có nhãn; chính sách là tài liệu demo; giá quy từ INR theo tỷ giá cố định; tên tiếng Việt do model dịch; tập con lệch nam/nữ (ví dụ áo thun 24 nam/1 nữ) và nhãn dịp mặc mỏng. Ghi giấy phép: ảnh và dữ liệu chỉ dùng cho nghiên cứu, không đưa vào repo; slide chỉ dùng ảnh để minh họa và ghi nguồn bộ dữ liệu.

---

## 9. Bảng số liệu cần thuộc

| Chủ đề | Số | Điều kiện đi kèm |
|---|---|---|
| Held-out B0 / B1 / B2 | 37/60 · 19/60 · 42/60 | 60 kịch bản, một lần chạy, ràng buộc cứng |
| Tỷ lệ | 61,7% · 31,7% · 70,0% | Wilson 95%: 49,0–72,9 · 21,3–44,2 · 57,5–80,1 |
| B1−B0 / B2−B1 / B2−B0 | −30,0 · +38,3 · +8,3 | bootstrap theo family; khoảng [−56,7; −3,3] · [+21,7; +53,3] · [−15,0; +33,3] |
| Timeout B1 | 25 lượt | trần 20 s |
| p50/p95 held-out | B0 6,8/11,7 · B1 15,6/20,0 · B2 7,9/15,5 s | một lần chạy |
| Lần gọi model held-out | 180 · 217 · 193 | cho 60 kịch bản |
| Trần mỗi lượt | 4 model · 6 tool · 20 s | |
| Catalog demo | 240 sản phẩm, 4 nhóm, 11 loại | FPI, ảnh người mặc |
| hit@5 tiếng Anh → tiếng Việt | 0,53 → 1,00 | 30 ý truy vấn, bản 600 sản phẩm, không LLM |
| Thẻ đúng đặc tính | 0,43 → 0,63 | 12 câu |
| Demo 25/10 → 28/10 | 31/35 → 55/55 lượt | 37 → 2 lần gọi model; trung vị 6,6 s → 0,17 s; p95 18,5 s → 0,98 s |
| Độ chính xác điều kiện | 1,00 | 115 sản phẩm (25/10), 207 sản phẩm (28/10) |
| Tỷ giá demo | 25.000 đ/USD | cố định, không phải tỷ giá thị trường |
| Sổ gọi model | 1460/1470 | còn 10 |
| Test | 726 backend (63 suite) · 657 Python · 4 job CI | số 26/10 |
| Mục tiêu đề xuất | 85% task success · 90% citation · p95 12 s | chưa đo |

---

## 10. Câu hỏi dự kiến và câu trả lời trung thực

| Câu hỏi | Trả lời dựa trên bằng chứng |
|---|---|
| AI nằm ở đâu nếu phần lớn lượt không gọi LLM? | LLM nhận phần ngôn ngữ mơ hồ (câu tự do, nhiều điều kiện lẫn nhau, chính sách có trích nguồn); luật làm phần xác định được và kiểm được; Medusa quyết định dữ kiện. Là lựa chọn thiết kế có đo: held-out cho thấy thêm lần gọi model (B1) làm chậm đến quá hạn mà không tăng độ đúng. |
| Đường nhanh có làm đẹp số liệu không? | Không ảnh hưởng held-out: 6.1 đến 6.5 đo các cấu hình gọi model đầy đủ không có lớp luật. Số ở 6.7 chỉ nói về bộ câu của nhóm, luật được viết từ lỗi trên chính bộ câu nên có nguy cơ khớp quá; đã ghi ở limitations. |
| Luật đọc sai thì sao? | Luật bảo thủ: từ lạ, số lượng, hai loại hàng, phủ định thì chuyển cho model; mỗi luật có test cả ca đọc và ca nhường; dữ kiện vẫn qua Medusa và validator. |
| Vì sao cần nhiều agent? | Đó chính là câu hỏi nghiên cứu. Một lần chạy: B1 không hơn B0; B2 hơn B1 rõ, chưa tách được với B0. Kết luận trung thực: chưa có bằng chứng multi-agent đầy đủ tốt hơn trong thiết lập này. |
| So sánh có công bằng không? | Cùng model, công cụ, dữ liệu, truy xuất, trần ngân sách, validator; chỉ prompt và vai trò khác; kiểm bằng cấu trúc manifest (không có chỗ đặt giá trị riêng theo cấu hình). |
| Có rò rỉ held-out không? | Held-out chỉ chạy sau freeze, runner từ chối nếu protocol chưa freeze, hash khớp; tinh chỉnh chỉ trên dev. Lớp luật của bản demo viết sau held-out và không được đo trên held-out. |
| Vì sao held-out chỉ một lần? | Giới hạn chi phí gọi model do chủ dự án chọn; protocol yêu cầu hai; đã ghi là sai khác và khoảng tin cậy vì thế rộng. |
| Độ trễ và chi phí? | Held-out: p50/p95 theo bảng ở mục 9. Demo: trung vị 0,17 s, p95 0,98 s trên 55 lượt; lượt cần LLM khoảng 2 đến 3,5 s. Chi phí tiền chưa có vì giá gateway chưa xác minh. |
| Dữ liệu có thật không? | Sản phẩm, ảnh, size thật (FPI, dùng cho nghiên cứu, giấy phép do người đăng tự khai); tồn kho tổng hợp có nhãn; giá quy từ INR theo tỷ giá cố định; chính sách là tài liệu demo. |
| Sao giá lại bằng USD? | Giá nguồn là INR, cửa hàng quy về USD theo tỷ giá cố định; giao diện hiện thêm "≈ … đ" theo 25.000 đ/USD, đúng tỷ giá trợ lý dùng khi khách nói ngân sách bằng đồng; thanh toán và kiểm chứng vẫn USD; đổi hẳn sang VND cần nạp lại catalog và chỉ mục. |
| RAG làm gì? | Chỉ đề xuất ứng viên theo ngữ nghĩa; Medusa lọc lại và quyết định giá, tồn kho. |
| Phần nào là của sinh viên? | [implementation](../report/implementation.md) 4.2; catalog, giá, tồn kho, giỏ hàng, thanh toán, xác thực là Medusa. |
| Vì sao không tinh chỉnh model? | Đề tài là AI ứng dụng có thực nghiệm: dùng LLM có sẵn, tự xây điều phối, hợp đồng tool, kiểm chứng đầu ra và bộ đánh giá; không huấn luyện model nền. |
| Có chống được prompt injection không? | Không claim miễn nhiễm. Có các lớp: đầu vào từ người dùng, tool, model đều không tin cậy; model không có quyền công cụ ngoài danh sách; validator và Medusa kiểm chứng. Nguyên văn nguồn độc hại vẫn có thể hiển thị. |
| Vì sao dùng gateway bên thứ ba? | Đó là đường truy cập model có sẵn; gateway báo model là `deepseek-v4.1-flash` nhưng không có bảo đảm độc lập; ghi ở limitations; lỗi gateway bằng 0 ở held-out. |
| Làm gì để bộ nhớ không rò chéo người dùng? | Quyền sở hữu kiểm ở Medusa trước mọi model call; bộ nhớ chỉ cho khách đăng nhập đã đồng ý, có TTL, xóa khi rút đồng ý; mặc định tắt; rò chéo giữa owner = 0 là blocker trong memory study. |

---

## 11. Thuật ngữ

- **Authority**: bên có quyền quyết định (Medusa). **Lease**: giấy phép một truy vấn mỗi lượt do Medusa cấp. **Reservation**: đặt trước ngân sách và hạn chót của lượt, cam kết nguyên tử.
- **B0/B1/B2**: ba cấu hình so sánh. **Ablation**: bỏ đúng một thành phần để xem tác động. **Oracle**: bộ chấm tự động theo ràng buộc cứng.
- **Dev / held-out / freeze**: tập tinh chỉnh / tập đánh giá cuối / chốt protocol (hash) trước khi chạy held-out. **Family**: nhóm kịch bản tương quan, dùng làm cụm khi tính thống kê.
- **Wilson 95%**: khoảng tin cậy cho tỷ lệ. **Bootstrap ghép cặp theo family**: lấy mẫu lại theo cụm để so hai cấu hình.
- **RAG**: truy xuất rồi mới sinh. **BM25**: xếp hạng theo từ khóa. **Vector / E5**: tìm theo ngữ nghĩa bằng embedding `multilingual-e5-small`. **RRF**: gộp hai bảng xếp hạng bằng tổng 1/(k+hạng). **hit@5, MRR@10, nDCG@10**: các độ đo truy xuất. **Qdrant**: cơ sở dữ liệu vector.
- **Đường nhanh (fast path)**: kế hoạch bằng luật, không gọi Coordinator. **Ledger**: sổ đếm mỗi lần gọi model, giữ trần. **`shown`**: danh sách sản phẩm vừa hiện do Medusa ghi. **Hành trình xử lý**: bảng từng bước của một lượt trên giao diện.

---

## 12. Điều không được nói, và cách nói an toàn

| Đừng nói | Nói thế này |
|---|---|
| "B2 tốt nhất" | B2 cao nhất nhưng so với B0 khoảng tin cậy chứa 0 nên chưa kết luận. |
| "Hệ thống đạt 55/55" (một mình) | 55/55 lượt trên bộ câu do nhóm viết, một lần chạy, chấm ràng buộc cứng, 2 lần gọi model. |
| "Multi-agent kém hơn một agent" | Trong thiết lập này B1 không hơn B0, chủ yếu vì quá hạn 20 s; chưa tách khỏi độ trễ gateway. |
| Đặt số held-out cạnh số demo | Hai thiết lập khác nhau (dữ liệu, cấu hình, bộ câu); không cộng gộp. |
| "Trợ lý luôn đúng / chống prompt injection" | Có kiểm chứng bằng mã; chưa có người chấm chất lượng; không claim miễn nhiễm. |
| "Đã tối ưu chi phí" | Đã đếm số lần gọi và token; chưa có chi phí bằng tiền. |
| "Tồn kho thật" | Tồn kho tổng hợp có nhãn. |
| "Dữ liệu hợp pháp để dùng thương mại" | Chỉ dùng cho nghiên cứu; giấy phép do người đăng tự khai, chưa xác minh quyền với chủ ảnh. |

---

## 13. Dòng thời gian dự án

05/10 định hướng đề tài; 06/10 mở rộng scope (LangGraph Python, Qdrant, bộ nhớ, quan sát, Docker, CI); 07/10 chọn runtime Python; 11–20/10 độ tin cậy, bảo mật, giao diện, quan sát, container, CI, pilot dev; 22/10 freeze protocol và held-out vòng 1; 23/10 catalog 600 + RAG + gateway Python; 24/10 đổi sang FPI 240 sản phẩm, giao diện chat; 24–26/10 làm sâu agent tư vấn (PR #22–48: hỏi tiếp, so sánh, tương tự, phối đồ, size, đặc tính, đường nhanh, không dấu, VND, thanh toán, Việt hóa, video dự phòng); 25/10 chạy trọn bộ đầu 31/35; 28/10 nâng trần lên 1470, chạy trọn bộ trên phiên bản cuối 55/55 (PR #49); 02–03/11 làm slide và tài liệu này.

---

## 14. Việc còn lại, và chỗ tài liệu đang lệch nhau

**Còn lại trước buổi bảo vệ**
- Điền họ tên sinh viên, giảng viên và tên đề tài chính thức trên slide; có mẫu và rubric của trường thì làm lại theo mẫu (BL-13, BL-16).
- Bộ câu hỏi do người ngoài viết (cần người thật) và tập dượt demo (còn 10 lần gọi model).
- Kiểm lại số test (726/657) nếu có commit mới.

**Tài liệu báo cáo còn nói điều đã cũ sau lần chạy 28/10** (phát hiện khi tổng hợp, chưa sửa): [limitations](../report/limitations.md) (mục "Dữ liệu và phạm vi" và "Bản demo và lớp luật") vẫn viết bộ 52 lượt, "49/52" và "chưa có một lần chạy trọn bộ trên phiên bản cuối"; [design](../report/design.md) 3.8 và cuối [requirements-matrix](../report/requirements-matrix.md) cũng nói chưa có lần chạy trọn bộ trên phiên bản cuối. Số mới là 55 lượt, 55/55 (28/10, results 6.7). Nếu hội đồng đọc báo cáo, nên đồng bộ trước.

**Backlog còn mở đáng nhớ**: BL-03 (độ trễ gateway), BL-06 (đo dao động, cần nâng trần ~600), BL-07 (review người), BL-09 (giá gateway), BL-11 (bộ nhớ), BL-15 (chương kết quả và phân tích lỗi theo held-out), BL-18 (hosting), BL-19 (Playwright/Docker trong CI).

---

## 15. Tra cứu nhanh

| Cần gì | Mở đâu |
|---|---|
| Số liệu và bảng đầy đủ | [results](../report/results.md) |
| Kiến trúc, định tuyến lai | [design](../report/design.md) 3.1–3.9 |
| Protocol, freeze, thống kê | [evaluation-protocol](../report/evaluation-protocol.md) |
| Ai làm gì, kiểm thử | [implementation](../report/implementation.md) |
| Giới hạn, kết luận, phạm vi | [limitations](../report/limitations.md), [conclusion](../report/conclusion.md), [scope](../report/scope.md) |
| Nghiên cứu liên quan (18 nguồn) | [related-work](../report/related-work.md) |
| Kịch bản demo, câu hỏi dự kiến | [script](script.md) |
| Backlog | [backlog](../implementation/backlog.md) |
| Slide | artifact đã xuất bản; prompt ở [slide-prompt](slide-prompt.md) |
