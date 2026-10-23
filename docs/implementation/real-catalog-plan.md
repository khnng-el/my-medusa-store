# Catalog thật và RAG sản phẩm: kế hoạch (22/10/2026)

Chủ dự án yêu cầu catalog thời trang thật, có mô tả/thông số/size, agent đọc được qua RAG với vector DB và Docker, "như dự án thật nhưng không quá to". Quyết định đã chốt: nguồn **Amazon Reviews 2023, Amazon_Fashion** (McAuley Lab, UCSD); size và tồn kho **tổng hợp có gắn nhãn**; **dịch sang tiếng Việt**. Đây là phạm vi lớn hơn đồ án chuyên ngành đã chốt trước đó ([scope](../report/scope.md)); các pha dưới đây độc lập, có thể dừng sau bất kỳ pha nào.

## Nguồn và giấy phép

Trang dataset và Hugging Face card **không nêu giấy phép**, chỉ mời liên hệ cho hợp tác nghiên cứu. Vì vậy dữ liệu thô và tập con **không commit** (`data/catalog/` bị gitignore); repo chỉ chứa script tải/lọc và manifest (hash, số lượng). Báo cáo phải trích nguồn (BibTeX trên trang dataset) và ghi rõ dùng cho nghiên cứu. Ảnh nằm trên máy chủ Amazon; không tải hay phân phối lại.

Thực đo (22/10/2026): tệp `meta_Amazon_Fashion.jsonl.gz` 224 MB, 826 108 sản phẩm; chỉ khoảng 9% có mô tả, 56% có features, 10% có giá, khoảng 1% có size trong `details` (đo trên 20 110 dòng đầu). Sau lọc (tiêu đề, mô tả >= 80 ký tự, >= 2 features, giá 5-500 USD, có ảnh) còn **13 728** sản phẩm; chọn **600** theo seed cố định, cân bằng nhóm (quần áo 280, giày 100, túi 60, trang sức 60, phụ kiện 60, đồng hồ 40).

## Các pha

| Pha | Việc | LLM | Trạng thái |
|---|---|---|---|
| A | Script tải, lọc, chọn 600 sản phẩm, size/tồn kho tổng hợp gắn nhãn `synthetic` | không | **xong** (`scripts/catalog/prepare_amazon_fashion.py`) |
| B | Dịch tiêu đề, mô tả, features sang tiếng Việt, có cache và tiếp tục được khi dừng | **khoảng 150-180 lần gọi** (gateway giới hạn 1536 token đầu ra mỗi lần, nên khoảng 4 sản phẩm mỗi lần; cần trần >= khoảng 1300) | **xong**: 572/600 sản phẩm (95%), 203 lần gọi; 28 sản phẩm giữ tiếng Anh |
| C | Nạp vào Medusa trong **database demo mới** (Docker Postgres), region/kênh bán/publishable key riêng như `staging-fixture.ts`, từ chối chạy trên database khác | không | **xong** (`catalog-import.ts`, `infra/catalog/compose.yaml`) |
| D | Pipeline RAG: chia đoạn theo trường có tiêu đề ngữ cảnh và chồng lấp, embedding E5 đa ngôn ngữ, chỉ mục Qdrant có phiên bản (đổi alias), truy xuất lai vector + BM25 + RRF, đánh giá hit/MRR/nDCG | không | **xong** (`catalog:rag index/search/eval`, [runbook](real-catalog-runbook.md)) |
| E | Công cụ tìm kiếm ngữ nghĩa cho agent Product; sản phẩm tìm được vẫn phải qua Medusa (giá, tồn kho, kênh) và validator như hiện nay | chỉ khi đo | **code xong, kiểm chứng không cần LLM**; lượt hỏi với model thật chưa thành công do gateway chậm |
| F | Bộ câu hỏi đánh giá trên catalog thật (protocol mới, không dùng lại held-out cũ) | có (đo) | để đồ án tốt nghiệp |
| G | Docker Compose (Postgres, Qdrant), một lệnh dựng và kiểm chứng, runbook; chạy Medusa và Python trong container: chưa | không | **xong phần Postgres/Qdrant** ([runbook](real-catalog-runbook.md)) |

## Rủi ro đã biết

- Dữ liệu Amazon Fashion lẫn sản phẩm lạ (đã lọc bằng từ khóa và danh sách loại trừ nhưng vẫn còn nhiễu); báo cáo phải nêu điều này.
- Size và tồn kho là tổng hợp: kết quả về "còn hàng/size" không phản ánh cửa hàng thật.
- Dịch bằng model có thể sai thuật ngữ; giữ bản gốc tiếng Anh bên cạnh để đối chiếu.
- Pha E đổi hợp đồng công cụ của agent nên phải versioning prompt/semantics và không so sánh trực tiếp với kết quả đã freeze.
