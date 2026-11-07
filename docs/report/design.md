# 3. Thiết kế hệ thống

Bản nháp 20/10/2026, khớp code đến commit trên nhánh `feat/p00-foundation`; mục 3.7 cập nhật và 3.9 thêm ngày 26/10/2026 (khớp `main` sau PR #42). Chi tiết hợp đồng: [architecture](../implementation/architecture.md), [agent-cards](../implementation/agent-cards.md), [business-semantics](../implementation/business-semantics.md).

## 3.1 Thành phần và ranh giới tin cậy

| Thành phần | Công nghệ | Trách nhiệm |
|---|---|---|
| Storefront | Next.js | Giao diện chat (thẻ sản phẩm, nguồn, lỗi) và cài đặt sở thích; chỉ gọi API server, key và capability nằm phía server |
| Medusa backend | TypeScript | **Authority**: xác thực khách và kênh bán, phiên hội thoại, quota, đặt trước lượt (reservation), cam kết kết quả, công cụ catalog/commerce đọc đúng region/channel |
| Dịch vụ AI | Python (FastAPI, LangGraph) | Đồ thị agent, gọi model, kiểm chứng đầu ra; chỉ nhận ngữ cảnh do Medusa cấp qua envelope có lease và token |
| Model | LLM qua adapter | Chỉ nằm trong provider; không có quyền công cụ ngoài danh sách theo vai trò |
| Lưu trữ | PostgreSQL (và Qdrant tùy chọn) | Phiên/tin nhắn/sở thích ở Medusa; chỉ mục chính sách ở Qdrant; checkpoint tùy chọn ở DB riêng |

Nguyên tắc: **Medusa quyết định ai được làm gì, Python chỉ thực thi trong phạm vi được cấp**. Đầu vào từ người dùng, từ tool và từ model đều là dữ liệu không tin cậy.

## 3.2 Một Coordinator và ba chuyên viên

Chỉ một điểm điều hướng: **Coordinator** chọn nhánh `clarify`, `product`, `policy` hoặc `combined`; LangGraph/orchestrator là mã chạy đồ thị đã kiểm tra, không phải agent thứ hai. Validator là mã, không phải role thứ năm. **Không phải mọi lượt gọi đủ bốn vai trò.**

```mermaid
flowchart LR
  U[Câu hỏi] --> C[Coordinator]
  C -->|clarify| F[Finalize + validator]
  C -->|product| P[Product]
  C -->|policy| S[Support]
  C -->|combined| P
  P -->|product| A[Advisor]
  P -->|combined| S
  S -->|policy| F
  S -->|combined| A
  A --> F
```

| Nhánh | Vai trò tham gia | Số lần gọi model (B1) | Ghi chú |
|---|---|---|---|
| clarify | Coordinator | 1 | hỏi lại hoặc chào |
| product | Coordinator, Product, Advisor | 4 (Product dùng 2 vòng tool) | Product lấy facts/quotes, Advisor chọn và diễn đạt |
| policy | Coordinator, Support | 3 | Support truy xuất và chọn claim có trích dẫn |
| combined | cả bốn | 4 | Support chỉ truy xuất, Advisor tổng hợp sản phẩm và chính sách |

Số lần gọi lấy từ các test kịch bản (`test_graph.py`, `orchestrator.unit.spec.ts`); trần là 4 lần gọi model, 6 lần gọi tool và 20 giây mỗi lượt.

## 3.3 Ba cấu hình thực nghiệm

| Cấu hình | Nội dung | Khác biệt |
|---|---|---|
| B0 | một agent dùng cùng công cụ và dữ liệu | không tách vai trò |
| B1 | Coordinator + Product + Support + Advisor | đầy đủ |
| B2 | B1 bỏ lời gọi model của Advisor; bộ soạn bằng mã (`no-advisor-composer-v1`) chọn theo thứ tự evidence và gắn nguồn chính sách ở mức `partial` | ablation đúng một thành phần; validator giữ nguyên |

Cả ba dùng chung công cụ, dữ liệu, model, retrieval, trần ngân sách và validator ([b2-ablation](../implementation/b2-ablation.md)). Cấu hình là cài đặt triển khai, không chọn theo request.

## 3.4 Hợp đồng và kiểm chứng đầu ra

- **Ngữ nghĩa thương mại có phiên bản** (`commerce-semantics-v2`): product và variant, giá theo số lượng, ngân sách `lt/lte` và phạm vi `unit/total`, tiền tệ, tồn kho `available/unavailable/unknown`.
- **Handoff có kiểu** (`ai-handoff-v1`): người gửi, người nhận, trạng thái, bằng chứng; chỉ các cạnh hợp lệ trong đồ thị.
- **Validator bằng mã**: ID sản phẩm phải nằm trong bằng chứng, giá phải khớp quote, trích dẫn phải khớp passage được cấp, kênh và tiền tệ đúng ngữ cảnh. Khi thiếu dữ liệu thì nói thiếu, không suy đoán.
- **Chính sách và RAG**: retrieval BM25 mặc định, E5/Qdrant tùy chọn; chỉ mục có phiên bản và phạm vi theo kênh; không có nguồn thì nói chưa có thông tin.

## 3.5 Phiên, bộ nhớ và độ tin cậy

- **Phiên phía server**: khách đã đăng nhập hoặc khách ẩn danh có capability; quyền sở hữu kiểm ở Medusa trước khi có bất kỳ model call nào; replay trả kết quả đã cam kết, không gọi lại model.
- **Đặt trước lượt** (reservation): ngân sách và hạn chót bền vững ở Medusa, cam kết nguyên tử, không khẳng định "exactly-once" với model phía trên.
- **Bộ nhớ sở thích** ([python-memory-runbook](../implementation/python-memory-runbook.md)): chỉ khách đăng nhập đã đồng ý, theo kênh bán, có TTL 1 đến 30 ngày, xóa khi rút đồng ý hoặc hết hạn; chỉ **Advisor** nhận gợi ý xếp hạng, không đổi điều kiện hiện tại. Mặc định tắt.
- **Checkpoint tùy chọn**: chỉ lưu tiến trình (không lưu nội dung hội thoại), mặc định tắt.

## 3.6 Quan sát và vận hành

Trace đã làm sạch (không lưu nội dung) xuất ra Langfuse loopback khi bật ([observability](../implementation/observability.md)); mỗi lượt là một trace với các span `medusa.turn → python.turn → agent → tool/model → validation → medusa.commit`, nên một lượt luật đọc trọn không có span `model` còn lượt cần mô hình có đúng một (minh họa 6 lượt trên bản demo ngày 04/11/2026: [evidence](../evidence/2026-11-04-langfuse-demo.md), mặc định vẫn tắt); container staging local với gateway TLS, Postgres, Redis, Qdrant; sao lưu/khôi phục và rollback đã thử cục bộ ([container-runbook](../implementation/container-runbook.md)); CI trên GitHub chạy unit, kiểu, lint, các suite DB và các suite khởi động service Python ([ci-runbook](../implementation/ci-runbook.md)).

## 3.7 Catalog thật và RAG sản phẩm (bổ sung 23/10/2026)

Ngoài fixture 24 sản phẩm dùng cho đánh giá B0/B1/B2, hệ thống có một catalog thời trang thật: 600 sản phẩm lấy từ Amazon Reviews 2023, mục Amazon_Fashion (Hou và cộng sự, 2024), 572 sản phẩm được dịch sang tiếng Việt, nạp vào một database Medusa demo riêng. Size và tồn kho là dữ liệu tổng hợp có gắn nhãn. Chi tiết: [real-catalog-plan](../implementation/real-catalog-plan.md), [runbook](../implementation/real-catalog-runbook.md).

```text
Khách hỏi ──► Coordinator (LLM) rút điều kiện ──► Product agent gọi catalog_search
                                                   │
                         RagCatalog ◄──────────────┘
                           1. RAG: câu truy vấn (từ khóa, màu, chất liệu) ──► 20 sản phẩm ứng viên
                              chia đoạn theo trường ─ embedding E5 ─ Qdrant (vector) + BM25 ─ gộp RRF
                           2. Medusa lọc lại chính xác: danh mục, size, ngân sách, kênh bán, region
                         MedusaCommerce: giá và tồn kho ──► validator ──► câu trả lời có nguồn
```

**Từ 24/10/2026, catalog demo mặc định là Fashion Product Images** (Kaggle `paramaggarwal/fashion-product-images-dataset`, người đăng khai báo giấy phép MIT, ảnh gốc của Myntra): 240 sản phẩm quần áo người lớn có ảnh người mẫu, xếp vào 4 nhóm của cửa hàng (Áo, Quần, Váy & đầm, Trang phục truyền thống) và 11 loại; tên đã dịch sang tiếng Việt; Amazon vẫn dùng được (`CATALOG_DATASET=amazon`). Thêm vào pipeline:

- **Bộ lọc cứng theo ý định** (`vi-intent-v1`, viết hai bản TypeScript và Python, chung một bộ ca kiểm `vi-intent-parity-v1`): nam/nữ (kể cả "cho bố", "bạn gái") và loại hàng lọc ứng viên ngay khi truy xuất, vì model hay bỏ các từ này khỏi điều kiện tìm.
- **Đặc tính sản phẩm** (`vi-traits-v1`): họa tiết, tay áo, chất liệu, dịp mặc đọc từ dữ liệu nguồn thành từ tiếng Việt, ghi vào thuộc tính sản phẩm ở Medusa và vào đoạn tóm tắt được lập chỉ mục.
- **Lọc khoan dung trước khi cắt danh sách**: màu, họa tiết, tay áo được kiểm như bước chọn (giá trị đã biết phải khớp, chưa biết thì giữ) trên cả 20 ứng viên rồi mới lấy `limit`, để câu trả lời không bị thiếu thẻ.

Ranh giới tin cậy giữ nguyên nguyên tắc ở 3.1: **RAG chỉ đề xuất ứng viên, Medusa quyết định dữ kiện** (giá, tồn kho, thuộc tính được lọc), và mọi dữ kiện vẫn qua validator. Vì `RagCatalog` cài đúng giao diện `CatalogProvider`, agent và prompt không phải đổi.

Quy trình RAG:

- **Chia đoạn theo trường**: một đoạn tóm tắt (tên, danh mục, chất liệu, màu, thương hiệu), các đoạn mô tả gom theo câu (khoảng 450 ký tự, tối đa 600, chồng lấp một câu ngắn), các đoạn đặc điểm; mỗi đoạn có **tiêu đề ngữ cảnh** "tên sản phẩm (danh mục): " để đoạn đứng riêng vẫn biết thuộc sản phẩm nào.
- **Embedding**: `multilingual-e5-small` chạy cục bộ (Wang và cộng sự, 2024), không gửi dữ liệu ra ngoài.
- **Chỉ mục có phiên bản**: mỗi lần build tạo collection mới có tên là hash của bộ chia đoạn, model và nội dung; kiểm số điểm rồi mới đổi alias sang bản mới, nên chạy lại cho đúng cùng hash (tái lập được) và không có lúc chỉ mục dở dang.
- **Truy xuất lai**: vector và BM25 (bỏ dấu tiếng Việt), gộp bằng Reciprocal Rank Fusion (Cormack và cộng sự, 2009), gom đoạn về sản phẩm, trả kèm đoạn bằng chứng.
- **Độ bền với cách gõ của người dùng**: câu không dấu làm giảm trọng số của danh sách vector; từ không có trong catalog được sửa chính tả theo từ vựng catalog; từ địa phương ("bóp", "nón kết", "quần bò") được mở rộng sang cách gọi trong catalog.

## 3.8 Điều chưa chứng minh

Thiết kế mô tả hành vi đã kiểm bằng test và chạy cục bộ. Trên catalog thật, agent có đánh giá đầu-cuối theo ràng buộc cứng với bộ câu do chính nhóm viết (6.7), nhưng chưa có người chấm chất lượng tư vấn, chưa có một lần chạy trọn bộ trên phiên bản cuối, chưa thử model khác và chưa triển khai thật ngoài máy phát triển; xem [limitations](limitations.md).

## 3.9 Agent tư vấn sản phẩm trong bản demo: định tuyến lai (bổ sung 26/10/2026)

Sau held-out, đồ án giữ kiến trúc multi-agent nhưng **làm sâu một agent: tư vấn sản phẩm**. B2 (Coordinator, Product, Support; phần soạn câu trả lời bằng mã) là trợ lý chính thức của bản demo; B0 và B1 giữ để so sánh; Advisor bằng model để cho đồ án tốt nghiệp.

**Nguyên tắc: luật trước, LLM khi cần.** Câu mà luật đọc được trọn vẹn thì không cần gọi model; LLM dùng cho phần ngôn ngữ thật sự mơ hồ (câu tự do, nhiều điều kiện lẫn nhau, trả lời chính sách có trích nguồn). Cách này theo lời khuyên của Anthropic trong *Building effective agents*: tìm giải pháp đơn giản nhất và chỉ tăng độ phức tạp khi cần, vì hệ agent đánh đổi độ trễ và chi phí lấy hiệu năng (xem [related-work](related-work.md)); đó cũng là yêu cầu "gọi LLM vừa đủ" của chủ dự án.

```text
Câu khách ─► Medusa: phiên, quyền, sản phẩm đang xem (focus), sản phẩm vừa hiện (shown)
          ─► Python, theo thứ tự:
   1. Ngoài phạm vi (giày, túi, đồ trẻ em...)  ─────────────► trả lời ngay phạm vi cửa hàng (0 LLM)
   2. Đường nhanh: mọi từ đều được nhận ra?  ── có ─► kế hoạch bằng luật (0 LLM)
                                              └─ không ─► Coordinator LLM (1 lần gọi)
   3. Lớp luật sau kế hoạch (luôn chạy, mọi luật có phiên bản và test):
      giữ từ của khách, đổi loại hàng bỏ bộ lọc cũ, hỏi tiếp trên sản phẩm đã hiện ("cái thứ 2", "rẻ hơn",
      "bỏ điều kiện màu"), mẫu tương tự và phối đồ, tư vấn size theo chiều cao/cân nặng, hỏi lại câu quá chung,
      họa tiết/tay áo/dịp mặc, quy đổi ngân sách bằng đồng, "rẻ nhất"
   4. Product (server chọn công cụ): một catalog_search hoặc catalog_get, rồi commerce_quote
   5. Soạn câu trả lời bằng mã (B2), kèm "So sánh nhanh" hoặc dòng "Đang tìm: ..." khi rỗng
   6. Support khi có hỏi chính sách: truy xuất đoạn chính sách; câu chỉ hỏi chính sách thì LLM trả lời có trích dẫn
      (1 lần gọi), câu kèm sản phẩm thì nguồn được gắn vào câu trả lời ở mức "partial", không gọi thêm model
          ─► Medusa kiểm chứng (ID, giá, trích dẫn, lease của truy vấn) rồi lưu; ghi lại sản phẩm đã hiện
```

| Loại lượt | Lần gọi model |
|---|---|
| Câu hỏi đầu hoặc câu nối tiếp mà luật đọc trọn (loại hàng, nam/nữ, màu, size, ngân sách, "cái thứ 2", "so sánh", "rẻ hơn"...) | 0 |
| Ngoài phạm vi, câu quá chung (hỏi lại), chỉ có số đo cơ thể | 0 |
| Câu có từ luật không nhận ra, nhiều loại hàng một lúc, phủ định, số lượng | 1 (Coordinator) |
| Chỉ hỏi chính sách | 1 (Support; trước đường nhanh là 2, thêm Coordinator) |
| Hỏi sản phẩm kèm chính sách | 1 (Coordinator; Support chỉ truy xuất) |

Ba điểm giữ cho thiết kế đúng ranh giới:

- **Medusa vẫn là authority.** Đường nhanh chỉ thay *đầu ra của Coordinator* bằng đúng dạng model lẽ ra trả; truy vấn vẫn đi qua lease một truy vấn mỗi lượt, giá và tồn kho vẫn do Medusa đọc, câu trả lời vẫn qua validator. Sản phẩm "vừa hiện" do Medusa ghi từ câu trả lời đã kiểm, nên luật hỏi tiếp không tin dữ liệu của model.
- **Bảo thủ có chủ đích.** Một từ lạ, một con số không phải size/ngân sách/thứ tự sản phẩm, hai loại hàng, phủ định ("không" giữa câu), từ không dấu có hai nghĩa ("do" là đỏ hay đó, "tim" giữa câu là tím, "nhung" là vải nhung, "hay" là "hoặc"): chuyển cho model. Câu gõ hoàn toàn không dấu, cách gõ phổ biến của khách Việt, được đọc như câu có dấu (`vi-unaccented-v1`): trên 37 câu mở đầu của bộ đánh giá giao diện, bỏ dấu toàn bộ thì số câu không cần LLM tăng từ 25 lên 34 (câu có dấu: 36, không đổi). Khi viết đã có hai lần test bắt lỗi luật quá rộng (sửa chính tả biến "không" thành loại hàng; "số" nuốt chữ "so" của "so sánh"), nên phạm vi sửa lỗi gõ chỉ còn một kiểu (gõ lặp chữ).
- **Bản demo khác cấu hình đã đo.** Đường nhanh và công cụ chọn bởi server chỉ bật ở chế độ demo (`AI_PYTHON_TOOL_SELECTION=server`). Số liệu held-out ở 6.1 đến 6.5 đo B0/B1/B2 với model lập kế hoạch và chọn công cụ, không có các luật này; cải tiến của bản demo được đo riêng ở 6.6 và 6.7, ngoài protocol đã freeze, và không cộng gộp với held-out.

Người dùng thấy cách mỗi lượt được xử lý trong bảng **"Hành trình xử lý"** của giao diện chat: bước nào là LLM (màu tím), bước nào là luật, công cụ và kiểm chứng của Medusa. Các luật tư vấn hiện chỉ có ở runtime Python (đường demo); runtime Node chỉ dùng chung phần đọc ý định.
