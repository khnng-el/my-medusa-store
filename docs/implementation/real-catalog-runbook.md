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
| 2. Chia đoạn (chunk) | theo từng trường: 1 đoạn **summary** (tiêu đề, danh mục, chất liệu, màu, thương hiệu), các đoạn **description** gom theo câu, mục tiêu 450 ký tự, tối đa 600, **chồng lấp một câu** ngắn, các đoạn **features** gom theo gạch đầu dòng; mỗi đoạn có **tiêu đề ngữ cảnh** "tên sản phẩm (danh mục): " trước nội dung; id đoạn và hash nội dung xác định (`product-chunker-v1`) | `lib/catalog/rag/chunk.ts` |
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

Diễn giải thận trọng: nhãn đúng/sai định nghĩa bằng từ khóa nên thiên về truy xuất từ vựng và làm các hệ thống tiếng Anh chạm trần (không phân biệt được); chỉ phần tiếng Việt là phép thử có ý nghĩa, và ở đó chia đoạn cải thiện so với một vector cho cả sản phẩm (hit@5 0,60 so với 0,50), lai cho MRR tốt nhất (0,45), nhưng với 30 truy vấn chênh lệch này chưa đủ để kết luận. Truy vấn tiếng Việt trên mô tả tiếng Anh vẫn yếu: cần bản dịch (pha B) rồi chạy lại cùng lệnh `eval` để so sánh.

## Giới hạn

Size và tồn kho là **tổng hợp** (`metadata.ai_synthetic_inventory`); mô tả, giá, ảnh là dữ liệu thật nhưng còn nhiễu (một số mặt hàng không điển hình). Ảnh dùng URL gốc của Amazon, không tải về. Agent **chưa** dùng chỉ mục này (pha E); hiện chỉ có CLI tìm kiếm và đánh giá. Seed mặc định của starter (Medusa T-Shirt, kênh bán mặc định) cũng nằm trong database demo do migration chạy; agent chỉ thấy sản phẩm trong kênh "Catalog demo channel".
