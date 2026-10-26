# Catalog thời trang thật: chạy và kiểm chứng (22/10/2026)

Kế hoạch và quyết định: [real-catalog-plan](real-catalog-plan.md). Nguồn: Amazon Reviews 2023, mục Amazon_Fashion (McAuley Lab, UCSD; giấy phép không được nêu, dùng cho nghiên cứu, dữ liệu **không commit**).

## Một lệnh

```bash
scripts/catalog/setup.sh          # 5 bước, khoảng 1 phút khi đã có dữ liệu thô; không gọi LLM
scripts/catalog/setup.sh --down   # xóa Postgres và Qdrant demo (kể cả volume)
```

Các bước: (1) tải và lọc 600 sản phẩm (`prepare_amazon_fashion.py`, lần đầu tải 224 MB vào `data/catalog/raw/`); (2) Docker Compose `infra/catalog/compose.yaml` chạy Postgres (127.0.0.1:55432) và Qdrant (127.0.0.1:56333) trong namespace riêng `catalogdemo1`, đánh dấu database `medusa_catalog_demo`; (3) `medusa db:migrate`; (4) `catalog-import.ts` tạo sales channel, region USD, publishable key, kho, 600 sản phẩm và 1 940 mức tồn kho; (5) `catalog:rag index` chia đoạn, embedding E5 và lập chỉ mục vào Qdrant (`catalog_chunks_<hash>`, alias `catalog_chunks_active`).

An toàn: script nạp chỉ chạy khi `DATABASE_URL` trỏ đúng `medusa_catalog_demo` trên máy cục bộ, `CATALOG_OWNER` khớp và database có marker `catalog-demo:<owner>` (`src/lib/catalog/guard.ts`, có test). Database dev của bạn không bị đụng. Id và publishable key lưu ở `data/catalog/ids.json` (quyền 600, bị gitignore), không in ra màn hình.

## Dịch sang tiếng Việt (gọi model)

```bash
cd apps/backend
pnpm run catalog:translate -- --batch 4 --max-calls 200   # tiếp tục được: sản phẩm đã dịch được bỏ qua
```

Mỗi lần gọi dịch 4 sản phẩm: tiêu đề, mô tả cắt ở cuối câu trong 700 ký tự, tối đa 4 đặc điểm (mỗi cái 180 ký tự). Kết quả ghi vào `data/catalog/translations-vi.jsonl` (gitignore) kèm phiên bản prompt và model; `loadCatalog` gắn bản dịch vào sản phẩm, còn bản tiếng Anh giữ trong `metadata.*_en` khi nạp vào Medusa. Mọi lần gọi tính vào sổ `ai-evals/budget/gateway-ledger.jsonl` và dừng ở trần.

- Riêng script này dùng tối đa 4 096 token đầu ra mỗi lần (`maxOutputTokens`); đánh giá vẫn dùng 1 536 như protocol đã freeze.
- Kiểm tra **từng sản phẩm** trong câu trả lời (đúng id, qua schema, không rỗng, không nhiều đặc điểm hơn nguồn). Sản phẩm lỗi được gom lại dịch theo lô ở cuối, mỗi sản phẩm tối đa 2 lần; vẫn lỗi thì giữ tiếng Anh. Lô bị cắt do quá token được chia đôi.
- Câu trả lời bị từ chối lưu ở `data/catalog/rejected/` (gitignore) để chẩn đoán mà không tốn thêm lần gọi.
- Quan sát khi chạy thử (prompt v1): sản phẩm **cuối lô** hay bị trả mô tả rỗng; prompt v2 nhấn mạnh mọi mục phải đầy đủ.

Sau khi dịch: `scripts/catalog/setup.sh --down && scripts/catalog/setup.sh` để nạp lại Medusa và chỉ mục bằng tiếng Việt, rồi `pnpm run catalog:rag -- eval --out ...` để so sánh với báo cáo trên mô tả tiếng Anh.

## Quy trình RAG (đúng các bước chuẩn)

| Bước | Thực hiện | Mã |
|---|---|---|
| 1. Nạp và làm sạch | bản ghi đã kiểm bằng schema chặt; bỏ HTML, chuẩn hóa khoảng trắng và Unicode NFC | `scripts/catalog/prepare_amazon_fashion.py`, `lib/catalog/schema.ts` |
| 2. Chia đoạn (chunk) | theo từng trường: 1 đoạn **summary** (tiêu đề, danh mục, chất liệu, màu, thương hiệu; từ `product-chunker-v2` thêm họa tiết, tay áo, dịp mặc bằng tiếng Việt), các đoạn **description** gom theo câu, mục tiêu 450 ký tự, tối đa 600, **chồng lấp một câu** ngắn, các đoạn **features** gom theo gạch đầu dòng; mỗi đoạn có **tiêu đề ngữ cảnh** "tên sản phẩm (danh mục): " trước nội dung; id đoạn và hash nội dung xác định (`product-chunker-v2`) | `lib/catalog/rag/chunk.ts` |
| 3. Embedding | `multilingual-e5-small` chạy cục bộ (384 chiều, tiền tố `passage:`/`query:`, chuẩn hóa L2); đoạn bị từ chối vì quá token thì tự rút ngắn | `lib/ai/embeddings`, `rag/pipeline.ts` |
| 4. Lập chỉ mục có phiên bản | mỗi lần build tạo collection `catalog_chunks_<hash>` (hash của chunker, model, nội dung các đoạn), kiểm số điểm bằng số đoạn, rồi **đổi alias** `catalog_chunks_active` nguyên tử và xóa thế hệ cũ; payload có chỉ mục lọc `category`, `priceUsd`, `kind`, `sourceId` | `rag/store.ts` |
| 5. Truy xuất lai | vector (Qdrant, 40 đoạn) và BM25 (bỏ dấu, 40 đoạn) cùng **bộ lọc danh mục/giá**, gộp bằng **Reciprocal Rank Fusion** (k=60), gom đoạn về sản phẩm (đoạn tốt nhất cộng nửa đoạn thứ hai), trả kèm **đoạn bằng chứng** | `rag/fusion.ts`, `rag/bm25.ts`, `rag/pipeline.ts` |
| 6. Đánh giá | 30 truy vấn có nhãn (mỗi ý có bản tiếng Anh và tiếng Việt), hit@5, MRR@10, nDCG@10; so sánh vector cả-sản-phẩm, vector theo đoạn, BM25 và lai | `rag/eval.ts`, `ai-evals/cases/catalog-retrieval-dev.json` |
| 7. Sinh câu trả lời có dẫn nguồn | **chưa nối vào agent** (pha E): agent sẽ dùng `retrieve()`, sau đó giá và tồn kho vẫn lấy từ Medusa và qua validator | |

Chưa có bước rerank bằng cross-encoder và chưa dùng vector thưa của Qdrant (BM25 chạy trong bộ nhớ trên danh sách đoạn nạp từ tệp); cả hai là hướng mở rộng.

```bash
cd apps/backend
pnpm run catalog:rag -- index                                  # build thế hệ mới và chuyển alias
pnpm run catalog:rag -- search "wallet small leather" --category túi --limit 3     # in sản phẩm kèm đoạn bằng chứng
pnpm run catalog:rag -- search "đồng hồ nam dây da" --mode dense --max-price 150
pnpm run catalog:rag -- eval --out ../../ai-evals/runs/catalog-retrieval-<ngày>-<ghi chú>
```

## Đã kiểm chứng (22/10/2026)

- Adapter của agent trên Medusa thật (`MedusaCatalog`, `MedusaCommerce`): tìm theo danh mục, ngân sách, từ khóa trả sản phẩm; báo giá USD kèm tồn kho `available`/`unavailable` từ tồn kho tổng hợp.
- Chạy lại từ trạng thái sạch (`setup.sh --down` rồi `setup.sh`): 600 sản phẩm, 1 940 mức tồn kho, 3 011 đoạn trong chỉ mục.
- Đánh giá truy xuất trên **mô tả tiếng Anh** (30 truy vấn, một lần chạy, [báo cáo](../../ai-evals/runs/catalog-retrieval-20261022-english-text/report.json)):

| Hệ thống | EN hit@5 | EN MRR@10 | EN nDCG@10 | VI hit@5 | VI MRR@10 | VI nDCG@10 |
|---|---|---|---|---|---|---|
| Vector cả sản phẩm (cách cũ) | 1,00 | 0,94 | 0,78 | 0,50 | 0,35 | 0,26 |
| Vector theo đoạn | 1,00 | 0,97 | 0,78 | 0,60 | 0,41 | 0,29 |
| BM25 theo đoạn | 1,00 | 0,94 | 0,86 | 0,43 | 0,33 | 0,23 |
| Lai (RRF) | 1,00 | 0,98 | 0,84 | 0,53 | 0,45 | 0,29 |

Sau khi dịch (572/600 sản phẩm có bản tiếng Việt; tiêu đề, mô tả cắt 700 ký tự, tối đa 4 đặc điểm; 2 096 đoạn; [báo cáo](../../ai-evals/runs/catalog-retrieval-20261022-vietnamese-text/report.json)):

| Hệ thống | EN hit@5 | EN MRR@10 | EN nDCG@10 | VI hit@5 | VI MRR@10 | VI nDCG@10 |
|---|---|---|---|---|---|---|
| Vector cả sản phẩm | 0,83 | 0,65 | 0,37 | 1,00 | 0,95 | 0,67 |
| Vector theo đoạn | 0,80 | 0,61 | 0,39 | 1,00 | 0,97 | 0,69 |
| BM25 theo đoạn | 0,83 | 0,70 | 0,37 | 0,97 | 0,88 | 0,69 |
| Lai (RRF) | 0,83 | 0,74 | 0,42 | 1,00 | 0,95 | 0,72 |

Truy vấn tiếng Việt cải thiện rõ (hit@5 từ 0,43-0,60 lên 0,97-1,00), truy vấn tiếng Anh giảm vì văn bản đã sang tiếng Việt và ngắn hơn. Nhãn vẫn định nghĩa trên văn bản gốc tiếng Anh; hai lần đo khác cả ngôn ngữ lẫn độ dài văn bản nên không tách được riêng tác động của dịch.

Diễn giải thận trọng: nhãn đúng/sai định nghĩa bằng từ khóa nên thiên về truy xuất từ vựng và làm các hệ thống tiếng Anh chạm trần (không phân biệt được); chỉ phần tiếng Việt là phép thử có ý nghĩa, và ở đó chia đoạn cải thiện so với một vector cho cả sản phẩm (hit@5 0,60 so với 0,50), lai cho MRR tốt nhất (0,45), nhưng với 30 truy vấn chênh lệch này chưa đủ để kết luận. Truy vấn tiếng Việt trên mô tả tiếng Anh vẫn yếu: cần bản dịch (pha B) rồi chạy lại cùng lệnh `eval` để so sánh.

## Độ bền với câu nhắn nhầm và cách hỏi khác (23/10/2026)

Khách thường gõ không dấu, gõ sai một chữ hoặc dùng từ địa phương ("bóp" thay "ví", "nón kết", "quần bò", "đầm"). Bộ biến thể `ai-evals/cases/catalog-retrieval-robustness.json` dùng lại 30 truy vấn và nhãn của `catalog-retrieval-dev-v1`: **không dấu** và **sai một chữ** sinh tự động, có seed (`rag/variants.ts`); **diễn đạt khác** viết tay. Lệnh: `pnpm run catalog:rag -- robustness --out ...` (không gọi LLM).

Ba cải tiến, đều có thể bật/tắt (`Robustness` trong `rag/pipeline.ts`, mặc định bật khi agent tìm kiếm):

1. **Câu không dấu**: giảm trọng số danh sách vector còn 0,5 trong RRF khi câu không có dấu, vì vector chịu ảnh hưởng nặng nhất (BM25 đã bỏ dấu).
2. **Sửa chính tả theo từ vựng catalog** (`rag/spelling.ts`): từ không có trong catalog, dài từ 4 chữ, được sửa thành từ phổ biến nhất trong khoảng cách chỉnh sửa 1 (2 với từ dài từ 8 chữ); chỉ áp cho BM25 vì vector vốn chịu lỗi gõ.
3. **Từ điển từ địa phương và khẩu ngữ** (`rag/synonyms.ts`, `vi-fashion-synonyms-v1`): thêm cách gọi trong catalog vào cả hai truy vấn; tránh khóa một âm tiết dễ trùng sau khi bỏ dấu ("vo": vớ/vỏ, "gio": giỏ/giờ).

Kết quả (hit@5 / MRR@10, 30 truy vấn, một lần chạy; [trước](../../ai-evals/runs/catalog-robustness-20261023-baseline/report.json), [sau](../../ai-evals/runs/catalog-robustness-20261023-improved/report.json)):

| Biến thể | Vector | BM25 | Lai | Lai + không dấu | + chính tả | + từ điển (tất cả) |
|---|---|---|---|---|---|---|
| Tiếng Việt chuẩn | 1,00 / 0,97 | 0,97 / 0,88 | 1,00 / 0,95 | 1,00 / 0,95 | 1,00 / 0,95 | 1,00 / 0,95 |
| Không dấu | 0,67 / 0,51 | 0,97 / 0,88 | 0,90 / 0,83 | 0,97 / 0,89 | 0,97 / 0,89 | 0,97 / 0,89 |
| Sai một chữ | 1,00 / 0,90 | 0,87 / 0,75 | 0,97 / 0,85 | 0,97 / 0,85 | 0,97 / 0,88 | 0,97 / 0,88 |
| Diễn đạt khác | 0,77 / 0,55 | 0,73 / 0,58 | 0,77 / 0,62 | 0,77 / 0,62 | 0,77 / 0,62 | 0,90 / 0,80 |

Diễn giải: câu chuẩn không bị giảm; câu không dấu được cải thiện rõ nhờ điều chỉnh trọng số; sửa chính tả chỉ tăng nhẹ vì vector đã bù lỗi gõ; **con số "diễn đạt khác" với từ điển là lạc quan** vì từ điển và câu diễn đạt do cùng một người viết cùng lúc. Muốn đo khách quan cần câu hỏi do người khác viết hoặc lấy từ log thật. Truy vấn tiếng Anh cũng không có dấu nên cũng bị giảm trọng số vector; cửa hàng hướng tới khách Việt nên chấp nhận. Ở tầng agent, Coordinator (LLM) vẫn đọc nguyên câu; lỗi gõ trong từ khóa nó rút ra được bước truy xuất ở trên xử lý.

## Agent trên catalog thật (pha E)

So sánh ở tầng agent: `CATALOG_ASK_COMPARE=1 scripts/catalog/ask.sh "<câu>" B2` in thêm câu truy vấn agent gửi xuống RAG và 5 ứng viên có và không có cải tiến độ bền (phần chạy lại không gọi model). Kết quả 23/10/2026 ở [results](../report/results.md) 6.6.


`RagCatalog` (`src/lib/catalog/rag-catalog.ts`) là một `CatalogProvider`: điều kiện tự do (từ khóa, màu, chất liệu) đi vào RAG để lấy tối đa 20 sản phẩm ứng viên, rồi `MedusaCatalog` lọc lại chính xác theo **danh mục, size**, ngân sách, kênh bán và region; giá và tồn kho vẫn do `MedusaCommerce` và validator quyết định. Agent và prompt không đổi. Màu và chất liệu không lọc chính xác vì dữ liệu gốc ghi tiếng Anh.

```bash
scripts/catalog/ask.sh "Tìm ví da nữ dưới 40 USD" B2      # mỗi câu khoảng 3 lần gọi model
```

Kiểm chứng không cần LLM (23/10/2026): 8 truy vấn tiếng Việt qua `RagCatalog` + Medusa thật (ví da dưới 40 USD, đồng hồ nam dây da, giày chạy bộ size 40, váy hoa, bông tai bạc, mũ lưỡi trai, hai sản phẩm trong một lượt) đều trả sản phẩm, mỗi truy vấn 50-160 ms, báo giá kèm tồn kho. Lỗi tìm ra và đã sửa: 11 tiêu đề dịch dài hơn giới hạn 200 ký tự của dữ kiện sản phẩm làm cả lượt tìm bị từ chối; nay cắt ở ranh giới từ khi nạp, bản đầy đủ ở `metadata.title_full`.

Thử qua agent với model thật (23/10/2026): ba lần đầu hết trần 20 giây vì gateway chậm (một lần gọi Coordinator mất 13-20 giây, so với khoảng 2 giây ở pilot 20/10), một lần vướng lỗi tiêu đề dài ở trên (đã sửa). Khi gateway bình thường trở lại, lượt "Tìm ví da nữ dưới 40 USD" (B2, 3 lần gọi) **thành công**: 3 sản phẩm dưới 40 USD còn hàng, giá và tồn kho từ Medusa; sản phẩm 1 đúng yêu cầu (ví da nữ), sản phẩm 2 là ví vỏ dừa và sản phẩm 3 là túi điện thoại, tức là "da" chỉ được tìm theo ngữ nghĩa vì dữ liệu gốc thiếu hoặc ghi chất liệu bằng tiếng Anh. Agent ghi "chất liệu: chưa có dữ liệu" và cảnh báo thiếu dữ liệu đối chiếu thay vì khẳng định là da. Hướng cải thiện: chuẩn hóa chất liệu khi nạp hoặc thêm bước xếp hạng lại. Một lượt duy nhất, không phải đánh giá.

## Agent qua giao diện: công cụ catalog dùng RAG (23/10/2026)

Đường giao diện là storefront → Medusa → service Python → công cụ Medusa (`workflows/ai-python-tools.ts`). Công cụ `catalog_search`/`catalog_get` lấy nguồn catalog từ `catalogFor` (`src/lib/catalog/runtime.ts`):

| Biến môi trường (Medusa) | Ý nghĩa |
|---|---|
| `AI_CATALOG_RAG` | `off` (mặc định, `MedusaCatalog` như trước) hoặc `on` (`RagCatalog`); giá trị khác bị từ chối |
| `AI_CATALOG_FILE`, `AI_CATALOG_TRANSLATIONS` | đường dẫn tuyệt đối tới tập con và bản dịch trong `data/catalog/` (không chấp nhận file `.env*`) |
| `AI_CATALOG_QDRANT_URL` | Qdrant loopback, mặc định `http://127.0.0.1:56333` |

Bộ truy xuất (mô hình E5, chỉ mục BM25, kết nối Qdrant) được dựng **một lần mỗi tiến trình** và làm nóng trước, lần lỗi thì được dựng lại ở lần sau. Kiểm chứng trên Medusa thật (không gọi model): bật cờ, "bóp da" trả 3 ví da trong 870 ms (gồm nạp mô hình), lần dựng sau dùng lại ngay.

Phát hiện: với catalog 600 sản phẩm, `MedusaCatalog` cũ dừng an toàn với `budget_exceeded` khi từ khóa tự do không có kết quả trong 200 sản phẩm đầu quét được (giới hạn quét của adapter, không phải sổ gọi model). Vì vậy catalog thật cần `RagCatalog`: RAG chọn ứng viên trước, Medusa chỉ tra theo id.

Còn lại để demo trên giao diện: chạy Medusa (cờ bật, database demo), service Python với `AI_PROVIDER=openai-compatible` và storefront trỏ vào kênh bán/region của catalog demo; cần nâng trần gọi model để kiểm chứng.

## Giao diện chat trên catalog thật (bước 3, 23/10/2026)

```bash
scripts/catalog/demo-ui.sh up        # service Python (gateway, B2) :9100, Medusa (database demo, RAG) :9000, storefront :8000
scripts/catalog/demo-ui.sh status    # readyz / health / trang /us/assistant
scripts/catalog/demo-ui.sh down
```

Token nội bộ, khóa cookie và file chính sách sinh mới mỗi lần `up` trong `data/catalog/demo-ui/` (gitignore, quyền 600), không in ra; key gateway đọc từ `apps/backend/.env.gateway` và chỉ truyền cho service Python; storefront dùng publishable key và kênh bán của catalog demo, region `us`.

Kiểm chứng: cả ba thành phần trả 200, tạo phiên chat qua API công khai thành công. **Lượt hỏi đầu tiên thất bại** (`invalid_output` ở Coordinator sau 1 lần gọi model): đường Python còn dùng prompt `coordinator-v2`/`product-v2` và **chưa có** các bản sửa của pilot đã làm ở TypeScript (coi `null` của khóa tùy chọn là không đổi, server tự điền tham số `catalog_search`, chấp nhận một cặp ``` quanh JSON, thuộc tính dạng mảng, nhiều sản phẩm một lượt). Cần port các bản sửa này sang Python trước khi demo giao diện.

**Đã port (23/10/2026)**, không gọi model: prompt `coordinator-v4`/`product-v3` chép nguyên văn từ TypeScript; `normalize_coordinator_output` coi `null` của năm khóa tùy chọn là không đổi (`maxBudget: null` vẫn xóa ngân sách); `require_final` chấp nhận đúng một cặp ``` quanh JSON; Product: server điền tham số `catalog_search` bằng truy vấn tin cậy và bỏ qua nội dung bước cuối; `alternatives` trong `ProductQuery`/`ConditionsUpdate`, `query_branches`, gộp qua các lượt, kiểm tra rỗng ở Coordinator và handoff, `catalog_get` chặt hơn, kiểm tra đủ điều kiện theo từng nhánh. 7 test mới (`tests/test_pilot_fixes.py`), hai test hành vi cũ viết lại theo hành vi mới; 460 test Python đạt. Chưa thử lại trên giao diện (cần lần gọi model).

## Bộ dữ liệu mặc định: Fashion Product Images (24/10/2026)

Ảnh Amazon do từng người bán tự chụp nên không đồng nhất. Chủ dự án chọn thay bằng **Fashion Product Images Dataset** (Kaggle `paramaggarwal/fashion-product-images-dataset`, giấy phép trên Kaggle ghi "MIT" do người đăng khai báo, ảnh gốc của Myntra; khoảng 44 nghìn sản phẩm): ảnh catalog studio đồng nhất (nền trắng, khung dọc 3:4), phân loại sẵn 3 cấp (`masterCategory`, `subCategory`, `articleType`), giới tính, màu, mùa, mục đích dùng, và file JSON mô tả từng sản phẩm (giá INR, size, thuộc tính, mô tả).

`scripts/catalog/prepare_fashion_product_images.py` chọn **384 sản phẩm** (12 cho mỗi loại trong 32 loại phổ biến của Quần áo, Giày dép, Phụ kiện), tải ảnh từ CDN Myntra theo `images.csv` của dataset (6 luồng) và file mô tả từ Kaggle tuần tự (API Kaggle giới hạn tải từng file, trả 429 với `Retry-After`; tên file phải mã hóa `/` thành `%2F`), thu nhỏ ảnh còn 750x1000 và chép vào `apps/backend/static/catalog/` (Medusa phục vụ ở `/static/catalog/`, gitignore). Token Kaggle đọc từ `~/.kaggle/access_token`, không in, không vào repo.

Ánh xạ sang bản ghi catalog chung: tên và mô tả gốc tiếng Anh, đặc điểm từ `articleAttributes`, **size thật** từ `styleOptions`; **giá quy đổi** INR sang USD theo tỷ giá cố định 83 INR = 1 USD (`metadata.price_inr`, `price_note`), không phải tỷ giá thị trường; **tồn kho tổng hợp** (3-20 mỗi size, khoảng 1/7 hết hàng) vì trạng thái còn hàng của nguồn là ảnh chụp năm 2019 với phần lớn size đã hết. Danh mục cửa hàng lấy thẳng từ `articleType` (`ARTICLES` trong `taxonomy.ts`); quy tắc từ khóa chỉ dùng cho dữ liệu không có phân loại gốc. Tên được dịch sang tiếng Việt (`catalog:translate --titles-only`, 20 tên mỗi lần, 20 lần gọi, 384/384), mô tả giữ tiếng Anh theo lựa chọn của chủ dự án.

Kết quả: 384 sản phẩm, 1 368 mức tồn kho, 1 473 đoạn trong chỉ mục; 25 danh mục con có sản phẩm; Nam 178, Nữ 161, Unisex 33, Trẻ em 12; giá 1,14-132,47 USD (trung vị 14,45). Trang `/us/store`, `/us/categories/{quan-ao,ao-thun,giay-dep}`, `/us/collections/nu` trả 200 với thanh danh mục, sản phẩm và ảnh `/static/catalog/`; tìm kiếm RAG tiếng Việt ("áo thun nam", "giày thể thao nữ", "ví da nam", "đồng hồ nữ") ra đúng loại. `CATALOG_DATASET=amazon` vẫn dựng lại được catalog Amazon cũ.

### Chỉ ảnh người mặc, bỏ mặt hàng nhạy cảm, gọn danh mục (24/10/2026)

Bộ 384 sản phẩm vẫn trộn ảnh người mặc (quần áo) với ảnh chỉ có sản phẩm (giày, túi, đồng hồ, phụ kiện). Theo yêu cầu của chủ dự án, script giờ chỉ chọn **quần áo người lớn chụp trên người mẫu** (seed `fpi-v2`):

- **Danh sách cho phép** 13 loại có hạn ngạch: Áo thun 25, Áo sơ mi 25, Đầm 25, Áo kiểu (Tops 20, Tunics 10), Áo nỉ 15, Áo khoác 15, Quần jeans 20, Quần dài 20, Quần short 15, Chân váy 15, Kurta 20, Sari 15. Giới tính chỉ Nam, Nữ, Unisex. Không có đồ lót, đồ ngủ, đồ bơi, đồ trẻ em, giày, túi, đồng hồ, trang sức, phụ kiện. Quần thể thao bị loại vì ảnh thường che hết da nên bộ lọc không phân biệt được.
- **Bộ lọc "có người mặc"** (OpenCV, Pillow, NumPy; không gọi model): ảnh có khuôn mặt (Haar frontal face), hoặc với đồ phần dưới thường chụp từ eo xuống: vùng không trắng cao ít nhất 80% khung ảnh **và** da chiếm ít nhất 3% điểm ảnh không trắng (YCbCr). Ngưỡng hiệu chỉnh trên bảng ảnh thu nhỏ: quy tắc da một mình để lọt 2 ảnh trải phẳng (quần short kaki, chân váy jean, màu gần màu da), chiều cao vùng hàng của chúng là 0,30 và 0,47 so với ít nhất 0,945 ở 68 ảnh người mặc, nên thêm điều kiện 80%.
- Mỗi loại lấy gấp 3 hạn ngạch ứng viên (ưu tiên sản phẩm đã có file mô tả), lọc, rồi lấy đủ hạn ngạch. Lượt chạy cuối: 240/240 sản phẩm, 80 ảnh bị loại vì không có người mặc; đã xem toàn bộ 240 ảnh trên bảng thu nhỏ.

Cây danh mục còn **4 nhóm** để agent và người mua dễ chọn: Áo (Áo thun, Áo sơ mi, Áo kiểu, Áo khoác & áo nỉ), Quần (Quần jeans, Quần dài, Quần short), Váy & đầm (Đầm, Chân váy), Trang phục truyền thống (Kurta, Sari).

Kết quả: 240 sản phẩm (Nữ 127, Nam 113), 1 048 size (153 hết hàng, tồn kho tổng hợp), 902 đoạn trong chỉ mục; giá 2,40-108,43 USD (trung vị 15,65). Dịch tên: 135 tên mới, 7 lần gọi (20 tên mỗi lần), 135/135; sổ gọi model 1327/1330. `/us/store` và 4 trang danh mục trả 200, mọi ảnh là ảnh người mặc. Tìm kiếm RAG (không gọi model): "áo sơ mi nam caro", "chân váy đen công sở", "áo khoác nỉ có mũ", "sari" ra đúng loại ở cả 3 kết quả đầu; "quần bò nữ" có 2/3 là quần jeans, đứng đầu là một kurta. `catalog:rag` đọc `CATALOG_FILE`/`CATALOG_TRANSLATIONS` như `catalog:ask`.

## Chạy thử chat trên giao diện (24/10/2026)

Chủ dự án nâng trần lên 1380. Bốn câu hỏi gõ vào `/us/assistant` (Playwright điều khiển trình duyệt, cùng phiên): "tìm áo sơ mi nam kẻ caro size M dưới 30 đô", "dam nu mau den di tiec", "chính sách đổi trả thế nào", "chân váy đen công sở size 28 còn hàng không".

Lần đầu lộ ba lỗi, nguyên nhân đọc từ `ai_turn_execution.failure_code` của database demo và từ câu trả lời thô của model (bọc tạm dịch vụ Python bằng script ngoài repo, không sửa code):

1. **Câu chính sách thất bại `invalid_output`.** Model điền `null` cho mọi khóa của `conditionsUpdate`; bộ chuẩn hóa bỏ các `null` nhưng giữ `maxBudget: null` (ở lượt sản phẩm nghĩa là xóa ngân sách), nên lượt chính sách bị coi là đổi điều kiện và bị từ chối. Sửa ở cả TypeScript (`normalizeCoordinatorOutput`) và Python (`normalize_coordinator_output`): ở lượt `policy` mọi `null` chỉ là chỗ trống; giá trị khác `null` vẫn bị từ chối.
2. **"Đầm đen" không ra sản phẩm.** Coordinator gửi `color: ["đen"]`, dữ liệu nguồn ghi `Black`, kiểm tra điều kiện so khớp đúng nguyên văn nên loại hết. Sửa: khi nạp, màu được ghi bằng tiếng Việt theo bảng cố định `COLORS_VI` trong `plan.ts` (không gọi model; màu ngoài bảng giữ nguyên), và `attributeMatches`/`attribute_matches` cho giá trị chung khớp giá trị cụ thể hơn ("xanh" khớp "xanh navy", không có chiều ngược lại) ở bước kiểm tra điều kiện của cả hai runtime và bộ lọc `MedusaCatalog`.
3. **Khung "Sản phẩm và nguồn hiện tại" trống** dù câu trả lời có sản phẩm. Khung đọc lại sản phẩm qua `MedusaCatalog`, nơi mọi từ tìm kiếm ("công sở") phải xuất hiện nguyên văn trong mô tả tiếng Anh. Sửa: `presentationQuery` (`lib/ai/presentation.ts`) bỏ phép so từ khi bật RAG (lượt hỏi đã khớp theo nghĩa), vẫn kiểm thuộc tính, ngân sách, kênh bán và vùng trên dữ liệu Medusa hiện tại; tắt RAG thì giữ nguyên như cũ.

Sau khi sửa (cùng bốn câu, một phiên): cả bốn lượt `committed` trong 10,7-12,0 giây, mỗi lượt 3 lần gọi model; đầm/chân váy đen, chính sách đổi trả có trích nguồn, chân váy đen size 28 còn hàng; khung sản phẩm hiện đủ 3 thẻ với giá và tồn kho đọc lại. Một lượt chạy trước đó quá hạn 20 giây vì riêng lần gọi Coordinator mất khoảng 11,5 giây (gateway chậm, không phải lỗi code). Sổ gọi model: 1357/1380.

Các lượt held-out vòng 1 đo trên runtime trước các sửa này; protocol đóng băng ghi phiên bản, prompt và dữ liệu, không ghi mã nguồn, nên không đổi.

## Lọc nam/nữ và đầm/chân váy (24/10/2026)

Hai lỗi còn lại của lần chạy thử trước: câu "áo sơ mi nam" có một áo nữ; "đầm đi tiệc" trả cả chân váy. Nguyên nhân đọc từ `ai_conversation.state` của database demo: Coordinator bỏ từ "nam"/"nữ" khỏi `terms` (còn `["áo sơ mi"]`), và RAG chỉ xếp hạng theo nghĩa nên giới tính hay loại hàng không phải điều kiện bắt buộc. Thêm nữa, bản dịch tên gọi cả đầm lẫn chân váy là "Váy", và từ điển khẩu ngữ mở rộng "dam" thành "váy" kể cả khi đó là "đậm" ("xanh đậm").

Sửa, đều tất định, không gọi model, không đổi prompt:

- **Đọc ý người mua** (`rag/intent.ts`, `vi-intent-v1`; bản Python `medusa_ai/intent.py`, cùng bộ ca kiểm thử): giới tính từ "nam/nữ, đàn ông, phụ nữ, con trai, con gái"; "chân váy" là chân váy, "đầm"/"váy liền" là đầm, "váy" đứng một mình là cả hai. Từ có dấu phải khớp đúng ("năm" không phải "nam", "đậm" không phải "đầm"); từ gõ không dấu khớp dạng không dấu, "dam" sau một từ chỉ màu được hiểu là "đậm".
- **Giữ từ của người mua** (`keepShopperWords` / `keep_shopper_words`): sau Coordinator, ở lượt sản phẩm, nếu tin nhắn có giới tính hay đầm/chân váy mà `terms` không còn thì thêm lại; giới tính mới thay giới tính cũ đứng riêng.
- **Lọc cứng khi truy xuất**: `RagCatalog` chuyển ý đọc được thành bộ lọc; `CatalogRetriever` chỉ giữ sản phẩm có `Department` khớp (unisex và sản phẩm không ghi vẫn giữ) và danh mục con khớp, ở cả BM25 lẫn vector (vector lấy rộng 160 đoạn rồi lọc vì Qdrant không lưu hai trường này). `catalog:rag search` dùng cùng bộ lọc.
- **Tên**: khi nạp, sản phẩm nguồn `Dresses` đổi "Váy" thành "Đầm", `Skirts` đổi "Váy" thành "Chân váy" (`kindTitle` trong `load.ts`); 25/25 đầm và 15/15 chân váy giờ đọc đúng loại.
- **Từ điển** `vi-fashion-synonyms-v2`: chỉ mở rộng "dam" khi nó được đọc là đầm.

Kiểm chứng: tìm kiếm không gọi model "áo sơ mi nam kẻ caro" ra 5 áo nam, "đầm nữ màu đen đi tiệc" và bản không dấu ra 5 đầm, "chân váy đen công sở" ra 5 chân váy. Trên giao diện: "tìm áo sơ mi nam kẻ caro size M dưới 30 đô" ra 5 áo sơ mi nam (điều kiện lưu `terms: ["áo sơ mi", "nam", "kẻ caro"]`, 9,1 giây), "dam nu mau den di tiec" ra 5 đầm đen (15,6 giây); một lượt quá hạn 20 giây vì gateway chậm. Sổ gọi model 1378/1380.

## Lọc theo mọi loại hàng và đổi loại giữa chừng (24/10/2026)

Mở rộng `vi-intent-v1` (TS `rag/intent.ts`, Python `intent.py`, cùng ca kiểm thử) từ đầm/chân váy sang cả 11 danh mục con: áo thun (áo phông), áo sơ mi, áo kiểu (tunic, áo hai dây), áo khoác & áo nỉ (hoodie, áo len), quần jeans (quần bò), quần dài (quần tây, quần âu), quần short (quần đùi), kurta, sari. Từ chung ("áo", "quần", "váy") chỉ dùng khi không có từ cụ thể và lọc cả nhóm; "quần áo", "quan tâm", "quan trọng", "liên quan" không phải loại hàng. Khi người mua chỉ nói từ chung, `keepShopperWords` thêm lại đúng từ chung đó, không thêm tên các loại con. Từ đã được thêm lại chỉ khi model đã đưa ra một truy vấn có nội dung; truy vấn sản phẩm rỗng vẫn bị từ chối như trước.

Bộ truy xuất bỏ qua loại hàng mà catalog đang nạp không có (cây danh mục của dữ liệu Amazon khác), nên bộ lọc không làm rỗng kết quả trên catalog khác.

**Đổi loại hàng** (`forNewKind` / `for_new_kind`): ở lượt sản phẩm, nếu tin nhắn nêu loại hàng không trùng loại của lần tìm trước và model không đặt lại điều kiện, các từ khóa cũ (trừ giới tính), thuộc tính mô tả (màu, chất liệu...), danh sách sản phẩm cũ và các phương án thay thế bị bỏ trước khi gộp cập nhật của model; size, ngân sách, số lượng giữ nguyên. Lượt chính sách và lượt hỏi lại không đổi điều kiện. Ví dụ "áo sơ mi nữ đi làm" sau "đầm đen size M": còn `terms: ["áo sơ mi", "nữ"]`, `size: M`, không còn màu đen.

Kiểm chứng không gọi model trên chỉ mục thật: "quần bò nữ" ra 5 quần jeans nữ, "áo xanh đậm" ra áo (không còn đầm), "quần short nam", "áo khoác nam có mũ", "quần tây công sở", "ao phong nam" đều đúng loại. "áo thun nữ" chỉ ra 1 sản phẩm vì catalog chỉ có 1 áo thun nữ (24 áo thun nam): bước chọn dữ liệu chia hạn ngạch theo loại, chưa theo giới tính. Chưa chạy lại trên giao diện vì sổ gọi model còn 2/1380.

## Một trợ lý cho người dùng: nhanh hơn, trả lời giống cửa hàng (24/10/2026)

Chủ dự án chọn tập trung làm tốt **một trợ lý**: cấu hình B2 (Coordinator + Product + Support, không có Advisor) là trợ lý chính thức của demo; B0/B1 giữ làm đối chứng trong báo cáo, Advisor để cho đồ án tốt nghiệp.

**Ít lần gọi model hơn** (`AI_PYTHON_TOOL_SELECTION=server`, chỉ runtime Python phục vụ giao diện; mặc định `model` nên các cấu hình đã đo không đổi): hai lần gọi của Product agent chỉ quyết định "tìm" rồi "báo giá các biến thể vừa tìm", tham số tìm kiếm vốn do máy chủ điền, nên máy chủ tự chạy đúng hai công cụ đó (`product_task_server`, cùng hàm `execute` và cùng kiểm tra kết quả như đường có model; biến thể được báo giá xoay vòng giữa các sản phẩm, tối đa 20). Support tự truy xuất chính sách theo câu hỏi Coordinator đã tách rồi gọi model một lần để trả lời. Lượt sản phẩm: 3 lần gọi còn 1; lượt chính sách: 3 còn 2. `demo-ui.sh` bật chế độ này. Đo trên giao diện: hai lượt sản phẩm, mỗi lượt đúng 1 lần gọi, 9,8-11,4 giây phía máy chủ: thời gian gần như toàn bộ là lần gọi Coordinator qua gateway, nên muốn nhanh hơn nữa cần model hoặc gateway nhanh hơn, hoặc prompt Coordinator ngắn hơn.

**Trả lời giống cửa hàng** (storefront):
- Thẻ sản phẩm có ảnh, link trang sản phẩm, giá thấp nhất, các size (size hết hàng gạch ngang), tổng tiền và tồn kho đọc lại, nút "Thêm vào giỏ" (server action `addToCart` của starter). Backend thêm `handle`, `thumbnail` và nhãn size mỗi biến thể vào dữ liệu trình bày (`displayOf`: chỉ handle dạng slug, ảnh http(s), nhãn ≤ 40 ký tự); storefront kiểm tra lại cùng các điều kiện, sai thì từ chối cả phản hồi.
- Lời trả lời sản phẩm (định dạng cố định do máy chủ dựng) hiện thành danh sách ngắn "tên · giá · size · còn hàng", chi tiết nguồn mở bằng một cú bấm; lịch sử chat vẫn chỉ là văn bản (không link, không ảnh).
- Gợi ý câu hỏi khi bắt đầu, lỗi có lời giải thích tiếng Việt (mã lỗi vẫn hiện nhỏ), bỏ lượt lỗi thì câu hỏi được điền lại vào ô nhập.
- Trang trợ lý dùng chung khung cửa hàng (header, thanh danh mục, giỏ hàng); nút nổi "Hỏi trợ lý" trên mọi trang (trừ trang trợ lý và thanh toán); `?q=` điền sẵn câu hỏi. Chân trang chỉ liệt kê danh mục của cửa hàng (cùng quy tắc `nav_order` với thanh danh mục).

Chưa bấm thử "Thêm vào giỏ" trên giao diện thật vì thẻ chỉ có sau một lượt chat và sổ gọi model đã hết (1380/1380).

**Đánh giá trên catalog thật** (`ai-evals/cases/catalog-ui-fpi-v1.json`, `scripts/catalog/eval-ui.mjs`): 23 lượt (16 câu đơn và 3 hội thoại ngắn) đi qua đúng API công khai của giao diện; mỗi sản phẩm trả về được đọc lại từ Medusa và so với kỳ vọng (loại hàng theo danh mục, nam/nữ theo bộ sưu tập, màu, size, giá, có trích nguồn với câu chính sách); báo cáo tỉ lệ đạt, độ chính xác điều kiện, thời gian p50/p95, số lần gọi model. `--dry-run` không gọi model (đã chạy: kết nối và bộ chấm đạt); `--max-calls` dừng trước khi vượt hạn mức. Ước tính khoảng 25 lần gọi model mỗi lượt đo.

## Làm sâu agent tư vấn sản phẩm: hỏi tiếp, giải thích, gợi ý nới điều kiện (25/10/2026)

Hướng đã thống nhất với chủ dự án: kiến trúc vẫn là multi-agent, đồ án chuyên ngành làm sâu **agent tư vấn sản phẩm** để demo; Support ở mức cơ bản (có trích nguồn), Advisor đã đo và để cho đồ án tốt nghiệp. Nguyên tắc: LLM quyết định ý định, code thực thi và kiểm chứng; mỗi lượt vẫn chỉ một truy vấn tìm kiếm như hợp đồng thuê công cụ (tool lease) của Medusa yêu cầu.

**Hỏi tiếp trên sản phẩm vừa gợi ý** (`followup.py`, `vi-followup-v1`):
- Medusa ghi `shown` vào trạng thái hội thoại sau mỗi câu trả lời có sản phẩm (`lib/ai/shown.ts`): danh sách sản phẩm theo thứ tự trả lời, giá thấp nhất lấy từ báo giá đã xác minh trong tool lease, không lấy từ model; câu trả lời không có sản phẩm (ví dụ hỏi chính sách) giữ nguyên danh sách cũ. Schema hai phía có trường tùy chọn `shown` (tối đa 10).
- Sau Coordinator, ở lượt sản phẩm: "cái thứ 2", "mẫu số 3", "sản phẩm đầu tiên", "cái cuối", "so sánh cái 1 và 3", "cái này" (khi chỉ có 1 sản phẩm) chuyển thành đúng các sản phẩm đó theo id; "rẻ hơn" đặt ngân sách thấp hơn giá rẻ nhất đã hiện (đúng tiền tệ cửa hàng); "bỏ điều kiện màu/size", "bỏ giới hạn giá", "size khác", "màu nào cũng được" bỏ điều kiện tương ứng. Model không biết id sản phẩm đã hiện, nên nếu model hỏi lại cho một câu như vậy thì lượt được chuyển thành lượt sản phẩm.

**Giải thích vì sao gợi ý**: mỗi thẻ có các nhãn "nam · áo sơ mi · màu xanh navy · size M · dưới 30 USD" (`matchesOf`), chỉ những gì dữ liệu Medusa xác nhận: nam/nữ theo bộ sưu tập, loại theo danh mục, màu theo thuộc tính, size theo biến thể còn hàng, ngân sách theo giá đọc lại; storefront kiểm tra lại (tối đa 6 nhãn, mỗi nhãn ≤ 40 ký tự).

**Gợi ý hỏi tiếp**: dưới câu trả lời mới nhất có nút "So sánh cái 1 và 2", "Có mẫu nào rẻ hơn không?", "Cái thứ 1 còn size khác không?"; khi không có sản phẩm khớp: "Bỏ điều kiện màu", "Bỏ giới hạn giá", "Bỏ điều kiện size". Nút chỉ điền câu vào ô nhập. Không tự tìm lại với điều kiện nới trong cùng lượt vì Medusa chỉ cho một truy vấn mỗi lượt (giữ nguyên ràng buộc an toàn này).

Bộ đánh giá `catalog-ui-fpi-v1` thêm 4 hội thoại (8 lượt, tổng 31): chọn đúng sản phẩm thứ 2 với size khác, so sánh 1 và 2, "rẻ hơn" (mọi sản phẩm phải rẻ hơn lần trước), bỏ điều kiện màu sau kết quả rỗng. `--dry-run` đạt. Chưa chạy trên giao diện thật vì sổ gọi model đã hết (1380/1380); ước tính khoảng 35 lần gọi cho cả bộ.

## Hỏi lại khi câu quá chung, tư vấn size theo chiều cao/cân nặng (25/10/2026)

Mục 4-5 của kế hoạch làm sâu agent tư vấn sản phẩm (`shopping_help.py`, runtime Python; không gọi model, không đổi prompt):

- **Hỏi lại** (`vi-clarify-v1`): lượt sản phẩm không nêu loại hàng, nam/nữ, màu, size, ngân sách hay sản phẩm cụ thể, và mọi từ khóa đều là từ chung ("đồ đẹp", "tư vấn", "đồ đi chơi"...) thì trợ lý hỏi: "Bạn muốn tìm đồ cho nam hay nữ, và loại nào: áo, quần, váy & đầm hay trang phục truyền thống? ...". Từ cụ thể ("túi", "đầm", "áo") vẫn tìm như cũ. Giao diện có nút trả lời nhanh "Áo nữ", "Váy & đầm nữ", "Áo nam", "Quần nam".
- **Tư vấn size** (`vi-size-chart-v1`): đọc "cao 1m70 nặng 65kg", "1m6 50kg", "170cm", "nặng 65" (có dấu hay không dấu). Bảng size tham khảo (dáng châu Á): áo/đầm S-XXL theo chiều cao và cân nặng, quần/chân váy theo vòng eo 26-36 theo cân nặng, riêng nam và nữ. Nếu biết nam/nữ và nhóm loại hàng, trợ lý tìm luôn theo size gợi ý và đặt câu tư vấn trước danh sách sản phẩm; nếu chưa biết loại, trợ lý trả lời size gợi ý (cả nam và nữ nếu chưa rõ) và hỏi muốn xem loại nào, kèm nút "Áo nam cao 170 cm nặng 65 kg"... để lượt sau tìm đúng size. Câu tư vấn do máy chủ viết, ghi rõ là bảng tham khảo và có thể chênh tùy dáng sản phẩm.

Bộ đánh giá thêm 3 hội thoại (4 lượt; tổng 35 lượt, 26 hội thoại): hỏi lại với câu chung rồi trả lời "váy & đầm nữ", tư vấn size kèm loại hàng, tư vấn size không kèm loại. `--dry-run` đạt; chạy thật khi nâng trần (khoảng 40 lần gọi).

## Kết quả chạy thật bộ đánh giá (25/10/2026)

Chủ dự án nâng trần lên 1425. `node scripts/catalog/eval-ui.mjs --max-calls 41`: 31/35 lượt đạt, độ chính xác điều kiện 1,00 (115 sản phẩm trong 29 lượt), trung vị 6,6 s, p95 18,5 s, 37 lần gọi model. Chi tiết và giới hạn: báo cáo mục 6.7. Lần chạy đầu thất bại toàn bộ trước khi gọi model vì script đọc sai `session.id` (API trả `{ session: {...} }`), không tốn lượt gọi; đã sửa và thêm `--only <id>` để thử một hội thoại trước.

Sửa sau lần chạy: `clean_category` (giá trị trường danh mục không phải danh mục cửa hàng chuyển thành từ khóa, ví dụ model ghi "nữ" vào danh mục); khi model tự hỏi lại một câu quá chung thì dùng câu hỏi cố định của cửa hàng (kèm nút trả lời nhanh). Chạy lại 4 lượt không đạt: 4/4 đạt. Thêm vào giỏ từ thẻ trong chat: đạt (giỏ hàng có sản phẩm). Sổ gọi model: 1425/1425.

## Hành trình xử lý trên giao diện, tiến trình khi chờ, ưu tiên hàng còn size (25/10/2026)

Hai việc ưu tiên sau khi rà dự án (giá trị bảo vệ cao, không tốn lượt gọi model):

- **"Hành trình xử lý lượt vừa rồi"**: dưới cuộc trò chuyện hiện từng bước của lượt: Coordinator (LLM, tím), các luật đã áp dụng (giữ nam/nữ, đổi loại, hỏi tiếp, tư vấn size, hỏi lại, sửa danh mục), phân luồng, Product gọi `catalog_search` và `commerce_quote`, Compose chọn sản phẩm, Medusa kiểm chứng; kèm thời gian từng bước và tổng số lần gọi LLM/công cụ. Dữ liệu là trường `steps` của kết quả lượt: Python dựng từ trace nội bộ (`graph.py` `steps_of`), chỉ gồm từ vựng cố định và mili giây nguyên (không có văn bản của model; Python và Medusa băm giống nhau cho receipt chế độ native); Medusa kiểm tra bằng `StepSchema`, thêm bước "medusa / kiểm chứng", lưu cùng lượt và trả qua API công khai; storefront kiểm tra lại (`projectSteps`). Lượt cũ không có `steps` vẫn hiển thị bình thường.
- **Tiến trình khi chờ**: ba giai đoạn "Hiểu yêu cầu → Tìm sản phẩm → Kiểm tra giá, tồn kho" và số giây đã chờ. Máy chủ chưa gửi tiến trình thật (không streaming), nên giai đoạn được ước lượng theo thời gian và giao diện ghi rõ "ước lượng".
- **Sản phẩm còn size lên trước** (chỉ chế độ `server` của demo): sau báo giá, sản phẩm có size còn hàng đứng trước, size còn hàng đứng trước trong cùng sản phẩm (`in_stock_first`); không bỏ sản phẩm nào. Các cấu hình đã đo (chế độ `model`) không đổi.

Chưa xem bảng hành trình trên giao diện thật vì sổ gọi model đã hết (1425/1425); đã kiểm bằng test ở cả ba phần (Python, Medusa, storefront).

## Ca kiểm thử dùng chung hai runtime, Việt hóa đường mua hàng (25/10/2026)

- **Ca dùng chung** `ai-evals/cases/vi-intent-parity-v1.json`: các ca của `readIntent`, `keepShopperWords`, `forNewKind`; cả `intent.ts` (Jest `intent-parity.unit.spec.ts`) và `intent.py` (pytest `test_intent_parity.py`) phải đạt mọi ca, CI chạy cả hai nên hai bản không lệch được. Khi viết ca đã lộ một lỗi: "chân váy jean", "áo khoác jean" bị đọc thêm là quần jeans. Sửa ở cả hai runtime: "jean(s)", "short(s)" đứng một mình chỉ là loại hàng khi câu không nêu loại khác ("jeans nam" vẫn là quần jeans).
- **Việt hóa đường mua hàng** của storefront mẫu: header ("Danh mục", "Tài khoản", "Giỏ hàng (n)"), menu bên (thêm "Trợ lý AI"), trang cửa hàng ("Tất cả sản phẩm", sắp xếp, "Bộ lọc", "Màu"), trang sản phẩm ("Chọn size", "Từ ...", "Thêm vào giỏ", "Hết hàng", "Thông tin sản phẩm", "Sản phẩm liên quan"), giỏ hàng ("Tóm tắt đơn hàng", "Tạm tính", "Phí giao hàng", "Thuế", "Tổng cộng", "Thanh toán"), chân trang. Thẻ "Giao hàng & đổi trả" nay ghi đúng chính sách demo mà trợ lý trích dẫn (giao 3-5 ngày, đổi trả 14 ngày khi chưa dùng và còn nhãn, hoàn tiền 5 ngày làm việc) thay cho câu mẫu "no questions asked" mâu thuẫn với chính sách. Mô tả sản phẩm vẫn tiếng Anh theo lựa chọn chỉ dịch tên. Trang thanh toán và tài khoản chưa Việt hóa.
- **"Hỏi trợ lý về sản phẩm này"** trên trang sản phẩm: mở trợ lý với câu hỏi về size của mẫu đó đã điền sẵn (`?q=`), khách vẫn tự bấm Gửi.

## Giao diện trực quan hơn: trang chủ, chat gõ ngay, thẻ dưới câu trả lời (25/10/2026)

Mục 1-6 đã thống nhất với chủ dự án (giữ tên MEDUSA STORE; không cần gọi model):

1. **Trang chủ như cửa hàng**: banner tiếng Việt (giới thiệu trợ lý AI, nút "Mua sắm ngay"/"Hỏi trợ lý", ba câu hỏi mẫu mở thẳng trợ lý), 4 ô danh mục lấy ảnh một sản phẩm thật của danh mục đó, dải sản phẩm theo bộ sưu tập còn 6 sản phẩm, bỏ dải rỗng, "Xem tất cả".
2. **Chat gõ ngay**: ô nhập hiện từ đầu; câu đầu tiên tự tạo phiên rồi gửi (nút "Bắt đầu trò chuyện" vẫn còn); gợi ý câu hỏi hiện cả khi chưa có phiên.
3. **Thẻ sản phẩm ngay dưới cuộc trò chuyện** (trước các thông báo), "Hành trình xử lý" đặt sau và thu gọn mặc định; tự cuộn tới câu trả lời mới.
4. **Khách chưa đăng nhập** thấy một dòng "Đăng nhập để quản lý sở thích..." thay cho ô sở thích; khung chat dùng toàn bộ chiều rộng.
5. **Header trên điện thoại**: biểu tượng trợ lý và túi hàng có số lượng thay cho chữ (không còn xuống dòng); dùng biểu tượng `ChatBubble`, `ShoppingBag` của `@medusajs/icons` (bỏ file biểu tượng tự viết ở lượt trước).
6. **Việt hóa nốt**: giỏ hàng trống, chân trang (cột "Hỗ trợ" thay cột Medusa/GitHub/Documentation, ẩn bộ sưu tập không có sản phẩm, dòng bản quyền).

Lỗi lộ ra khi thử luồng "gõ ngay" (không tốn lượt gọi model):
- **Tiến trình Medusa mồ côi**: một `medusa develop` của demo từ 23/10 (cha là launchd) không bị `demo-ui.sh down` dừng; mỗi lần đổi mã nó khởi động lại server, chiếm cổng 9000 với token cũ, nên mọi lượt chat bị Python từ chối `auth`. Sửa tận gốc trong `demo-ui.sh`: ba dịch vụ mang biến `CATALOG_DEMO_UI=<repo>`; `down` và `up` dừng mọi tiến trình mang biến đó hoặc trỏ tới database `medusa_catalog_demo`, cùng tiến trình cha là công cụ dev; dev server riêng của chủ dự án không bị đụng.
- **Mã lỗi bị nuốt**: storefront chỉ cho qua một danh sách mã cố định nên `budget_exceeded`, `rate_limit`... thành `UI_UPSTREAM` và lời giải thích tiếng Việt không hiện. Nay danh sách lấy từ chính bảng lời nhắn (`lib/ai-ui/error-text.ts`, chuyển từ `modules/chat/components/ui-error.ts`).

Kiểm chứng: ảnh chụp trang chủ, trang trợ lý (máy tính, điện thoại), giỏ hàng; gửi câu đầu tiên khi chưa có phiên tạo phiên tự động, giữ câu hỏi, hiện "Trợ lý đã dùng hết lượt xử lý được phép lúc này..." (sổ đang ở trần), không tốn lượt gọi.

## Hỏi về đúng sản phẩm đang xem (25/10/2026)

Chủ dự án thử "Hỏi trợ lý về sản phẩm này" và thấy câu trả lời sai ý: câu điền sẵn khó hiểu ("Mình cao bao nhiêu thì mặc size nào hợp?"), trợ lý không biết đang hỏi sản phẩm nào (chỉ có chữ; model bỏ tên thương hiệu) nên trả 5 áo sơ mi khác nhau, và mỗi dòng ghi "size: chưa có dữ liệu" dù sản phẩm có nhiều size.

Sửa tận gốc:
- **Sản phẩm đi theo mã, Medusa kiểm chứng**: nút trên trang sản phẩm mở `/assistant?product=<id>&q=Mẫu này còn size nào?`; trang trợ lý đọc tên từ cửa hàng (không lấy chữ từ URL) và hiện "Đang hỏi về: ..."; lượt đầu gửi kèm `focusProductId` (giữ trong lượt chờ để thử lại đúng nguyên yêu cầu). Medusa kiểm tra sản phẩm đã đăng trong kênh bán của phiên, báo giá bằng dữ liệu của mình rồi đặt nó làm sản phẩm `shown` duy nhất trong trạng thái gửi sang Python (context digest bao gồm nó nên thử lại với sản phẩm khác sẽ bị từ chối).
- **"Mẫu này" trỏ đúng sản phẩm**: luật hỏi tiếp đọc "mẫu này/cái này" khi chỉ có một sản phẩm `shown`; với câu đầu của phiên mới (chưa có điều kiện, model hỏi lại "sản phẩm nào?") máy chủ bắt đầu từ truy vấn rỗng rồi đọc đúng sản phẩm đó theo mã.
- **Câu hỏi size không có số đo**: thêm câu "Bạn cho mình chiều cao và cân nặng (ví dụ: cao 1m60 nặng 50kg), mình gợi ý size hợp nhé." trước câu trả lời; thẻ sản phẩm hiện đủ các size còn hàng.
- **Không còn "size: chưa có dữ liệu" gây hiểu lầm**: dòng thuộc tính chỉ liệt kê thuộc tính có giá trị hoặc thuộc tính khách đã yêu cầu.

Kiểm chứng trên giao diện thật: từ trang "Flying Machine Áo Sơ Mi Nữ HS Xanh Dương" bấm nút rồi Gửi: trả đúng 1 sản phẩm đó, thẻ có S/M/L/XL/XXL/XS, kèm câu mời cho chiều cao cân nặng; 1 lần gọi model.

## Size không mang sang loại khác, nhớ số đo (25/10/2026)

Chủ dự án thử: "áo sơ mi nam ... size M" → "váy hoa" → "tư vấn cho tôi đồ đẹp" → "tôi cao 1m6 nặng 50kg mặc size gì" (gợi ý quần size 28) → "quần nam", và nhận về quần short, quần lửng **size M**. Hai nguyên nhân:
- Khi đổi loại hàng, size cũ vẫn được giữ: size M của áo sơ mi lọc cả váy và quần. Dữ liệu thật trộn nhiều hệ size ngay trong một loại (quần short, chân váy có cả S/M/L lẫn 26-38; áo sơ mi có cả chữ lẫn cỡ cổ 36-44), nên bảng "loại → hệ size" không đúng; quy tắc đơn giản hơn và đúng là size thuộc về loại hàng đã chọn nó: đổi sang loại khác thì bỏ size (vẫn giữ ngân sách, số lượng, nam/nữ). Sửa ở cả hai runtime và ca dùng chung `vi-intent-parity-v1`.
- Trợ lý quên số đo vừa cho. `size_advice` nay nhớ số đo trong 3 tin nhắn gần nhất của khách (lịch sử do Medusa gửi), chỉ dùng để tìm theo size gợi ý khi đã biết nam/nữ và loại hàng (không lặp lại lời tư vấn chung).
- Lời tư vấn size cho nam không còn nhắc đầm, chân váy.

Kiểm chứng trên giao diện (chạy lại đúng 5 câu của chủ dự án, 5 lần gọi): "váy hoa" không còn bị lọc size M; "quần nam" mở đầu bằng "Với cao 160 cm và nặng 50 kg..." và trả quần nam size 28 (điều kiện lưu `size: ["28"]`).

## Mẫu tương tự, phối đồ cơ bản, bảng so sánh (25/10/2026)

Tiếp tục làm sâu agent tư vấn sản phẩm (`vi-related-v1` trong `followup.py`, không gọi thêm model):
- Medusa ghi thêm vào mỗi sản phẩm `shown` loại hàng (danh mục con), nam/nữ (bộ sưu tập) và màu tiếng Việt, đọc từ dữ liệu của mình (`shownTraits`, `traitsOf`); trường vắng thì bỏ hẳn để hai phía băm giống nhau.
- **Mẫu tương tự** ("có mẫu nào tương tự cái 1 không", "giống cái thứ 2"): tìm cùng loại, cùng nam/nữ, màu chỉ dùng để xếp hạng; bỏ chính mẫu gốc (`CoordinatorPlan.exclude`, chế độ `server` lọc trước khi báo giá).
- **Phối đồ cơ bản** ("áo này mặc với quần gì", "phối đồ với cái 1"): áo đi với quần (nữ: quần hoặc chân váy), quần/chân váy đi với áo, đầm đi với áo khoác; sari không có luật. Đây là bước đệm nhẹ cho agent Advisor của đồ án tốt nghiệp.
- Giao diện: nút "Mẫu tương tự cái 1", "Phối đồ với cái 1"; bảng so sánh (giá từ, size còn hàng, khớp yêu cầu) phía trên thẻ khi câu trả lời là so sánh; "Hành trình xử lý" có nhãn cho hai luật mới.

Đánh giá: 5 hội thoại mới trong `catalog-ui-fpi-v1` (size không mang sang, nhớ số đo, hỏi từ trang sản phẩm, mẫu tương tự, phối đồ), 9/9 đạt trên giao diện thật (9 lần gọi; báo cáo mục 6.7).

## Thanh toán chạy được trên catalog demo, Việt hóa trang thanh toán (26/10/2026)

Kiểm qua Store API: giỏ hàng ở region "Demo US" có **0 phương thức giao hàng và 0 nhà cung cấp thanh toán**, nên trang thanh toán dừng ở bước giao hàng. Nguyên nhân: seed của starter chỉ cấu hình giao hàng cho region Europe và shipping profile mặc định, còn script nạp catalog tạo region, kho và shipping profile riêng mà không gắn giao hàng hay thanh toán.

- `src/lib/catalog/checkout.ts` (`setupDemoCheckout`, idempotent): gắn nhà cung cấp `manual_manual` vào kho của catalog, tạo vùng giao hàng cho quốc gia của region với hai phương thức "Giao hàng tiêu chuẩn" (5 USD, 3-5 ngày) và "Giao hàng nhanh" (12 USD, 24 giờ), bật `pp_system_default` cho region. Script nạp gọi hàm này cho lần dựng mới; catalog đã nạp dùng `CATALOG_OWNER=catalogdemo1 medusa exec ./src/scripts/catalog-checkout.ts` (cùng guard với script nạp; chạy lần hai không đổi gì).
- Kiểm qua Store API sau khi chạy: hai phương thức giao hàng, phiên thanh toán, hoàn tất giỏ tạo đơn hàng (một đơn thử trong DB demo).
- Trang thanh toán và trang xác nhận đơn hàng được Việt hóa (nhãn, nút, phương thức thanh toán). Sau đó Việt hóa nốt trang tài khoản (đăng nhập, đăng ký, hồ sơ, địa chỉ, tổng quan), lịch sử và chi tiết đơn, chuyển đơn, xác minh email, cùng các thông báo cố định trả về form (`lib/data/customer.ts`, `orders.ts`); ngày hiển thị theo `vi-VN`, thuật ngữ khớp trang thanh toán. Còn tiếng Anh: thông báo lỗi do backend hoặc Stripe trả nguyên văn (ví dụ đăng nhập sai), muốn dịch phải ánh xạ mã lỗi.
- Trang `/collections/<handle>` của bộ sưu tập rỗng ("Trẻ em", "Unisex") trả 404, khớp với chân trang và trang chủ (vốn đã ẩn bộ sưu tập rỗng) và với câu trả lời "cửa hàng chưa bán đồ trẻ em".

## Đường nhanh không gọi LLM cho câu hỏi đầu rõ ràng (26/10/2026)

Lỗi chính khi chạy thật là gateway chậm (p95 18,5 s, vài lượt quá hạn 20 s), trong khi nhiều câu hỏi đầu ("áo sơ mi nam size M dưới 30 đô") luật đã đọc được trọn. `fastpath.py` (`vi-fastpath-v1`) lập kế hoạch cho những câu đó **không cần Coordinator LLM**:
- **Bảo thủ**: chỉ khi chưa có điều kiện và chưa hiện sản phẩm nào (câu hỏi đầu), và **mọi từ** trong câu đều được nhận ra: đúng một loại hàng, nam/nữ (kể cả "cho bố", "bạn gái"), một màu có dấu ("do" có thể là đỏ hay đó), "size M"/"size 32", ngân sách USD có đơn vị ("dưới 30 đô", "không quá 25 usd") hoặc bằng đồng, họa tiết, tay áo, dịp, "rẻ nhất", và từ đệm ("tìm", "cho", "mình", "có ... không"). Một từ lạ, một con số không phải size/ngân sách (số lượng), hai loại, hai màu, phủ định ("không" ở giữa câu), số đo cơ thể, câu nối tiếp: model lập kế hoạch như cũ.
- Đầu ra là đúng thứ model lẽ ra trả (nhánh product, từ loại hàng và nam/nữ, màu, size, ngân sách); mọi luật phía sau (đặc tính, quy đổi VND, "rẻ nhất", hỏi lại...) chạy nguyên. Chỉ bật ở chế độ demo `AI_PYTHON_TOOL_SELECTION=server`; các cấu hình đo của protocol không đổi. "Hành trình xử lý" hiện bước "luật đọc trọn câu hỏi: không cần gọi LLM".

Đánh giá: offline, 27/37 câu mở đầu của `catalog-ui-fpi-v1` đi đường nhanh và cả 27 cho điều kiện khớp kỳ vọng; 27/47 câu thật của người dùng trong DB demo đi đường nhanh. Chạy thật trên giao diện 15 hội thoại một lượt đi đường nhanh: 15/15 đạt, 67 sản phẩm, độ chính xác điều kiện 1,00, trung vị 0,17 s (trước đây khoảng 6,6 s), 0 lần gọi model (ledger giữ 1453) (`ai-evals/runs/catalog-ui-fpi-v1-20261026-fastpath/summary.json`).

**v2, câu nối tiếp** (`vi-fastpath-v2`): khi đã có điều kiện hoặc đã hiện sản phẩm, đường nhanh nhận thêm từ của các luật nối tiếp ("cái thứ 2", "so sánh cái 1 và 3", "rẻ hơn", "bỏ điều kiện màu", "màu nào cũng được", "tương tự", "phối đồ với", "thế còn ... thì sao"); số chỉ được đọc khi trỏ đúng sản phẩm đã hiện. Câu có loại hàng mới bỏ bộ lọc của loại cũ như `for_new_kind` (giữ nam/nữ); câu đổi nam/nữ đổi từ trong `terms`; màu, size, ngân sách gộp vào điều kiện cũ như prompt yêu cầu model. Điều kiện nhiều loại (`alternatives`), "màu khác", từ lạ: vẫn qua model. Chạy thật 11 hội thoại nhiều lượt (23 lượt: đổi màu, đổi nam/nữ, đổi loại, cái thứ 2, so sánh, rẻ hơn, bỏ điều kiện màu/họa tiết, tương tự, phối đồ): 23/23 đạt, 93 sản phẩm, trung vị 0,16 s, 0 lần gọi model. Cộng lại, 38/52 lượt của `catalog-ui-fpi-v1` chạy không cần model; 14 lượt còn lại (chính sách, câu chung chung, số đo, hỏi từ trang sản phẩm, gõ sai, màu không dấu, từ lạ) vẫn qua model.

**v3** (`vi-fastpath-v3`): màu không dấu chỉ khi đứng ngay sau "màu" ("mau den" là đen; "do" đứng một mình vẫn qua model); một chữ cái gõ lặp ở từ loại hàng ("thunn", "jeanss", "aoo"; chỉ kiểu lỗi này, sửa rộng hơn biến "khong" thành "phong"); "có mũ" thành từ tìm (từ điển RAG đọc là hoodie); số đo cơ thể và câu hỏi size đi thẳng vào luật tư vấn size; câu đầu quá chung được hỏi lại ngay; câu **chỉ** về chính sách (đổi trả, hoàn tiền, bảo hành, giao hàng, phí ship, thanh toán) được chuyển thẳng sang Support với câu của khách làm truy vấn, Support vẫn trả lời bằng model có trích nguồn (2 lần gọi còn 1); câu chính sách kèm sản phẩm vẫn qua model. Chạy thật 9 hội thoại (11 lượt): 11/11 đạt, 0 lần gọi model. Tổng cộng 49/52 lượt của `catalog-ui-fpi-v1` chạy không cần model; 3 lượt chính sách chưa chạy thật (giữ 2 lần gọi còn lại dưới trần).

**v4, câu gõ không dấu** (`vi-fastpath-v4`, `vi-unaccented-v1`, 26/10/2026): nhiều khách gõ không dấu ("chan vay den cong so", "tim ao so mi nam duoi 30 do"), trong khi v1-v3 chỉ đọc không dấu ở từ loại hàng, nam/nữ và màu sau "màu". Nay khi **cả câu** không có dấu: từ đệm được đọc không dấu, trừ "tim" sau từ đầu tiên (tím), "nhung" (vải nhung), "hay" (hoặc); ngân sách "duoi 30 do", "toi da 25 do la", "duoi 500k"; màu đứng ngay sau loại hàng hoặc nam/nữ ("chan vay den", "ao tim nu"), trừ "do" (đỏ hay đó) và "hong" cuối câu ("hông"); luật ngoài phạm vi đọc "giay the thao nam", "tui xach nu", "ao cho be trai", trừ các từ có nghĩa khác (dep: đẹp, nhan: nhận, bot, non, bop). Câu có dấu không đổi. Sửa kèm một lỗi cũ ở câu nối tiếp: "mau" bị luật hỏi tiếp đọc là "mẫu" nên "con mau den khong" đi qua model, còn "con mau do khong" bị đọc là "còn mẫu đó không" (giữ nguyên điều kiện, lặng lẽ sai nếu khách hỏi màu đỏ); nay "mau den" đọc được, "mau do" ở câu nối tiếp chuyển cho model. Đánh giá offline (không gọi model): 37 câu mở đầu của `catalog-ui-fpi-v1` bỏ dấu toàn bộ, số câu không cần LLM (đường nhanh hoặc ngoài phạm vi) từ 25 lên 34; 33 câu cho đúng kế hoạch như bản có dấu (test `test_v4_first_turns_of_the_ui_eval_read_the_same_without_accents`), "đầm đỏ dưới 10 đô" bỏ dấu vẫn qua model. Sửa thêm: ở câu nối tiếp, "so" của "ao so mi" bị đọc là "số" (luật hỏi tiếp đọc trước loại hàng); nay loại hàng nhiều chữ được đọc trước. So đầu ra cũ và mới trên 52 câu đã biết (bộ đánh giá và tin nhắn thật trong DB demo, ở vị trí câu đầu và câu nối tiếp): hai thay đổi, đều đúng ý định ("dam nu mau den di tiec", "ao so mi nu size S" ở câu nối tiếp nay không cần model). Chạy thật bộ `catalog-ui-fpi-unaccented-v1` (45 lượt, các hội thoại của bộ đánh giá viết không dấu) với `CATALOG_NO_MODEL=1 scripts/catalog/demo-ui.sh up` (trần gọi model bằng số dòng của sổ, lượt cần model sẽ lỗi thay vì tốn lần gọi; không đổi `.env.gateway`): 45/45 đạt, độ chính xác điều kiện 1,00, trung vị 0,14 s, 0 lần gọi model (`ai-evals/runs/catalog-ui-fpi-unaccented-v1-20261026/summary.json`). Lệnh: `node scripts/catalog/eval-ui.mjs --cases ai-evals/cases/catalog-ui-fpi-unaccented-v1.json --max-calls 6`.

## Video dự phòng cho buổi bảo vệ, hai lỗi tìm được khi ghi (26/10/2026)

`scripts/catalog/demo-video.mjs` điều khiển giao diện thật theo [kịch bản demo](../demo/script.md) bằng Playwright (Chrome có sẵn trên máy; một lần `pnpm --dir apps/storefront exec playwright install ffmpeg`): gõ từng câu vào chat, mở "Hành trình xử lý" sau mỗi câu trả lời, thêm vào giỏ và đặt một đơn thử; phụ đề ở cuối màn hình nói mỗi bước chỉ ra điều gì. Mặc định chỉ các câu luật trả lời được (0 lần gọi model); `--with-model` thêm câu 4 và 7 (khoảng 2 lần gọi). Video ở `data/catalog/demo-video/` (webm, và mp4 khi có ffmpeg; git-ignored). Mỗi lần chạy tạo một đơn thử trong DB demo.

Khi ghi video tìm được hai lỗi mà bộ đánh giá chưa bắt:
1. **Hỏi từ trang sản phẩm giữa hội thoại**: Medusa đặt sản phẩm đang xem làm sản phẩm "vừa hiện" nhưng giữ điều kiện của lượt tìm trước (ví dụ màu xanh, size M), nên lượt tìm theo id sản phẩm bị các điều kiện đó lọc mất chính sản phẩm khách hỏi ("Chưa có đủ bằng chứng..."). Bộ đánh giá chỉ có câu hỏi từ trang sản phẩm ở đầu hội thoại. Sửa trong `ai-python-turn.ts` (`focusedState`): bỏ điều kiện cũ (`conditions: null`), giữ lịch sử. Thêm ca `product-page-focus-after-search` vào `catalog-ui-fpi-v1` (55 lượt). Chạy lại trọn bộ với model bị khóa: 53/55, hai lượt còn lại là chính sách cần model.
2. **Trang thanh toán không có phương thức thanh toán** trên máy đã chạy storefront trước ngày 26/10: storefront giữ phản hồi Medusa trong cache fetch của Next (`force-cache`, không hết hạn) qua các lần khởi động, nên danh sách "không có nhà cung cấp thanh toán" từ trước khi chạy `catalog-checkout.ts` vẫn được dùng. Lần kiểm ở mục thanh toán đi qua Store API nên không thấy. Sửa: `demo-ui.sh up` xóa `apps/storefront/.next/cache/fetch-cache` trước khi chạy storefront.

## Giá kèm VND quy đổi (26/10/2026)

Cửa hàng tính giá bằng USD (giá nguồn INR quy đổi), trong khi khách Việt nghĩ bằng đồng. Giá hiển thị nay kèm số tiền quy đổi gần đúng, cùng tỷ giá demo 25.000 đ/USD mà trợ lý nêu khi quy đổi ngân sách (`vi-budget-vnd-v1`), làm tròn đến 1.000 đ: thẻ sản phẩm ở danh mục ("$9.63 ≈ 241.000 đ"), trang sản phẩm, thẻ và danh sách trong câu trả lời của trợ lý ("9.63 USD (≈ 241.000 đ)"), tổng giỏ hàng và trang thanh toán (kèm câu "Quy đổi tham khảo theo tỷ giá demo 25.000 đ/USD; thanh toán bằng USD."). Một hàm duy nhất `src/lib/util/vnd.ts` (`approxVnd`), có test. Không đổi tiền tệ của region hay dữ liệu Medusa: giá, báo giá, kiểm chứng và thanh toán vẫn bằng USD; số VND chỉ để tham khảo và không phải tỷ giá thị trường.

## So sánh nhanh, câu trả lời rỗng nói rõ điều kiện (26/10/2026)

Hai việc ở bước soạn câu trả lời của đường demo (`compose_node`, `compare.py`, không gọi model):
- **So sánh nhanh** (`vi-compare-v1`): khi khách so sánh 2-3 sản phẩm đã hiện ("so sánh cái 1 và 2"), câu trả lời mở đầu bằng một đoạn chỉ dựng từ dữ kiện Medusa đã cấp: chênh giá giữa các lựa chọn đã báo giá, lựa chọn chưa xác nhận đủ hàng, thuộc tính khác nhau (màu, họa tiết, tay áo, chất liệu, dịp; giá trị thiếu ghi "chưa có dữ liệu") và giống nhau. Không có đủ giá thì không so giá; không có gì để nói thì không thêm đoạn. Trước đây so sánh chỉ là hai thẻ đặt cạnh nhau.
- **Câu trả lời rỗng**: khi không có sản phẩm nào, câu trả lời mở đầu bằng "Đang tìm: áo sơ mi nữ; màu đỏ; size M; dưới 10 USD." và storefront chỉ hiện nút bỏ đúng các điều kiện đó (màu, size, họa tiết, tay áo, giá), thay cho ba nút cố định; cả khi tìm không ra gì (trước đây trường hợp này không có nút).
- Storefront nhận nhiều đoạn dẫn trước danh sách (quy đổi tiền, so sánh nhanh); "Hành trình xử lý" có nhãn cho `traits` và `compare`.

## Họa tiết, tay áo, chất liệu, dịp mặc (26/10/2026)

Dữ liệu nguồn (Fashion Product Images) có sẵn các đặc tính dạng "Pattern: Checked", "Sleeve Length: Long Sleeves", "Fabric: Cotton", "Usage: Formal" nhưng agent chưa dùng. Nay (`vi-traits-v1`, không gọi model):
- **Catalog**: `lib/catalog/traits.ts` đọc các đặc tính đó thành từ tiếng Việt (họa tiết: trơn, in họa tiết, in hoa, kẻ caro, kẻ sọc; tay áo: tay dài, tay ngắn, tay lửng, sát nách; chất liệu; dịp: thường ngày, công sở, dự tiệc, thể thao, truyền thống), ghi vào `metadata.ai_attributes` (`pattern`, `sleeve`, `material`, `usage`) và vào đoạn summary (`product-chunker-v2`). Giá trị nguồn không có trong bảng thì bỏ, không đoán. Catalog đã nạp được cập nhật tại chỗ bằng `medusa exec ./src/scripts/catalog-attributes.ts` (cùng guard với script import; id, publishable key giữ nguyên), rồi `pnpm run catalog:rag -- index` (thế hệ mới, đổi alias nguyên tử). Từ điển `vi-fashion-synonyms-v3`: "đi làm, văn phòng" → công sở, "đi tiệc" → dự tiệc, "đi tập, tập gym, chạy bộ" → thể thao.
- **Agent** (`shopping_help.py`): "kẻ caro", "sọc", "trơn", "váy hoa", "họa tiết", "tay dài", "cộc tay", "sát nách" thành điều kiện lọc; "tím hoa cà" là màu, không phải hoa. Dịp mặc chỉ là từ tìm (gần như mọi sản phẩm là "thường ngày", lọc cứng sẽ còn quá ít). "Bỏ điều kiện họa tiết", "tay nào cũng được" bỏ điều kiện tương ứng. Test Python kiểm các giá trị lọc đúng là giá trị `traits.ts` ghi ra.
- **RagCatalog**: màu, họa tiết, tay áo... được kiểm như bước chọn (giá trị đã biết phải khớp, chưa biết thì giữ) **trước** khi cắt theo `limit`; trước đây cắt còn 5 rồi mới loại, nên câu trả lời có lúc ít thẻ hơn. Sản phẩm đúng dịp khách nêu được xếp trước.
- **Thẻ**: nhãn "vì sao hợp" thêm họa tiết, tay áo và "dịp công sở/dự tiệc/thể thao" khi dữ liệu xác nhận.

Đo (không gọi model, `pnpm run catalog:rag -- traits [--no-filter]`, bộ `ai-evals/cases/catalog-traits-v1.json`, 12 câu): tỷ lệ top-10 truy xuất đúng đặc tính 0,247 → 0,306; tỷ lệ thẻ hiển thị đúng đặc tính 0,433 → 0,633, đạt 35/38 so với mức tối đa catalog cho phép (bằng chứng `ai-evals/runs/catalog-traits-v1-20261026/summary.json`). Dịp mặc bị giới hạn bởi dữ liệu: catalog chỉ có 1 áo sơ mi nữ công sở, 1 đầm dự tiệc, không có áo thun nam thể thao. Bộ giao diện `catalog-ui-fpi-v1` thêm 3 hội thoại (5 lượt, kiểm `traits`), chưa chạy (cần nâng trần).

## Ngoài phạm vi, ngân sách bằng đồng, "rẻ nhất" (25/10/2026)

Ba luật mới trong `shopping_help.py`, không gọi thêm model:
- **Ngoài phạm vi** (`vi-scope-v1`, `out_of_scope`): catalog chỉ có quần áo người lớn, nên câu hỏi về giày dép, túi ví, phụ kiện, trang sức, đồ lót/đồ ngủ/đồ bơi, đồ trẻ em được trả lời ngay bằng phạm vi cửa hàng, trước Coordinator (0 lần gọi model), giữ nguyên điều kiện cũ. So khớp có dấu, để "do dep" (đồ đẹp) không thành "dép", "nhan hang" không thành "nhẫn". Câu nêu cả loại cửa hàng bán ("quần jeans và giày") vẫn tìm như thường; đồ lót và đồ trẻ em thì luôn ngoài phạm vi ("áo cho bé trai").
- **Ngân sách bằng đồng** (`vi-budget-vnd-v1`): "dưới 500k", "không quá 1,5 triệu", "tối đa 300.000đ" với cửa hàng tính USD được quy đổi theo tỷ giá demo cố định 25.000 đ/USD và câu trả lời mở đầu bằng dòng quy đổi; trước đây trợ lý hỏi lại "chưa có dữ liệu tỷ giá". Ngân sách VND do model tự ghi cũng được quy đổi. Khi model hỏi lại đơn vị tiền và bỏ điều kiện (gặp khi chạy thật), loại hàng và nam/nữ khách đã nêu được giữ để tìm. Câu hỏi lại do luật của server đặt (câu quá chung, tư vấn size) không bị thay. Cửa hàng tính bằng VND giữ nguyên ngân sách model đọc.
- **"Rẻ nhất"**: `CoordinatorPlan.sort = "price"`; chế độ `server` xếp sản phẩm theo giá thấp nhất đã báo giá (sản phẩm còn hàng vẫn đứng trước), và câu trả lời ghi rõ chỉ xếp trong các mẫu phù hợp nhất (không phải rẻ nhất toàn cửa hàng).
- Ý định: "chồng, bố, bạn trai, anh trai, em trai, ông xã" là nam; "vợ, mẹ, bạn gái, chị gái, em gái, bà xã" là nữ (so khớp có dấu, cả `intent.ts` và `intent.py`, ca dùng chung `vi-intent-parity-v1`).
- Giao diện: nút gợi ý (Áo nữ, Váy & đầm nữ, Áo nam, Quần nam) cho câu "chưa bán"; nút nới điều kiện vẫn hiện khi trước câu "không tìm thấy" có dòng quy đổi; "Hành trình xử lý" có nhãn cho ba luật.

Đánh giá: 3 hội thoại mới trong `catalog-ui-fpi-v1` (bộ chấm thêm `notSold`, `sortedByPrice`), 3/3 đạt (báo cáo mục 6.7).

## Phân loại như cửa hàng (23/10/2026)

`src/lib/catalog/taxonomy.ts` xếp 600 sản phẩm vào cây danh mục Medusa theo loại sản phẩm, bằng quy tắc từ khóa có thứ tự trên tên tiếng Anh (không gọi model): Quần áo (Áo, Quần, Váy & đầm, Đồ ngủ & đồ lót, Đồ bơi), Giày dép (Giày thể thao, Bốt, Sandal & dép, Giày cao gót, Giày khác), Túi & ví (Ví, Balo, Túi tote, Túi xách & túi đeo), Đồng hồ, Trang sức (Nhẫn, Ghim & trâm cài, Bông tai, Vòng tay, Dây chuyền), Phụ kiện (Kính mát, Cà vạt, Găng tay, Thắt lưng, Khăn, Mũ) và Khác. Mỗi sản phẩm thuộc cả danh mục con lẫn danh mục cha để trang danh mục lớn liệt kê đủ cây con. Bộ sưu tập Nam (130), Nữ (242), Trẻ em (50), Unisex (82) lấy từ trường "Department" (96 sản phẩm không có).

Storefront có thanh danh mục dưới header (`modules/layout/components/category-bar`): chỉ hiện danh mục cấp cao có `metadata.nav_order` (script nạp đặt), nên danh mục mẫu của seed starter không lên menu. Kiểm chứng (không gọi model): `/us/store`, `/us/categories/quan-ao`, `/us/categories/giay-dep`, `/us/categories/vi`, `/us/collections/nam` đều trả 200, có thanh danh mục và sản phẩm.

Giới hạn: phân loại theo quy tắc nên còn lẫn (khoảng 10 sản phẩm ở "Giày khác" như vớ, 13 ở "Khác" như tạp dề, nhuộm giày); agent vẫn dùng nhãn danh mục cũ trong `metadata.ai_attributes`, không dùng cây này.

## Giới hạn

Size và tồn kho là **tổng hợp** (`metadata.ai_synthetic_inventory`); mô tả, giá, ảnh là dữ liệu thật nhưng còn nhiễu (một số mặt hàng không điển hình). Ảnh dùng URL gốc của Amazon, không tải về. Agent dùng chỉ mục này qua `RagCatalog` (pha E); mới có một lượt hỏi thành công với model thật, chưa có đánh giá trên catalog thật. Seed mặc định của starter (Medusa T-Shirt, kênh bán mặc định) cũng nằm trong database demo do migration chạy; agent chỉ thấy sản phẩm trong kênh "Catalog demo channel".
