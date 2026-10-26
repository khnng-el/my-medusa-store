# Backlog: việc đã biết nhưng hoãn có chủ đích

Lập 20/10/2026 theo yêu cầu của chủ dự án ("chỉnh sau, ghi lại để xử lí sau"). Đây là danh sách việc **chưa làm**, không phải kết quả. Mỗi mục có nguồn bằng chứng và điều kiện để làm. Cập nhật trạng thái khi xử lí, đừng xóa; ghi ngày và commit khi đóng. Trần model hiện tại: **195/300** lần gọi ([ledger](../../ai-evals/budget/gateway-ledger.jsonl)).

## A. Lỗi và hạn chế đã chẩn đoán từ pilot dev (cần lần gọi model hoặc quyết định thiết kế)

| ID | Việc | Bằng chứng | Điều kiện để làm | Ghi chú |
|---|---|---|---|---|
| BL-01 | **Coordinator trả `attributes` dạng chuỗi thay vì mảng** (D1) | [S12](../evidence/2026-10-20-PL-12-S12.md): B1 dev-001, B2 dev-007 | Chạy lại pilot sau khi sửa (cần lần gọi) | Rất có thể do lời văn "mỗi giá trị đúng một từ" trong prompt v3. Sửa: nói rõ "mảng", kèm ví dụ `{"color":["xanh"]}` trong prompt Coordinator, B0 và mô tả tool; bump `coordinator-v4`, `b0-v4`, cập nhật enum telemetry. Chưa sửa để mã khớp trạng thái đã đo |
| BL-02 | **Truy vấn hội không diễn đạt được hai sản phẩm** (D2) | S12: B1 dev-003/004, B2 dev-004 (Coordinator chọn `clarify`); B0 làm được bằng nhiều lần tìm | **Quyết định thiết kế** của chủ dự án | Phương án: cho `conditions` nhiều truy vấn hoặc term dạng "hoặc"; ảnh hưởng contracts, Coordinator, Product, fixture, test và B1/B2 (và đã thành hạn chế của server-filled args) |
| BL-03 | **Timeout 20 s ở một lần gọi model** (D3) | S12: B2 dev-003 `model/product/timeout` | Cần đo độ trễ gateway (p50/p95) trên nhiều lần gọi | Chưa biết do gateway hay deadline quá chặt; không đổi deadline khi chưa có số đo |
| BL-04 | **B0 trả lời chính sách sai `citations`** (D4) | S12: B0 dev-005 (check `citations`); pilot đầu cũng lỗi | Có `diagnostics` của run mới; cần đọc kỹ | Riêng B0 (tự trích dẫn) |
| BL-05 | **B0 dev-003 `commerce_quote` invalid_input** (D5) | S12: B0 dev-003 | Đọc `diagnostics` của run `pl12-b0-dev-20261020101632309` | Nguyên nhân chưa xác định |
| BL-06 | **Đo dao động và tổng quát hóa** | S10 (2/7 lượt đổi kết quả khi chạy lại), S12 (số trong mẫu) | Nâng trần (đề xuất 600); thêm tùy chọn chọn case (`--skip`) cho runner | Đo hai lần lặp trên 10 case cũ (cùng phiên bản prompt) và một lượt trên 10 case dev chưa dùng; `ai:pilot-summary` chỉ gom run cùng phiên bản prompt |
| BL-07 | **Review của người cho 30 lượt pilot** | [S10](../evidence/2026-10-20-PL-12-S10.md) (bảng ưu tiên) và S12 | Người review (không thay bằng mô hình) | Ghi `reviewerRole: "human"` theo [review-rubric](review-rubric.md); `validate` rồi `join` |

## B. Điều kiện trước freeze và đánh giá chính thức (P05)

| ID | Việc | Điều kiện | Ghi chú |
|---|---|---|---|
| BL-08 | Sinh lại manifest B0/B1/B2 **cùng một lúc**, điền các mục pending của protocol (model, generation, ceilings, tool/prompt versions, pricing, seed audit, readiness), rồi `ai:protocol freeze` | Xong BL-01..06 | `ai:protocol check` liệt kê pending; held-out **chưa chạy** trước freeze |
| BL-09 | **Xác minh pricing của gateway** để có chi phí tiền | Thông tin giá từ nhà cung cấp gateway | Hiện `costUsd: null`; protocol cấm tự đặt số tiền |
| BL-10 | Hỗ trợ **gateway trong runtime Python** (đường production) | Quyết định có cần đánh giá trên đường production | `provider.py` chỉ cho DeepSeek; cần allowlist URL/model và test tương đương bản TypeScript |
| BL-11 | Memory study: mapping từ vựng preference (tiếng Anh) sang thuộc tính catalog (tiếng Việt) để chấm tác động xếp hạng; case held-out cho memory | Quyết định về mapping/dữ liệu | [memory-study](memory-study.md) |
| BL-12 | Test resume cho nhánh product/combined của B2 (và B1) với ngân sách đủ | Thiết kế ngân sách resume | [b2-ablation](b2-ablation.md) |
| BL-13 | Rubric của trường: ánh xạ vào schema review và báo cáo | Nhà trường cung cấp rubric | Schema review v1 đang là giả định |

## C. Báo cáo và hồ sơ (P06)

| ID | Việc | Điều kiện | Ghi chú |
|---|---|---|---|
| BL-14 | **Related work với nguồn đọc thật** | **Một phần (22/10/2026)**: 18 nguồn đã truy cập thật (tóm tắt hoặc bản HTML), đã viết [related-work](../report/related-work.md) kèm các chủ đề mua sắm hội thoại, bộ nhớ, prompt injection, thống kê | Còn: người viết **đọc toàn văn** các nguồn làm lập luận chính và đối chiếu số liệu/tác giả/ngày; đối chiếu bản gốc của Brown-Cai-DasGupta (chưa tải được); benchmark theo ngôn ngữ/tiếng Việt, hỏi làm rõ, so sánh BM25 và embedding, grounding; không phải khảo sát có hệ thống |
| BL-21 | **Cân nhắc chỉ số nhất quán kiểu pass^k** (đề xuất trong τ-bench) trong protocol | Quyết định của chủ dự án | Gợi ý từ dao động đã quan sát ở pilot; chưa làm, đổi protocol phải có version mới. Theo τ-bench, pass^k = `E_task[C(c,k)/C(n,k)]` cần n ≥ k lần chạy mỗi tác vụ; protocol hiện chỉ có 2 lần chạy held-out nên tối đa pass^2 |
| BL-15 | Chương **kết quả** và **phân tích lỗi** | Có kết quả P05 (held-out) | Hiện chỉ có pilot dev trong mẫu; không dùng thay kết quả |
| BL-16 | Slide/Word/PDF theo mẫu trường | Yêu cầu và mẫu của trường | Hiện chỉ outline Markdown |

## D. Vận hành và repo

| ID | Việc | Điều kiện | Ghi chú |
|---|---|---|---|
| BL-17 | **Merge PR #1** vào `main`; bật branch protection yêu cầu CI xanh | Review của chủ dự án; quyền admin repo | PR #1 mở, CI xanh trên mọi commit gần đây |
| BL-18 | Còn mở từ PL10: nhiều cặp backend+Python (sticky routing hoặc lease bền vững), tự khởi động lại sau crash, TLS/hosting thật, readiness theo schema/provider, nhãn mode ở storefront | Quyết định hosting | [container-runbook](container-runbook.md) |
| BL-19 | `storefront-ui` (Playwright) và `telemetry` (Docker/Langfuse) chưa nằm trong CI; lint storefront đầy đủ đỏ do code upstream | Cần runner có trình duyệt/Docker | [ci-runbook](ci-runbook.md) |
| BL-22 | **CI phụ thuộc `registry.npmjs.org` để corepack tải pnpm** | Ngày 22/10/2026 run `39713225923` (commit chỉ sửa tài liệu) đỏ hai job `db`/`db-python` do `HTTP 503` ở `https://registry.npmjs.org/pnpm/10.11.1` trên runner, khi cùng URL trả 200 từ máy cục bộ; phải chạy lại 4 lần (khoảng 15 phút) mới qua | **Đã làm một phần (22/10/2026)**: `enable_pnpm` thử lại tối đa 5 lần với backoff tuyến tính (15, 30, 45, 60 giây) và có test với corepack giả (`scripts/ci/test-enable-pnpm.sh`, chạy trong job unit) | Còn: nguồn dự phòng nếu registry hỏng lâu hơn khoảng 2,5 phút; hiệu quả trên runner thật chỉ biết sau lần gặp sự cố kế tiếp |
| BL-20 | Ba run pilot cũ không có `diagnostics` (chỉ run mới có) | Không cần làm; ghi để khỏi nhầm | S11 |

## Quy tắc khi lấy việc ra làm

1. Sửa hành vi hệ thống chỉ trên **dev**, đánh version mới, giữ nguyên run cũ (không ghi đè).
2. Trước khi đẩy: chạy unit **và** các mode DB (`foundation adapters product advisor memory-cases`) và `scripts/ci/db-python.sh` (đã có bài học ở S12).
3. Mọi lần gọi model qua sổ đếm; không nâng trần khi chưa có quyết định của chủ dự án.
4. Không claim kết quả chất lượng từ pilot dev; held-out chỉ chạy sau freeze.


## Cập nhật 22/10/2026 (S13)

- BL-01 (D1) và BL-02 (D2): đã sửa trong `coordinator-v4` + `alternatives` (TS); xem [S13](../evidence/2026-10-22-PL-12-S13.md). Còn nợ: **port `alternatives` và `normalizeCoordinatorOutput` sang Python**, và đo dao động (chạy lặp cùng phiên bản).
- Phiếu review cho chủ dự án: [review-sheet-pilot-iter1.md](review-sheet-pilot-iter1.md) (33 lượt từ lượt pilot lặp 1; chưa có phiếu cho lap 2).
- BL-08 (freeze): `ai:protocol check` còn pending `shared.model/toolContractVersion/generation/ceilings/pricing`, `audit.seed`, `promptVersion` B0/B1/B2 và `readiness.{liveProviderPilotDone,humanRubricAvailable,allEngineeringGatesVerified}`. Chặn bởi: review người (phiếu trên), rubric của trường, giá gateway. Chưa freeze; held-out chưa chạy.
- D3 (timeout 20 s) gây mọi lỗi còn lại của B1/B2 ở lap 3; trần là ràng buộc runtime, chờ quyết định nâng hay giữ như một kết quả đo.
- Review llm-judge (22/10/2026): 33 record `reviewerRole: llm-judge` (reviewerId `claude-sonnet-5-5`) cho 3 run pilot lượt 1 trong `ai-evals/reviews/`, `ai:review validate` đạt. Chưa có record `human`; `audit-sample` (seed `pl12-iter1-audit`, tỷ lệ 0,2) chọn **cả 10 case** vì mỗi case là một family riêng (quy tắc tối thiểu một case mỗi family), nên audit người theo quy tắc hiện tại là 100%. Quyết định cần chủ dự án: giữ quy tắc hay đổi phân tầng.
- Audit người (22/10/2026): chọn phân tầng theo lượt (`audit-turns`); phiếu mù [audit-sheet-human-iter1.md](audit-sheet-human-iter1.md), 9 lượt. Chờ verdict `human`.
- Audit người (22/10/2026): 9 record `human` (reviewerId `project-owner-1`) ghi theo bảng gợi ý mà chủ dự án xác nhận ("đồng ý bảng"); độ phủ 9/33 = 27% (>= 20%), 0 bất đồng. **Lưu ý:** audit này không mù và không độc lập (người xác nhận verdict do mình đề xuất), nên 0 bất đồng chỉ cho thấy chủ dự án đồng ý, không chứng minh judge đáng tin. Báo cáo phải nêu rõ; nếu cần độ tin cậy thật, chủ dự án chấm mù một mẫu mới trước khi dùng judge cho held-out.
- Held-out (22/10/2026, S14): vòng 1 xong cho B0/B1/B2; vòng 2 **không chạy** theo yêu cầu giới hạn chi phí (nợ: đủ 2 lần chạy theo protocol, review chất lượng người trên held-out, đo độ trễ gateway riêng để tách khỏi kiến trúc). Trần hiện 1100, used 1052. Việc thêm lần chạy cần nâng trần (khoảng 600 lần gọi mỗi vòng).

## Xác nhận của chủ dự án ngày 22/10/2026 (rà bản thảo)

Chủ dự án xác nhận toàn bộ năm điểm rà bản thảo: (1) ghi thẳng câu hỏi nghiên cứu 2 chưa trả lời được bằng số liệu; (2) giữ cách diễn đạt kết quả B1 kém B0 trong [results](../report/results.md) và [conclusion](../report/conclusion.md); (3) giữ mục tiêu 85% task success, 90% citation, p95 12 giây như "mục tiêu đề xuất, chưa đo"; (4) danh sách "để cho đồ án tốt nghiệp" trong [scope](../report/scope.md); (5) audit người trên dev chỉ là xác nhận bảng judge, không mù. Còn chờ: thông tin hồ sơ (tên đề tài chính thức, sinh viên, giảng viên, mẫu và rubric của trường) và quyết định nâng trần gọi model cho demo (hiện 1065/1100 đã dùng).
- BL-10 (23/10/2026): **xong phần provider**: `apps/ai-service/src/medusa_ai/gateway.py` (GatewayProvider, GatewayLedger, kiểm URL, danh sách model) dùng lớp chung `ChatCompletionsProvider` với DeepSeek; `ProductionConfig` chọn được `AI_PROVIDER=openai-compatible`; 14 test (453 test Python đạt). Model ghi vào trace dưới dạng id an toàn (`alitp-intl_deepseek-v4_1-flash`) vì id trên wire chỉ cho chữ, số, `_`, `-`. Chưa: công cụ catalog của Medusa dùng `RagCatalog` cho đường Python và chạy trọn bộ storefront trên catalog demo (bước 2-3 của demo giao diện).
- Demo giao diện bước 2 (23/10/2026): công cụ catalog của đường Python dùng `RagCatalog` khi `AI_CATALOG_RAG=on` (`src/lib/catalog/runtime.ts`); mặc định giữ `MedusaCatalog`. Còn bước 3: chạy trọn bộ storefront + Medusa + Python trên catalog demo.
- Demo giao diện bước 3 (23/10/2026): `scripts/catalog/demo-ui.sh` dựng đủ ba thành phần; lượt hỏi đầu thất bại ở Coordinator Python. **Cần port sang Python**: chuẩn hóa `null` (normalizeCoordinatorOutput), C1 server điền tham số `catalog_search`, C3 một cặp ``` quanh JSON, prompt `coordinator-v4`/`product-v3` (D1), `alternatives` (D2). Sau đó cần nâng trần để kiểm chứng.
- Port pilot fixes sang Python (23/10/2026): **xong** (null, fence, server điền tham số, prompt v4/v3, `alternatives`); còn kiểm chứng trên giao diện với model thật.
- Log test cục bộ (23/10/2026): `scripts/ci/db-python.sh` ghi vào `docs/evidence/logs/2026-10-13-pl09-s1/ci/`; bốn commit từ 22/10 (`b22165b`, `b7dccd4`, `ce0aaf9`, `8516728`) đã vô tình đưa 54 file log này vào repo (chỉ thêm mới, không sửa evidence cũ). Đã gỡ khỏi git và thêm vào `.gitignore`; bài học: không dùng `git add -A` sau khi chạy script CI tại máy.
- Chat trên giao diện với catalog 240 sản phẩm (24/10/2026): đã sửa lượt chính sách bị từ chối, màu tiếng Việt và khung sản phẩm trống (xem [real-catalog-runbook](real-catalog-runbook.md)). (a) lọc nam/nữ và (b) đầm/chân váy: **xong** (24/10, xem runbook "Lọc nam/nữ và đầm/chân váy"). Còn: (c) gateway có lúc chậm khiến lượt quá hạn 20 giây (hai lần trong các lượt thử ngày 24/10) và lượt quá hạn không thử lại được trên giao diện; (d) điều kiện cũ giữ sang loại hàng khác và (e) lọc các loại khác: **xong** (24/10, runbook "Lọc theo mọi loại hàng và đổi loại giữa chừng"), chưa kiểm chứng trên giao diện vì hết lượt gọi model. Còn: (f) dữ liệu lệch giới tính trong từng loại (áo thun 24 nam/1 nữ, áo sơ mi 19/6, quần jeans 13/7): cần chia hạn ngạch theo cả giới tính trong `prepare_fashion_product_images.py`, kéo theo dịch tên sản phẩm mới (gọi model).
- Một trợ lý cho người dùng (24/10/2026, runbook "Một trợ lý cho người dùng"): B2 là trợ lý chính thức; lượt sản phẩm còn 1 lần gọi model (`AI_PYTHON_TOOL_SELECTION=server`), thẻ sản phẩm có ảnh/size/giỏ hàng, nút "Hỏi trợ lý" trên mọi trang, bộ đánh giá `catalog-ui-fpi-v1`. Còn: (g) chạy `scripts/catalog/eval-ui.mjs` khi nâng trần (khoảng 25 lần gọi) và đưa số liệu vào báo cáo; (h) bấm thử "Thêm vào giỏ" trên giao diện; (i) thời gian mỗi lượt vẫn khoảng 10 giây do lần gọi Coordinator qua gateway: thử rút gọn prompt Coordinator hoặc model nhanh hơn (cần chủ dự án quyết định model); (j) chế độ `server` mới có ở runtime Python, runtime TypeScript (đánh giá, CLI) vẫn chỉ có `model`; (k) bộ sưu tập "Trẻ em" rỗng vẫn hiện ở chân trang.
- Làm sâu agent tư vấn sản phẩm (25/10/2026, runbook mục cùng tên): hỏi tiếp trên sản phẩm đã hiện (`shown` do Medusa ghi), "rẻ hơn", bỏ điều kiện, nhãn giải thích trên thẻ, nút gợi ý hỏi tiếp. Còn: (l) chạy `eval-ui.mjs` (31 lượt, khoảng 35 lần gọi) khi nâng trần; (m) runtime TypeScript chưa có `shown`/follow-up (chỉ runtime Python của giao diện); luật ý định (`readIntent`, `keepShopperWords`, `forNewKind`) đã có ca kiểm thử dùng chung hai runtime (`vi-intent-parity-v1`, 25/10); (n) hỏi lại khi câu quá chung và tư vấn size theo chiều cao/cân nặng: **xong** (25/10, runbook mục "Hỏi lại khi câu quá chung"), chưa chạy thật. Bộ đánh giá nay 35 lượt (khoảng 40 lần gọi).
- Chạy thật `catalog-ui-fpi-v1` (25/10/2026): 31/35, độ chính xác điều kiện 1,00, p50 6,6 s / p95 18,5 s (báo cáo 6.7); thêm vào giỏ đạt. Còn: (o) sản phẩm hết size đứng đầu: **xong** cho demo (`in_stock_first`, chế độ `server`; 25/10), chưa đo lại; (p) một lỗi `invalid_output` không tái hiện được; (q) chạy lại toàn bộ bộ đánh giá sau các sửa (khoảng 40 lần gọi) nếu cần số liệu một lần chạy sạch.
- Hành trình xử lý và tiến trình (25/10/2026): bảng "Hành trình xử lý lượt vừa rồi" (trường `steps`), tiến trình ước lượng khi chờ. Còn: (r) xem thử trên giao diện thật khi nâng trần (vài lần gọi); (s) tiến trình thật cần streaming từ máy chủ (chưa làm).
- Việt hóa (25/10/2026): đường mua hàng chính đã tiếng Việt; còn trang thanh toán, tài khoản, đơn hàng của starter.
- Từ vựng luật ý định (25/10/2026, rà `/simplify`): danh sách từ (KINDS, WEAK, GENERIC, nam/nữ...) đang viết hai lần (`intent.ts`, `intent.py`), ca dùng chung chỉ bắt lệch ở những từ có ca. Sửa sâu hơn: một file từ vựng JSON cho cả hai runtime; chưa làm vì image Docker của ai-service chỉ chép thư mục `apps/ai-service`, cần đổi build context hoặc đóng gói file.
- Giao diện trực quan (25/10/2026): trang chủ, chat gõ ngay, thẻ dưới câu trả lời, header điện thoại, Việt hóa nốt; sửa tiến trình demo mồ côi và mã lỗi bị nuốt. Còn: (t) trả lời hiện dần (streaming); (u) giá VND; (v) trang thanh toán, tài khoản, đơn hàng của starter chưa Việt hóa.
- Ngoài phạm vi, ngân sách bằng đồng, "rẻ nhất" (25/10/2026, runbook mục cùng tên): xong cho demo. Còn: (u) tỷ giá 25.000 đ/USD là số cố định để demo, không phải tỷ giá thị trường; (v) "rẻ nhất" chỉ xếp trong các mẫu tìm được (giới hạn `limit`), muốn rẻ nhất toàn danh mục cần Medusa sắp theo giá khi tìm; (w) các luật của `shopping_help.py` và `followup.py` chỉ có ở runtime Python (đường demo), bản Node chỉ dùng chung phần ý định.
- Họa tiết, tay áo, dịp mặc (26/10/2026, runbook mục cùng tên): xong phần dữ liệu, agent, đo truy xuất. Còn: (x) chạy 5 lượt mới của `catalog-ui-fpi-v1` khi nâng trần; (y) câu trả lời liệt kê khóa thuộc tính tiếng Anh (`pattern`, `usage`...) như các khóa cũ (`brand`, `color`); đổi nhãn cần sửa cả hai runtime và bộ đọc của storefront; (z) dữ liệu dịp mặc mỏng (phần lớn "thường ngày"), muốn tư vấn theo dịp tốt hơn cần chọn lại tập con catalog.
- So sánh nhanh và câu trả lời rỗng (26/10/2026, runbook mục cùng tên): xong ở đường demo (Python, B2 compose). Còn: (aa) bản Node (`no-advisor.ts`) chưa có hai đoạn này; (ab) câu "Chưa có đủ bằng chứng ... kiểm tra lại dữ liệu sản phẩm" là chữ của renderer dùng chung (golden hai runtime), nên chưa đổi thành câu thân thiện hơn; (ac) chưa xem trên giao diện thật (cần nâng trần).
- Đường nhanh (26/10/2026, runbook mục cùng tên): xong cho câu hỏi đầu ở đường demo. Còn: (ad) **xong** (`vi-fastpath-v2`, câu nối tiếp và đổi loại hàng); điều kiện nhiều loại (`alternatives`) vẫn qua model; (ae) màu không dấu và lỗi gõ vẫn qua model; (af) cần chạy lại toàn bộ `catalog-ui-fpi-v1` khi nâng trần để so p50/p95 cả bộ.
