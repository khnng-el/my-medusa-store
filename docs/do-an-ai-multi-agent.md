# Định hướng đồ án: AI ứng dụng có thực nghiệm trên Medusa

Ngày lập: 05/10/2026. Trạng thái: scope mở rộng được chấp thuận 06/10/2026; core P00–P03 đã có evidence offline/DB/HTTP, provider-live vẫn chờ key. Chưa chạy thực nghiệm provider/held-out. Điểm bắt đầu triển khai: [docs/README.md](README.md); lịch thực hiện: [ROADMAP.md](../ROADMAP.md).

## Cập nhật hướng tới đồ án tốt nghiệp — 06/10/2026

Giữ đề tài AI ứng dụng có thực nghiệm và bốn vai trò; hoàn thiện từng agent Product → Support → Advisor → Coordinator trước full pipeline. Bổ sung LangGraph Python, Qdrant + embedding/ingestion/version/delete, memory ngắn/dài/chung có scope, reliability/trust, Langfuse, Docker Compose/readiness/backup/restore và CI/QA. Không thêm agent chỉ để tăng số lượng.

Thiết kế và giới hạn: [complete-pipeline](implementation/complete-pipeline.md). Task/prompt: [master plan](superpowers/plans/2026-10-06-complete-pipeline.md). QA: [testing-strategy](implementation/testing-strategy.md). Lịch/giờ mới: [ROADMAP](../ROADMAP.md), tổng scope khoảng 324 giờ danh nghĩa; giờ còn lại phải đo lại. Các bảng lịch ban đầu dưới đây được giữ làm provenance, không còn là cam kết cho scope mở rộng. Trạng thái implementation chỉ ở progress/evidence; không coi các công nghệ planned là đã dùng.

Tách engineering và live acceptance từng agent. Data thật/key đến sau; không seed catalog DB dev, fixture integration chỉ DB test/demo riêng. Không tự mở rộng sang tạo đơn, marketing, fraud hoặc autonomous transactions. Khi có rubric tốt nghiệp của trường, mapping requirements/report theo rubric; chưa tự khẳng định đã đáp ứng mọi yêu cầu học thuật.

## 1. Đề tài khuyến nghị

**Xây dựng và đánh giá hệ thống trợ lý mua sắm đa tác tử dựa trên LLM, công cụ truy xuất sản phẩm và RAG trên nền tảng Medusa.**

Tên tiếng Anh: **Design and Evaluation of a Tool-Grounded Multi-Agent Shopping Assistant on Medusa.**

Hướng chính là AI ứng dụng có thực nghiệm: khoảng 65% công sức cho hệ thống và tích hợp, 35% cho đánh giá, phân tích và tài liệu. Đây là tỷ lệ phân bổ công việc đề xuất, không phải thang điểm của trường. Chưa có rubric của giảng viên nên các yêu cầu hình thức cần đối chiếu trước khi chốt đề cương nộp.

Medusa cung cấp catalog, variant, giá và tồn kho. Phần đóng góp của sinh viên là kiến trúc AI, điều phối, công cụ có kiểm soát, hội thoại nhiều lượt, truy xuất có nguồn và đánh giá thực nghiệm. Không tính chức năng commerce có sẵn của Medusa là chức năng tự phát triển.

Đề tài vừa có hệ thống chạy để demo, vừa có câu hỏi nghiên cứu để bảo vệ. Không cần huấn luyện mô hình nền từ đầu. Dùng LLM có sẵn nhưng phải tự xây phương pháp điều phối, hợp đồng tool, kiểm chứng đầu ra và bộ đánh giá.

## 2. Bài toán và đóng góp

Khách hàng diễn đạt nhu cầu bằng tiếng Việt, thay đổi điều kiện trong hội thoại, yêu cầu so sánh sản phẩm hoặc hỏi chính sách. Hệ thống cần giữ đúng điều kiện, sử dụng dữ liệu hiện có và hỏi lại khi thiếu thông tin.

Ví dụ demo: tìm sản phẩm dưới một ngân sách; thêm điều kiện màu/size ở lượt sau; so sánh hai lựa chọn; hỏi điều kiện đổi trả và xem nguồn chính sách. Mỗi thuộc tính được dùng phải có nguồn. Không coi size, màu, chất liệu hoặc giới tính là trường bắt buộc cho mọi ngành hàng.

Ba câu hỏi thực nghiệm:

1. Multi-agent có cải thiện tỷ lệ hoàn thành tác vụ so với một agent dùng cùng công cụ và dữ liệu không?
2. Truy xuất và kiểm chứng bằng tool/RAG giúp giảm các phát biểu thiếu căn cứ như thế nào?
3. Chất lượng thay đổi ra sao khi đánh đổi số lượt LLM, thời gian đáp ứng và chi phí?

Các đóng góp cần thể hiện trong báo cáo:

- Kiến trúc điều phối có giới hạn, trạng thái hội thoại rõ và quyền tool theo vai trò.
- Hợp đồng dữ liệu độc lập dataset, kết nối commerce theo region/sales channel.
- Bộ tình huống tiếng Việt có nhãn, runner tái lập và báo cáo so sánh baseline/ablation.
- Phân tích lỗi, giới hạn và bằng chứng demo E2E trên Medusa.

## 3. Phạm vi đầy đủ phải hoàn thành

Phạm vi này giữ nguyên ở cả lịch 10 tuần và lịch 30 ngày. Thời gian ngắn được xử lý bằng tăng số giờ và thực hiện song song các việc ít phụ thuộc; không bỏ đánh giá, kiểm thử hoặc tài liệu.

| Hạng mục | Nội dung bắt buộc | Bằng chứng hoàn tất |
|---|---|---|
| Nền tảng | Starter Medusa chạy với DB phát triển mới và cấu hình mẫu | Smoke backend/admin/storefront; không dùng lại DB cũ mặc định |
| Provider | Adapter LLM, structured output, usage, timeout và lỗi | Một lượt provider thật thành công; lỗi cấu hình không làm lộ secret |
| Điều phối | Chọn nhánh, handoff, giới hạn lượt gọi và xử lý thiếu thông tin | Trace cho các luồng tìm kiếm, so sánh, hỗ trợ và hỏi lại |
| Tìm/so sánh | Tìm candidate, đọc thuộc tính, đối chiếu điều kiện và giá/khả dụng | Product ID và số liệu đều truy vết được tới tool |
| Tư vấn | Chọn và giải thích lựa chọn theo nhu cầu | Không tự tạo thuộc tính; lý do gắn với dữ liệu có nguồn |
| Chính sách/RAG | Truy xuất tài liệu chính sách, trả lời kèm nguồn | Source ID/phiên bản; không có nguồn thì nói chưa có thông tin |
| Hội thoại | Phiên lưu phía server và cập nhật điều kiện nhiều lượt | Hỏi tiếp đúng context, kiểm tra ownership của phiên |
| UI demo | Chat trên storefront, cards, nguồn, trạng thái lỗi | Demo E2E; không cần redesign toàn bộ cửa hàng |
| Vận hành | Rate limit, quota, logs đã làm sạch, trace và ngân sách gọi | Failure tests và số đo latency/token/cost |
| Thực nghiệm | Baseline, multi-agent, ablation, bộ kiểm tra giữ riêng | Báo cáo có dữ liệu gốc, script và cách chạy lại |
| Bảo vệ | Báo cáo, sơ đồ, hướng dẫn chạy, slide outline và demo script | Tài liệu nhất quán với code và số liệu thực tế |

Trước mắt chưa chọn nguồn data, chưa tải hoặc import dataset. Fixture và tài liệu chính sách giả lập phục vụ kiểm thử phải có nhãn rõ. Các chính sách này không được trình bày như cam kết thương mại thật.

Các miền marketing automation, dự báo kho, fraud detection và tự động hoàn tiền không thuộc bài toán đã chọn. Mỗi miền cần dữ liệu, tiêu chí và quyền thực thi riêng; không đưa chúng vào để tăng số lượng agent.

## 4. Kiến trúc đề xuất

B1 gồm **1 Coordinator điều hướng chính +3 chuyên viên Product/Support/Advisor**. Coordinator core giữ hoạt động từ đầu, PL-01-S3 recheck trước Product và AG-04 final acceptance. LangGraph thực thi plan bằng code; không là agent điều hướng thứ hai. Runtime đi từ auth/context qua Coordinator đến đúng nhánh, validator và commit; phát triển từng role không đổi thứ tự runtime.


Quyết định07/10 theo user: chuyển riêng AI sangPython/FastAPI/LangGraph Python, giữ MedusaTypeScript cho commerce/owner/session/workflows vàNext.jsUI. Medusa xác thực context, gọi internal AI service vàcommit session; Python chứa4agents/validation/retrieval, không rawcommerceSQL hoặc service cho từngagent. [Python runbook](implementation/python-ai-runbook.md), [PY01 evidence](evidence/2026-10-07-PY-01.md); bridge/provider/live/checkpoint còn gates riêng.

| Vai trò | Quyết định riêng | Công cụ được dùng |
|---|---|---|
| Coordinator | Hiểu ý định, giữ điều kiện, chọn chuyên viên hoặc hỏi lại | Đọc trạng thái hội thoại; dispatch vai trò theo allowlist |
| Product specialist | Lập kế hoạch tìm/so sánh, chọn candidate và kiểm tra điều kiện | Catalog search, product details, price/availability quote |
| Advisor | Xếp lựa chọn theo nhu cầu, giải thích và hỏi tiếp | Chỉ dùng tập candidate đã kiểm tra; có thể yêu cầu tìm lại qua coordinator |
| Support specialist | Chọn nội dung chính sách liên quan và tổng hợp câu trả lời | Knowledge retrieval với source/phiên bản |

Agent là thành phần ra quyết định chuyên biệt có prompt, input/output và quyền công cụ riêng, không chỉ là tên gắn vào một hàm. Công cụ tìm kiếm, đọc giá/tồn kho và validator là logic xác định, không được đếm thành LLM agent.

Luồng động nhưng có giới hạn:

- Chào hỏi hoặc thiếu thông tin: coordinator có thể hỏi lại và kết thúc ngay.
- Tìm/so sánh sản phẩm: coordinator → product specialist → advisor → validator.
- Hỏi chính sách: coordinator → support specialist → validator.
- Câu hỏi kết hợp: coordinator chạy các nhánh cần thiết và tổng hợp; mọi lượt vẫn có giới hạn tổng thời gian và số gọi.

RAG nghĩa là lấy thông tin liên quan từ kho tài liệu trước khi tạo câu trả lời. Kho chính sách dùng retrieval theo nội dung và trả source ID; có thể bắt đầu bằng lexical search/BM25. Theo scope mở rộng 06/10, embedding/Qdrant là target ở PL-03/04; phải đánh giá retrieval trên dev và giữ BM25 để so sánh. RAG hiện có vẫn là BM25, chưa triển khai vector. Giá và tồn kho đọc trực tiếp từ commerce tool, không lấy từ vector index có thể đã cũ.

Output validation bằng code kiểm tra schema, ID, region/channel và liên kết nguồn. Những phát biểu định tính trong văn bản được đánh giá bằng rubric; không tuyên bố code validator tự chứng minh mọi câu trả lời là đúng.

LLM provider có abstraction, ban đầu chỉ một provider thật. DeepSeek là ứng viên cần kiểm tra model/account hiện tại; chưa cố định tên model từ source cũ. Scope mở rộng theo quyết định07/10 chọn LangGraph Python làm orchestration target; spike version/checkpoint compatibility và migration có regression tests trước khi chuyển từ state machine hiện tại. Không thêm nhiều framework có cùng trách nhiệm.

## 5. Chuẩn bị data sau, phát triển AI trước

Ba hợp đồng đầu nối:

1. `CatalogProvider`: tìm candidate và lấy product/variant attributes theo ID.
2. `CommerceProvider`: lấy quote theo region, currency, sales channel, quantity và thời điểm.
3. `KnowledgeProvider`: lấy đoạn chính sách theo query, source ID và phiên bản.

Kết quả có provenance, cờ demo và thuộc tính chưa biết được giữ là null. Giá có đơn vị và currency rõ; kiểm chứng quy tắc tiền tệ của Medusa đúng version, không áp dụng mặc định nhân 100 cho mọi currency. Cấu trúc variant options linh hoạt theo ngành hàng.

Làm 20–30 product fixtures có trường hợp đủ/thiếu thuộc tính, nhiều biến thể, giá sát biên, hết hàng, không biết tồn kho và khác kênh bán. Làm 8–12 đoạn chính sách giả lập về đổi trả/giao hàng/thanh toán. Đây là dữ liệu kiểm thử nhỏ, không phải quyết định dataset đồ án.

Tách chất lượng AI trên fixture khỏi khả năng truy xuất thực tế của Medusa. Khi có nguồn data được duyệt, thay adapter/mapping và đánh giá lại bằng bộ truy vấn thích hợp. Kết quả fixture không chứng minh cá nhân hóa hay hiệu quả bán hàng trên khách thật.

## 6. Thiết kế thực nghiệm

Ba cấu hình so sánh bắt buộc:

- **B0 — Một agent + tools/RAG:** cùng model, dữ liệu, tool permission theo tác vụ và schema output; dùng làm baseline công bằng.
- **B1 — Multi-agent đầy đủ:** các vai trò và routing đã đề xuất.
- **B2 — Multi-agent bỏ một thành phần chọn trước:** ví dụ bỏ bước advisor riêng, nhưng vẫn giữ validator và quyền an toàn. Đánh giá đóng góp thực tế của việc phân vai đó.

Đánh giá grounding thêm bằng kiểm tra có/không cấp context trên tập câu hỏi công khai giả lập; chỉ chạy offline, không bỏ quyền truy cập hay validator trong server thật. Chọn một ablation rõ, không chạy hàng chục cấu hình không đủ thời gian phân tích.

Chuẩn bị 120 kịch bản có nhãn, cân bằng tìm kiếm, so sánh, tư vấn, chính sách, hội thoại nhiều lượt và các trường hợp thiếu dữ liệu/lỗi. Kịch bản nhiều lượt được giữ nguyên trong cùng một split. Dùng 60 kịch bản development để chỉnh prompt và 60 kịch bản giữ riêng làm held-out; không chỉnh prompt bằng kết quả held-out rồi báo đó là đánh giá độc lập. Các biến thể gần trùng cùng kịch bản cũng phải nằm cùng split.

Mỗi cấu hình chạy ít nhất hai lần trên held-out; cùng phiên bản model, dữ liệu, tool, prompt, generation setting và giới hạn tổng ngân sách. Báo cáo số lượt gọi thực tế. Thiết kế chính có cùng mức trần ngân sách để so sánh công bằng; phân tích thêm chất lượng theo chi phí, không chỉ báo accuracy.

Metric:

- Task success: đúng mục tiêu và tất cả điều kiện bắt buộc của kịch bản.
- Constraint adherence: tỷ lệ đáp ứng ngân sách/thuộc tính/region/channel có dữ liệu xác minh.
- Grounding: tỷ lệ phát biểu có bằng chứng trong tool result/retrieved passage.
- Citation correctness: nguồn thật sự hỗ trợ phát biểu chính sách.
- Multi-turn consistency: giữ/cập nhật đúng yêu cầu ở lượt sau.
- Latency p50/p95; input/output tokens; số lượt model/tool; chi phí trung bình.
- Failure behavior: không bịa câu trả lời khi thiếu data hoặc tool/provider lỗi.

Số liệu định lượng chấm tự động khi có oracle rõ; chất lượng tư vấn và mức hỗ trợ của citation dùng rubric thủ công. Nếu dùng LLM judge, phải mô tả hạn chế và kiểm tra chéo ít nhất 20% sample bằng người; không dùng judge làm nguồn duy nhất cho mọi kết luận. Báo cáo khoảng tin cậy hoặc biến thiên qua các lần chạy, kèm số mẫu và failure examples.

Mục tiêu đề xuất, không phải kết quả đã đạt: task success >=85% trên held-out; không có ID ngoài tập cho phép và không có truy cập chéo session trong bộ kiểm tra; citation đúng >=90%; p95 tìm kiếm thông thường <=12 giây trên môi trường được mô tả. Chốt cost budget sau khi chạy pilot 10–20 kịch bản với provider thật. Không tự đặt số tiền khi chưa có pricing/model được xác minh.

Multi-agent không bắt buộc phải thắng baseline. Nếu baseline tốt hơn hoặc rẻ hơn, phân tích nguyên nhân và vùng tác vụ phù hợp; kết luận trung thực vẫn là giá trị nghiên cứu của đồ án.

## 7. Lộ trình 10 tuần ban đầu — provenance, lịch hiện hành ở ROADMAP

Khoảng 2,5 tháng; chỉ là lịch lập kế hoạch, không phải ngày nộp đã được trường xác nhận.

| Tuần | Công việc chính | Sản phẩm và cổng kiểm chứng |
|---|---|---|
| 1 | Đề cương, khảo sát tài liệu, starter/runtime, chốt scope và rủi ro | Nền chạy, sơ đồ sơ bộ, bảng nghiên cứu liên quan, danh sách yêu cầu |
| 2 | Contracts, fixture, rubric và provider pilot | Fixture có oracle; schema; provider thật; bộ eval và split đã version hóa |
| 3 | Một agent + tools/RAG làm baseline | B0 chạy từ CLI/API; trace và báo cáo pilot |
| 4 | Coordinator và product specialist | Routing/handoff đúng; tìm/so sánh bằng tool; failure tests |
| 5 | Advisor và support specialist/RAG | B1 hoàn chỉnh; output có nguồn; quyền tool được kiểm tra |
| 6 | Hội thoại server-side và adapter Medusa | Migration/module service; ownership; price/channel integration smoke |
| 7 | Chat UI, E2E và vận hành | Demo nhiều lượt, quota/deadline, trace và provider failure behavior |
| 8 | Baseline comparison, ablation và phân tích lỗi | Chạy held-out có dữ liệu gốc, bảng/biểu đồ, phân tích trade-off |
| 9 | Sửa lỗi trên dev split, hoàn thiện báo cáo và tái lập | Regression; runbook; kết luận có giới hạn; snapshot kết quả cuối |
| 10 | Bảo vệ thử, demo, hồ sơ và dự phòng | Slide, script, video dự phòng, hướng dẫn chạy từ checkout sạch |

Viết báo cáo từ tuần 1, tích lũy sơ đồ và bằng chứng cùng mỗi giai đoạn. Không dồn toàn bộ tài liệu vào tuần cuối. Held-out cuối chỉ chạy sau khi đóng băng cấu hình; nếu thay đổi sau khi xem kết quả phải công khai và dùng tập kiểm tra mới cho kết luận độc lập.

## 8. Lịch 30 ngày ban đầu — provenance, không áp dụng cho scope mở rộng

Ước lượng ban đầu 180–230 giờ tập trung (chưa gồm scope PL mới) cho một sinh viên đã có kiến thức TypeScript/backend cơ bản và dùng trợ lý lập trình. Khoảng 26 ngày làm chính, trung bình 7–9 giờ/ngày làm việc, còn 4 ngày nhẹ hoặc dự phòng xen kẽ. Đây là giả định nguồn lực, không bảo đảm hoàn tất; chưa bao gồm một đợt thu thập/xử lý dataset lớn. Nếu vừa học toàn bộ nền tảng vừa làm, phải đánh giá lại giờ sau ba ngày đầu.

| Ngày | Công việc | Giờ dự kiến | Mốc kết quả |
|---|---|---:|---|
| 1–3 | Chốt đề cương, thiết lập starter/DB mới, literature matrix, architecture | 20 | Runtime smoke + scope đóng băng |
| 4–7 | Contracts, fixture, provider, eval runner, B0 | 30 | Một agent dùng tool chạy được; pilot chất lượng/chi phí |
| 8–12 | Coordinator, product specialist, advisor, tracing và validation | 38 | Multi-agent tìm/so sánh/tư vấn có trace |
| 13–16 | Support/RAG và hội thoại lưu server-side | 30 | Nhánh chính sách có citation; nhiều lượt và ownership đúng |
| 17–20 | Medusa adapters, chat UI tối thiểu, auth/quota và E2E | 30 | Demo hệ thống đầy đủ với tool thật |
| 21–24 | Đóng băng cấu hình, comparison, ablation, rubric và error analysis | 28 | Báo cáo thực nghiệm có raw results |
| 25–27 | Hoàn thiện báo cáo, biểu đồ, runbook, slide outline và bảo vệ thử | 20 | Bộ tài liệu đủ để nộp/bảo vệ theo rubric trường |
| 28–30 | Sửa lỗi release, tái lập môi trường, demo/video dự phòng | 18 | Snapshot cuối và evidence thực tế |
| Tổng | Phạm vi giữ nguyên so với 10 tuần | 214 | Sản phẩm + thực nghiệm + tài liệu |

214 giờ gồm cả tài liệu viết hằng ngày. Ngày nhẹ bố trí trong từng khoảng theo nhu cầu, không cộng thêm 4 ngày vào tổng 30. Các giờ là ước lượng cần cập nhật theo tiến độ thực tế, không là định mức phải hoàn thành mỗi ngày.

Các việc có thể làm song song: khảo sát tài liệu với setup; làm fixture/eval với contracts; soạn chương thiết kế khi xây agents; viết kết quả khi chạy batch eval. Những việc phụ thuộc vẫn tuần tự: contracts trước agents, dev eval trước đóng băng, freeze trước held-out, tool integration trước tuyên bố E2E.

Ngày 3 kiểm tra nền chưa seed; ngày 7 kiểm tra baseline và provider thật; ngày 16 kiểm tra tất cả vai trò; ngày 20 kiểm tra full E2E; ngày 24 kiểm tra kết quả thực nghiệm. Nếu trượt một mốc phải cập nhật dự báo và kế hoạch sửa lỗi cụ thể, không tự xóa deliverable. Khi số giờ cần vượt quỹ 30 ngày, báo thẳng để điều chỉnh deadline/nguồn lực; không gọi bản thiếu kiểm chứng là hoàn chỉnh.

## 9. Hồ sơ bàn giao

- Source có Git history và baseline provenance, không commit secret/data chưa được phép.
- Đề cương, requirement matrix, use cases và sơ đồ kiến trúc/sequence.
- Module AI, Medusa adapters, custom conversation module và UI demo.
- Fixture/policy demo có nguồn gốc và nhãn; bộ eval version hóa cùng rubric.
- Script kiểm thử, eval runner, raw results, bảng so sánh và phân tích lỗi.
- Báo cáo đồ án phân biệt chức năng starter với đóng góp của sinh viên.
- Hướng dẫn setup từ checkout sạch, cấu hình mẫu, danh sách giới hạn.
- Slide outline, demo script và video dự phòng; deck theo mẫu trường được làm khi có yêu cầu/mẫu.

## 10. Những lựa chọn cần kiểm chứng khi triển khai

Medusa agentic skills/docs MCP chưa được cung cấp trong phiên lập kế hoạch; bổ sung chúng sẽ giúp kiểm chứng API integration đúng version. Không dựa vào API của Medusa mới nhất cho checkout 2.19.0. Giữ package manager hiện tại pnpm 10.11.1; không mang package-lock/npm hoặc source tùy biến từ bản backup vào dự án mới mặc định.

P00 đã thiết lập dependency, DB riêng `_clean`, bootstrap/runtime và kiểm chứng; xem `docs/implementation/progress.md` và `local-setup.md`. P01 có contracts/fixtures/provider candidate/B0/runner offline; provider chưa có key hoặc live pilot. Commands/output ở `ai-evals/README.md`. Migration dùng `--skip-scripts` để tránh starter tự seed. Prompt tổng thể đi cùng tài liệu nằm tại `docs/prompt-do-an-ai-multi-agent.md`; hướng dẫn/prompt từng giai đoạn nằm trong `docs/implementation/phases/`. Live commerce smoke trên fixture mới thuộc P04. Prompt một giai đoạn cho phép thực hiện giai đoạn đó khi người dùng yêu cầu, không tự chạy toàn bộ dự án từ yêu cầu lập kế hoạch.

## 11. Bổ sung sau khảo sát bài Mastering DA

Đã đọc bài [Multi-Agent System trong BI](https://www.mastering-da.com/multi-agent-system-la-gi) qua tab Chrome người dùng mở; [source review](research/mastering-da-multi-agent-review.md) phân biệt gợi ý thiết kế và claim chưa được kiểm chứng. Chọn semantic layer commerce, agent cards, human feedback và staging/rollback vào PL hiện có, giữ scope bốn role và applied-AI evidence. Không lấy số liệu năng suất/chi phí từ bài làm kết quả hoặc estimate của đồ án.

R24–R27 và subtasks master plan quy định acceptance; [business semantics](implementation/business-semantics.md), [agent cards](implementation/agent-cards.md), [feedback](implementation/review-feedback.md), [staging/release](implementation/staging-release.md) là thiết kế, implementation vẫn planned. Tổng scope danh nghĩa hiện 324 giờ, remaining hours đo theo task; lịch 10 tuần/30 ngày giữ hướng hoàn thiện từng agent, không đợi cố định 2–4 tuần/agent như ví dụ doanh nghiệp.
