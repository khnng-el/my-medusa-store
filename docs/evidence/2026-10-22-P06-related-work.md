# Evidence P06 — nguồn cho chương Nghiên cứu liên quan

Ngày 22/10/2026. Trạng thái: **bản nháp chờ review của người**. Chương: [related-work](../report/related-work.md). Backlog: BL-14 (một phần), BL-21 (mới).

## Cách truy cập

Mỗi nguồn được tải trực tiếp bằng công cụ `WebFetch` (tải trang, chuyển sang Markdown, rồi một model nhỏ trả lời theo câu hỏi cho trước) vào ngày 22/10/2026. Câu hỏi luôn là "trả về tiêu đề, tác giả, ngày nộp, nơi đăng nếu trang ghi, và tóm tắt hai câu, không thêm gì không có trên trang". Nội dung chương chỉ dùng những gì công cụ trả về từ trang.

| # | Nguồn | URL đã tải | Ghi chú truy cập |
|---|---|---|---|
| 1 | ReAct | https://arxiv.org/abs/2210.03629 | đạt |
| 2 | Toolformer | https://arxiv.org/abs/2302.04761 | đạt |
| 3 | RAG (Lewis và cộng sự) | https://arxiv.org/abs/2005.11401 | đạt |
| 4 | AutoGen | https://arxiv.org/abs/2308.08155 | đạt |
| 5 | MetaGPT | https://arxiv.org/abs/2308.00352 | đạt |
| 6 | Building effective agents (Anthropic) | https://www.anthropic.com/engineering/building-effective-agents | đạt; bài kỹ thuật, không bình duyệt |
| 7 | LangGraph overview | https://docs.langchain.com/oss/python/langgraph/overview | URL cũ `langchain-ai.github.io/langgraph/` chỉ chuyển hướng ("Redirecting to LangGraph Documentation"), nên đã tải địa chỉ mới; trang không nêu giấy phép |
| 8 | WebShop | https://arxiv.org/abs/2207.01206 | đạt |
| 9 | τ-bench | https://arxiv.org/abs/2406.12045 | đạt |
| 10 | Why Do Multi-Agent LLM Systems Fail? | https://arxiv.org/abs/2503.13657 | đạt |
| 11 | Judging LLM-as-a-Judge (MT-Bench) | https://arxiv.org/abs/2306.05685 | đạt |

## Bổ sung cùng ngày (lần đọc thứ hai)

| # | Nguồn | URL đã tải | Mức đọc và ghi chú |
|---|---|---|---|
| 12 | ShoppingBench | https://arxiv.org/abs/2508.04266 | tóm tắt |
| 13 | Shopping Companion | https://arxiv.org/abs/2603.14864 | tóm tắt (bài 2026 do tìm kiếm gợi ý, đã tải trang gốc để xác minh) |
| 14 | Simulated customers (Amazon Rufus) | https://arxiv.org/abs/2509.21501 | tóm tắt |
| 15 | Indirect prompt injection (Greshake) | https://arxiv.org/abs/2302.12173 | tóm tắt |
| 16 | MemGPT | https://arxiv.org/abs/2310.08560 | tóm tắt |
| 17 | Field và Welsh, Bootstrapping clustered data | https://ideas.repec.org/a/bla/jorssb/v69y2007i3p369-390.html | trang thư mục (RePEc) |
| 18 | Brown, Cai, DasGupta | tìm kiếm web (Project Euclid trả về trang rỗng, kho UPenn HTTP 403) | **chưa đối chiếu trang gốc**; chỉ có thông tin từ kết quả tìm kiếm |

Đọc sâu hơn ba nguồn chính qua **bản HTML của arXiv** (`arxiv.org/html/<id>`): τ-bench (2406.12045), MAST (2503.13657), MT-Bench (2306.05685). Bản PDF (`arxiv.org/pdf/<id>`) tải về là dữ liệu nhị phân không đọc được qua công cụ này và máy không có `pdftotext`; công cụ cũng từ chối đưa số liệu từ trí nhớ khi không có văn bản, nên các số liệu trong chương chỉ lấy từ bản HTML. Với τ-bench và MAST công cụ chỉ đọc 100.000 ký tự đầu của trang (177.918 và 161.881 ký tự), phần còn lại **chưa đọc**; vì vậy giá trị pass^8 chính xác của τ-bench (chỉ có trong hình) không có trong chương. Một lần tìm kiếm web thứ hai cho Field và Welsh không tìm thấy mối liên hệ với Efron, nên chương không nêu mối liên hệ đó.

## Giới hạn và việc người cần làm trước khi nộp

- **Mức đọc là tóm tắt hoặc bản HTML qua công cụ tải trang**, không ai đọc toàn văn. Lập luận chính dựa trên một nguồn cần đọc toàn văn trước khi trích.
- Danh sách tác giả, ngày và nơi đăng do công cụ tóm tắt trích từ trang; **cần đối chiếu thủ công** với trang gốc hoặc BibTeX chính thức trước khi đưa vào danh mục tài liệu tham khảo.
- Không có nguồn nào được dùng làm bằng chứng về chất lượng của hệ thống đồ án. Các câu "liên hệ với đồ án" là nhận định của đồ án.
- Thiếu: trợ lý mua sắm hội thoại ngoài WebShop và τ-bench, tài liệu thống kê của protocol, bộ nhớ dài hạn, prompt injection qua dữ liệu công cụ (BL-14).
- Các nguồn được chọn từ những gì đã biết trước và vài tìm kiếm có mục tiêu; bản này **không phải khảo sát có hệ thống**.

## Sai sót

Lần tải đầu của LangGraph rơi vào trang chuyển hướng không có nội dung; đã tải lại bằng địa chỉ mới thay vì dùng trí nhớ. Không có lỗi khác phát hiện ở bước này.
