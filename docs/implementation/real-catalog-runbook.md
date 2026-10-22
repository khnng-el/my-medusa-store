# Catalog thời trang thật: chạy và kiểm chứng (22/10/2026)

Kế hoạch và quyết định: [real-catalog-plan](real-catalog-plan.md). Nguồn: Amazon Reviews 2023, mục Amazon_Fashion (McAuley Lab, UCSD; giấy phép không được nêu, dùng cho nghiên cứu, dữ liệu **không commit**).

## Một lệnh

```bash
scripts/catalog/setup.sh          # 5 bước, khoảng 1 phút khi đã có dữ liệu thô; không gọi LLM
scripts/catalog/setup.sh --down   # xóa Postgres và Qdrant demo (kể cả volume)
```

Các bước: (1) tải và lọc 600 sản phẩm (`prepare_amazon_fashion.py`, lần đầu tải 224 MB vào `data/catalog/raw/`); (2) Docker Compose `infra/catalog/compose.yaml` chạy Postgres (127.0.0.1:55432) và Qdrant (127.0.0.1:56333) trong namespace riêng `catalogdemo1`, đánh dấu database `medusa_catalog_demo`; (3) `medusa db:migrate`; (4) `catalog-import.ts` tạo sales channel, region USD, publishable key, kho, 600 sản phẩm và 1 940 mức tồn kho; (5) `catalog:vector index` lập chỉ mục E5 vào Qdrant (`catalog_products_v1`).

An toàn: script nạp chỉ chạy khi `DATABASE_URL` trỏ đúng `medusa_catalog_demo` trên máy cục bộ, `CATALOG_OWNER` khớp và database có marker `catalog-demo:<owner>` (`src/lib/catalog/guard.ts`, có test). Database dev của bạn không bị đụng. Id và publishable key lưu ở `data/catalog/ids.json` (quyền 600, bị gitignore), không in ra màn hình.

## Tìm kiếm ngữ nghĩa (không cần LLM)

```bash
cd apps/backend
pnpm run catalog:vector -- search "wallet small leather" --category túi --limit 3
pnpm run catalog:vector -- search "đồng hồ nam dây kim loại" --max-price 150
```

## Đã kiểm chứng (22/10/2026)

- Adapter của agent trên Medusa thật (`MedusaCatalog`, `MedusaCommerce`): tìm theo danh mục (`giày`), theo ngân sách (đồng hồ dưới 100 USD) và theo từ khóa trả sản phẩm; báo giá USD kèm tồn kho `available`/`unavailable` từ tồn kho tổng hợp.
- Chạy lại từ trạng thái sạch (`--down` rồi `setup.sh`): 600 sản phẩm, 1 940 mức tồn kho, chỉ mục 600 điểm, tổng khoảng 54 giây (dữ liệu thô đã có sẵn).
- Chất lượng truy xuất sơ bộ (vài truy vấn, không phải đánh giá): truy vấn **tiếng Anh** trên mô tả tiếng Anh cho kết quả đúng (ví dụ "wallet small leather" ra ví da, điểm 0,89); truy vấn **tiếng Việt** trên mô tả tiếng Anh xếp kém (ví dụ "ví da nhỏ gọn" ra váy; chỉ ra ví khi thêm bộ lọc danh mục), điểm các kết quả sát nhau (khoảng 0,84). Đây là lý do cần bản dịch tiếng Việt (pha B) và bộ lọc danh mục do Coordinator rút ra.

## Giới hạn

Size và tồn kho là **tổng hợp** (`metadata.ai_synthetic_inventory`); mô tả, giá, ảnh là dữ liệu thật nhưng còn nhiễu (một số mặt hàng không điển hình). Ảnh dùng URL gốc của Amazon, không tải về. Agent **chưa** dùng chỉ mục vector này (pha E); hiện chỉ có CLI tìm kiếm. Seed mặc định của starter (Medusa T-Shirt, kênh bán mặc định) cũng nằm trong database demo do migration chạy; agent chỉ thấy sản phẩm trong kênh "Catalog demo channel".
