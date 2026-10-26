# Lộ trình triển khai đồ án AI multi-agent

**26/10/2026 — Trạng thái hiện tại (PR #22 đến #42 đã merge, CI 4/4 mỗi PR).** Catalog demo mặc định là 240 sản phẩm Fashion Product Images có ảnh, cây danh mục cửa hàng, giao diện cửa hàng tiếng Việt (trang chủ, chat gõ ngay, thẻ có ảnh/size/thêm giỏ, bảng so sánh, "Hành trình xử lý"). Chủ dự án chọn **giữ multi-agent, làm sâu agent tư vấn sản phẩm**: B2 là trợ lý chính thức, Advisor bằng model để cho đồ án tốt nghiệp. Lớp luật có phiên bản (hỏi tiếp trên sản phẩm đã hiện, tương tự, phối đồ, tư vấn size, hỏi lại, ngoài phạm vi, ngân sách bằng đồng, "rẻ nhất", họa tiết/tay áo/dịp mặc, so sánh nhanh) và **đường nhanh không gọi LLM** cho câu luật đọc trọn ([design](docs/report/design.md) 3.9). Đánh giá ngoài protocol: lần chạy trọn bộ 31/35, độ chính xác điều kiện 1,00; sau cải tiến 49/52 lượt đạt không gọi model, trung vị khoảng 0,2 s ([results](docs/report/results.md) 6.7, có bảng các lần chạy). Báo cáo (chương 3, 4, 8, 9, phạm vi) và [kịch bản demo](docs/demo/script.md) cập nhật cùng ngày. Còn lại: một lần chạy trọn bộ 52 lượt trên phiên bản cuối khi nâng trần gọi model (ledger 1453/1455), bộ câu của người ngoài và người chấm chất lượng (đồ án tốt nghiệp). Việc hoãn: [backlog](docs/implementation/backlog.md).

**22/10/2026 — PL12-S13/S14 held-out vòng 1 và PR #2 đã merge.** D1/D2 sửa (`coordinator-v4`, `alternatives` chỉ ở TS, dung nạp `null`), review llm-judge + audit người (9 lượt, xác nhận không mù), protocol freeze (giá khai báo không có), runner held-out bị chặn bởi protocol đã freeze. Held-out **1 lần chạy mỗi cấu hình** (B0 37/60, B1 19/60 chủ yếu timeout 20 s, B2 42/60), vòng 2 dừng theo yêu cầu giới hạn gọi LLM; sai khác so với protocol ghi trong [results](docs/report/results.md). Sổ 1052/1100. Việc còn lại: backlog (vòng 2, review người held-out, port Python, P07).

**22/10/2026 — P06 related work mở rộng (18 nguồn).** Đọc sâu ba nguồn chính qua bản HTML arXiv (τ-bench: định nghĩa và ước lượng pass^k, hạn chế tự nêu; MAST: 3 nhóm và 14 kiểu lỗi, κ 0,88; MT-Bench: định nghĩa thiên lệch, đồng thuận 66/85% so với người 63/81%, các biện pháp) và thêm nguồn cho mua sắm hội thoại (ShoppingBench, Shopping Companion, khách mô phỏng), bộ nhớ (MemGPT), prompt injection (Greshake), thống kê (Field-Welsh, Brown-Cai-DasGupta chưa đối chiếu trang gốc). Công cụ chỉ đọc 100.000 ký tự đầu của hai trang dài; PDF không đọc được. Không phải khảo sát có hệ thống; chưa ai đọc toàn văn. [Evidence](docs/evidence/2026-10-22-P06-related-work.md), [chương](docs/report/related-work.md), [backlog](docs/implementation/backlog.md) BL-14, BL-21. Chưa P07.

**22/10/2026 — P06 related work bản nháp.** [related-work](docs/report/related-work.md) viết từ 11 nguồn truy cập thật (ReAct, Toolformer, RAG, AutoGen, MetaGPT, Anthropic Building effective agents, LangGraph, WebShop, τ-bench, MAST, LLM-as-judge), **mức đọc tóm tắt**, danh sách tác giả/ngày cần đối chiếu thủ công; τ-bench gợi ý chỉ số nhất quán pass^k (BL-21, chưa làm). Không nguồn nào dùng làm bằng chứng cho chất lượng hệ thống. Còn lại ở P06: kết quả, kết luận (cần held-out). [Evidence](docs/evidence/2026-10-22-P06-related-work.md), [backlog](docs/implementation/backlog.md). Chưa P07.

**20/10/2026 — P06 bản nháp phần không cần số liệu mới.** Viết [outline](docs/report/outline.md), [introduction](docs/report/introduction.md), [design](docs/report/design.md), [implementation](docs/report/implementation.md) (đóng góp so với starter, quy mô, kiểm thử), [limitations](docs/report/limitations.md), [requirements-matrix](docs/report/requirements-matrix.md), [error-analysis sơ bộ](docs/report/error-analysis.md), [demo script](docs/demo/script.md) và [slide outline](docs/demo/slide-outline.md); **chưa viết**: [related-work](docs/report/related-work.md) (cần nguồn thật, BL-14), [results](docs/report/results.md) và [conclusion](docs/report/conclusion.md) (cần held-out sau freeze). Không tạo deck/Word/PDF; chưa có rubric của trường. Chưa P07.

**20/10/2026 — Backlog việc hoãn.** Theo yêu cầu chủ dự án (chỉnh sau, ghi lại), các lỗi D1-D5 của pilot, đo dao động/tổng quát hóa, review của người, điều kiện freeze, pricing, gateway ở runtime Python, related work và các việc vận hành được ghi ở [backlog](docs/implementation/backlog.md) (BL-01..BL-20, kèm bằng chứng và điều kiện). Chuyển sang P06 phần không cần số liệu mới.

**20/10/2026 — PL12-S12 dev iteration 1, chờ userreview.** Sửa C1-C3 trên dev (server điền tham số `catalog_search`; bước cuối Product bỏ qua nội dung; chấp nhận đúng một hàng rào ``` quanh JSON; hướng dẫn từ vựng catalog trong mô tả tool dùng chung + prompt Coordinator/B0; `coordinator-v3`, `product-v3`, `b0-v3`). Lặp pilot trên cùng 10 case (một lần chạy, **trong mẫu**): đạt ràng buộc cứng B0 8/10, B1 7/10, B2 7/10 (trước 3/5/5), sổ 195/300. Còn lỗi: D1 Coordinator trả `attributes` dạng chuỗi (rất có thể do lời văn của mình, chưa sửa để mã khớp với trạng thái đã đo), D2 truy vấn hội không diễn đạt được hai sản phẩm (cần quyết định thiết kế), D3 timeout 20 s, D4/D5 lỗi riêng của B0. Chưa kết luận gì về cấu hình nào tốt hơn. [Evidence](docs/evidence/2026-10-20-PL-12-S12.md). Chưa CI run cho commit này; chưa P05.

**20/10/2026 — PL12-S11 công cụ chẩn đoán và tổng hợp nhiều lần chạy, chờ userreview.** `RecordingProvider` lưu tối đa 8 trao đổi đã làm sạch (60 ký tự đầu system prompt, tên tool, đầu vào/ra cắt, mã lỗi an toàn) vào trường `diagnostics` của lượt lỗi hoặc không đạt ràng buộc cứng; lượt đạt không có. `ai:pilot-summary` tổng hợp nhiều lần chạy theo cấu hình (tỷ lệ đạt từng lần, số lần gọi, case không ổn định, `instabilityMeasured`), chỉ đọc, từ chối held-out. Không gọi model (sổ vẫn 110/300). Backend589tests/49suites (+9), tsc/lint đạt; 129 file raw không đổi. Chạy lặp tốn khoảng 82 lần gọi/lượt, sổ còn 190: cần bạn quyết định nâng trần hay sửa C1-C3 trước. [Evidence](docs/evidence/2026-10-20-PL-12-S11.md). Chưa CI run cho commit này; chưa P05.

**20/10/2026 — PL12-S10 phân tích lỗi pilot, chờ review của người.** Chạy lại 7 lượt lỗi có ghi đầu vào/đầu ra (25 lần gọi, sổ 110/300): kết quả một lần chạy dao động (2/7 lượt đổi từ lỗi sang đạt khi chạy lại); nguyên nhân gốc có bằng chứng: C1 tìm catalog rỗng do truy vấn quá cụ thể/dịch tiếng Anh (cả B0 lẫn B1), C2 model không chép đúng tham số tool tin cậy (validator đòi bằng từng trường), C3 bước cuối của Product không trả JSON thuần dù có `response_format`, C4 chạm trần 4 lần gọi do thử lại truy vấn; lỗi gateway = 0. Đề xuất sửa (chưa làm, cần đồng ý) và danh sách review cho người; không ghi review record `llm-judge` vì nguyên nhân của lượt pilot chưa quan sát trực tiếp. [Evidence](docs/evidence/2026-10-20-PL-12-S10.md). Chưa CI run cho commit này; chưa P05.

**20/10/2026 — PL12-S9 smoke và pilot dev qua gateway, chờ userreview.** Smoke 3/3 đạt (JSON, tool call, tool-result, có usage; gateway báo `deepseek-v4.1-flash`). Pilot dev B0/B1/B2 trên cùng 10 case (một lần chạy, chưa tinh chỉnh, held-out không chạy): đạt ràng buộc cứng 3/5/5 trên 10, 28/31/23 lần gọi; lỗi B1/B2 tập trung ở agent Product/Coordinator không qua validator chặt (tín hiệu tinh chỉnh dev, không phải lỗi gateway: lỗi mạng/auth/upstream = 0). Đã dùng 85/300 lần gọi (sổ `ai-evals/budget/gateway-ledger.jsonl`). **Không phải kết quả đánh giá**: n=10, nhiễu lớn, chưa review người. [Evidence](docs/evidence/2026-10-20-PL-12-S9.md), [runbook](docs/implementation/live-pilot-runbook.md). Chưa CI run cho commit này; chưa P05.

**20/10/2026 — PL12-S9 chuẩn bị live pilot, chờ key.** Provider OpenAI-compatible cho gateway `9router.pmai.space/v1` (URL https/DNS/`/v1`, model allowlist 3 ID, không redirect, không trường riêng DeepSeek), sổ đếm lần gọi bền vững `ai-evals/budget/gateway-ledger.jsonl` với trần bắt buộc 300 (đếm cả lỗi/retry, kiểm trước khi gọi, không chứa key/nội dung), ghi model do gateway báo, loader `.env.gateway` (gitignore), nối runner và `ai:gateway-smoke`. Model chính `alitp-intl/deepseek-v4.1-flash`. Backend580tests/48suites (+14), tsc/lint đạt; chưa có lần gọi thật; pricing chưa xác minh. [Session35](docs/implementation/sessions/2026-10-20-35-pl12-s9.md), [runbook](docs/implementation/live-pilot-runbook.md). Chờ `.env.gateway`; chưa P05.

**20/10/2026 — PL12-S8 verified scoped engineering, chờ userreview.** B2 chạy được cùng checkpoint native: `safe_graph.py` chọn nút B2 theo cấu hình nhưng **giữ nguyên tên node/bước** (schema lưu trữ không đổi); binding đã ký kiểm theo cấu hình trước khi đụng lưu trữ; fingerprint thêm `configuration` chỉ khi B2. Stack thật (suite `python-b2-native`, 4/4, DB checkpoint riêng): product 3/2, combined 3/3 (`partial`), policy 3/1, clarify 1/0, không có lượt gọi advisor, checkpoint chỉ lưu tiến trình. 11 mode Python (154 test) và 5 mode DB đạt; backend566tests/47suites, Python439, tsc/lint/ruff/mypy đạt; 115 file raw không đổi; dev SELECT7counts0. Provider double, chưa live. [Session34](docs/implementation/sessions/2026-10-20-34-pl12-s8.md), [b2-ablation](docs/implementation/b2-ablation.md), [evidence](docs/evidence/2026-10-20-PL-12-S8.md). CI thật đạt (run 39385484841, commit e302017, gồm python-b2-native trên runner); chưa P05.

**20/10/2026 — PL11-S3 verified scoped engineering, chờ userreview.** Nâng `actions/checkout` v7.0.1, `setup-node` v7.0.0, `setup-python` v7.0.0 (pin SHA, `using: node24`): run 39368958112 đạt 4/4 job, 0 cảnh báo Node 20. Thử cache kho pnpm rồi gỡ: khôi phục 13-20 s ≈ phần cài tiết kiệm (31-33 s xuống 14-19 s), lần miss tốn thêm 8-10 s lưu, nhỏ hơn dao động giữa các lần chạy. actionlint sạch, 0 secrets. [Session33](docs/implementation/sessions/2026-10-20-33-pl11-s3.md), [evidence](docs/evidence/2026-10-20-PL-11-S3.md), [ci-runbook](docs/implementation/ci-runbook.md). CI thật của cấu hình cuối đạt (run 39370530795, commit 7524d1a, 4/4 job, 0 cảnh báo Node 20); chưa P05.

**20/10/2026 — PL12-S7 verified scoped engineering, chờ userreview.** B2 (B1 bỏ Advisor riêng) ở runtime Python production: cấu hình triển khai `AI_RUNTIME_CONFIGURATION`/`AI_PYTHON_CONFIGURATION` (mặc định B1), composer `no-advisor-composer-v1`, đồ thị B2, header `x-ai-configuration` kiểm hai phía, session theo cấu hình, B2 bị từ chối cùng checkpoint native. Stack thật (suite `python-b2`, 7/7): product 3 model/2 tool, combined 3/3 nguồn `partial`, policy/clarify giống B1, không có lượt gọi advisor, lệch cấu hình bị chặn cả hai phía. 10/10 mode Python (151 test) và 5 mode DB đạt khi Medusa nay luôn gửi header. Backend566tests/47suites, Python429, tsc/lint/ruff/mypy đạt; 115 file raw không đổi; dev SELECT7counts0. Provider double, chưa live; chưa port sang checkpoint native. [Session32](docs/implementation/sessions/2026-10-20-32-pl12-s7.md), [b2-ablation](docs/implementation/b2-ablation.md), [evidence](docs/evidence/2026-10-20-PL-12-S7.md). CI thật đạt (run 39368067286, commit 551806c, gồm python-b2 trên runner); chưa P05.

**20/10/2026 — PL11-S2 verified scoped engineering, chờ userreview.** Job CI `db-python` (`scripts/ci/db-python.sh`): 9 suite khởi động service Python thật (python-bridge, python-policy, python-memory, turn-reservation, public-turn, python-checkpoint, python-memory-runtime, turn-reservation-runtime, memory-python; 144 test) với Postgres service và provider double loopback. Chạy cục bộ 9/9 rồi trên runner thật: run 39363673002, commit 941296d, 4/4 job đạt, log xác nhận đủ 144 test. Loại `storefront-ui` (Playwright) và `telemetry` (Docker/Langfuse). actionlint sạch, 0 secrets; DB test/checkpoint 0, Docker 16/9/8/7, dev SELECT7counts0. [Session31](docs/implementation/sessions/2026-10-20-31-pl11-s2.md), [evidence](docs/evidence/2026-10-20-PL-11-S2.md), [ci-runbook](docs/implementation/ci-runbook.md). Chưa P05.

**20/10/2026 — PL12-S6 verified scoped engineering, chờ userreview.** Memory study qua lượt Python thật: suite `memory-python` (cục bộ, cần venv) chạy 23 case memory-dev-v1 qua public turn thật Medusa + PostgreSQL + uvicorn + provider double HTTP: giá trị sở thích trong prompt Advisor khớp oracle, đúng 1 lần gọi Advisor, Coordinator/Product/Support không nhận hint, không định danh, `nextState` giống baseline không memory; 23/23 case, 35/35 lượt hỏi. Lần đầu 21/24 do phép kiểm rò rỉ của mình dương tính giả (size M trùng điều kiện demo), đã sửa bằng so baseline. Backend557tests/46suites, 5 mode DB đạt, Python418, tsc/lint đạt; 115 file raw không đổi; dev SELECT7counts0. Provider là double: chưa chứng minh model thật; suite chưa ở CI. [Session30](docs/implementation/sessions/2026-10-20-30-pl12-s6.md), [memory-study](docs/implementation/memory-study.md), [evidence](docs/evidence/2026-10-20-PL-12-S6.md). CI thật đạt (run 39362939875, commit 3641a7d; suite memory-python không chạy trong CI); chưa P05.

**20/10/2026 — PL12-S5 verified scoped engineering, chờ userreview.** Harness memory trên stack thật: suite `memory-cases` (mode mới, có trong job DB của CI) chạy 23 case memory-dev-v1 trên Medusa + PostgreSQL test, sở thích ghi qua HTTP có xác thực (JWT khách + publishable key), quan sát qua `loadSessionMemory`: 23/23 case, 35/35 lượt hỏi khớp oracle, 0 rò chéo chủ/kênh/guest; test chống xanh giả lệch đúng. Backend557tests/46suites, 5 mode DB đạt, Python418, tsc/lint đạt; 115 file raw không đổi; dev SELECT7counts0, DB test 0. Dừng ở envelope trao cho Python (chưa qua Advisor); chưa chấm xếp hạng. Không live/freeze. [Session29](docs/implementation/sessions/2026-10-20-29-pl12-s5.md), [memory-study](docs/implementation/memory-study.md), [evidence](docs/evidence/2026-10-20-PL-12-S5.md). CI thật đạt (run 39361854510, commit c8ba565, gồm memory-cases 24/24 trên runner); chưa P05.

**20/10/2026 — PL12-S4 verified scoped engineering, chờ userreview.** Memory study: 23 dev case `memory-dev-v1` (10 nhóm: opt-in, default-off, withdraw, delete, expiry biên, cô lập chủ, guest, replace, kênh bán, bật lại), validator + mô hình tham chiếu + scorer, `ai:memory-cases`, gắn vào protocol bằng hash. 23/23 case khớp khi replay qua `changePreference`/`expirePreference` thật (CRUD bộ nhớ, đồng hồ giả). Backend557tests/46suites (+36), Python418, tsc/lint đạt; 114 file raw không đổi; dev SELECT7counts0. Chưa có harness chạy hệ thống thật; chưa chấm tác động xếp hạng (chưa có mapping từ vựng preference sang catalog). Không live/freeze. [Session28](docs/implementation/sessions/2026-10-20-28-pl12-s4.md), [memory-study](docs/implementation/memory-study.md), [evidence](docs/evidence/2026-10-20-PL-12-S4.md). CI thật đạt (run 39360569112, commit 556eb47); chưa P05.

**20/10/2026 — PL12-S3 verified scoped engineering, chờ userreview.** B2 (B1 bỏ Advisor riêng) trong runner TypeScript: code composer `no-advisor-composer-v1`, policy-only giữ nguyên, combined gắn passage `partial`, cùng validator, 3 lần gọi model (B1 4). `--configuration B2` + manifest `pl12-b2-split-v1.json` + 1 run offline scripted. Backend521tests/44suites (+12), Python418, tsc/lint đạt; 109 file raw không đổi; dev SELECT7counts0. Phát hiện: manifest B0/B1 cũ đã lệch hash với source (sinh lại trước freeze). Không live/freeze/held-out; runtime Python chưa có B2. [Session27](docs/implementation/sessions/2026-10-20-27-pl12-s3.md), [B2](docs/implementation/b2-ablation.md), [evidence](docs/evidence/2026-10-20-PL-12-S3.md). CI thật đạt (run 39294888571, commit bed0af7); chưa P05.

**20/10/2026 — PL12-S2 verified scoped engineering, chờ userreview.** Protocol `eval-protocol-v1` (draft) trong `docs/report/evaluation-protocol.md`: B0/B1/B2 công bằng (B2 chỉ bỏ Advisor, validator giữ), >=2 run/cấu hình (>=360 run), metric/mẫu số, thống kê theo cụm family, retrieval study và memory study riêng, quy trình freeze. Manifest máy đọc + `ai:protocol check|freeze` (freeze bị từ chối: 14 mục pending). Backend509tests/43suites (+8), Python418, tsc/lint đạt; 109 file raw eval không đổi; dev SELECT7counts0. Không live/freeze/held-out. [Session26](docs/implementation/sessions/2026-10-20-26-pl12-s2.md), [protocol](docs/report/evaluation-protocol.md), [evidence](docs/evidence/2026-10-20-PL-12-S2.md). CI thật đạt (run 39293634972, commit 3670bc7); chưa P05.

**20/10/2026 — PL12-S1 verified scoped engineering, chờ userreview.** Review record `review-record-v1`, validator (join run/case/config/version/raw+case-set hash, trùng, redaction, held-out chỉ mở khi manifest `frozen`), join bất biến, audit sampling >=20% phân tầng, dev candidate chống leakage, CLI `ai:review`. Backend501tests/42suites (+12), Python418, tsc/ai-evals tsc/lint đạt; 109 file raw eval không đổi; dev SELECT7counts0, Docker 16/9/8/7. Không live/review thật; CI thật đạt (run 39292279959, commit 0941226). [Session25](docs/implementation/sessions/2026-10-20-25-pl12-s1.md), [rubric](docs/implementation/review-rubric.md), [evidence](docs/evidence/2026-10-20-PL-12-S1.md). Chưa PL12-S2/P05.

**19/10/2026 — PL11-S1 verified scoped engineering, chờ userreview.** CI scripts `scripts/ci/*` + `.github/workflows/ci.yaml`; local-CI reproduction trong container sạch (Node22, Python3.12.14, frozen lockfiles, test offline): backend489/41suites, Python418, UI8, DB63 test Postgres-only, 10 kiểm tra âm, 2 snapshot tái lập giống nhau. Cleanup exact owned (Docker về 16/9/8/7); dev SELECT7counts0. **Actual CI run đạt 20/10/2026** (repo private khnng-el/my-medusa-store, PR #1, 3/3 job, commit dd55b1b); storefront lint đầy đủ đỏ do code upstream (gate phạm vi AI). [Session24](docs/implementation/sessions/2026-10-19-24-pl11-s1.md), [runbook](docs/implementation/ci-runbook.md), [evidence](docs/evidence/2026-10-19-PL-11-S1.md). Chưa provider-live/PL12.

**15/10/2026 — PL10-S2 verified scoped engineering, chờ userreview.** Backup/restore sang target mới (checksum 12 bảng + Qdrant), vector knowledge rollback, rehearsal rollback bằng migration tổng hợp (additive/breaking), fallback scripted có nhãn, outage provider an toàn và fault backup/restore đã có evidence local rồi cleanup exact owned (Docker về đúng baseline). Backend489tests/41suites, Python418; dev SELECT7counts0. Không hosted/model-live/capacity; readiness chưa phát hiện schema hỏng, nhiều cặp backend+Python và crash-autorestart vẫn mở. [Session23](docs/implementation/sessions/2026-10-15-23-pl10-s2.md), [runbook](docs/implementation/container-runbook.md), [evidence](docs/evidence/2026-10-15-PL-10-S2.md). Chưa PL11.


**15/10/2026 — PL10-S1 verified scoped engineering, chờ userreview.** Stack local owned (Caddy TLS gateway, Medusa+Python sidecar, Postgres, Redis, Qdrant) dựng, chạy scripted turn 4 branch qua gateway, Redis shared admission fail-closed, fault/restart/persistence/rotation, rồi cleanup. Backend487tests/41suites, Python418, tsc/lint/ruff/mypy đạt; dev SELECT7counts0; owned resources=0, inventory khớp baseline. Provider scripted, không model-live/hosted/capacity; nhiều cặp backend+Python và crash-autorestart chưa chứng minh. [Session22](docs/implementation/sessions/2026-10-15-22-pl10-s1.md), [runbook](docs/implementation/container-runbook.md), [evidence](docs/evidence/2026-10-15-PL-10-S1.md). Chưa PL10-S2/PL11.


**14/10/2026 — PL09-S1 verified scoped engineering, chờ userreview.** Docker restart được user cho phép; image ClickHouse truncated đã repair cùng digest và healthIPv4 được sửa. RealLangfuse readiness/authAPI/browser đạt; final10/10telemetry,11traces/136storedspans với4roles/parentage/commit/fault/sharedbudget/replayoriginalmetadata. Backend462tests/38suites/types/guardedlint;607capturedspans/116provider metadata rows privacy đạt. DevSELECT7counts0;3ownednamespaces/state cleaned,17recordedPythonPIDs absent,sharedresource names giữ nguyên. Dashboard đã cleanup; xem screenshots/metadata pilot. Chưa model-live/semanticquality/hosting/PL10/11. [Final receipts](docs/evidence/logs/2026-10-13-pl09-s1/langfuse-20261014-112301/). Các snapshots pending phía dưới là lịch sử trước restart.

**14/10/2026 — PL09-S1 vẫn in_progress:** disk gate đạt (17,42 GiB trống), loopback13090 trống; Docker engine/status timeout15s trên host, RAM/inventory chưa xác minh. Source không đổi nên giữ engineering checks trước, không rerun app tests. Fresh dev SELECT7counts0, 15ownedPythonPIDs absent và privacy335capturedspans/72metadata records đạt; chưa có Langfuse thật/REST/browser. Không pull/up hoặc tạo tài nguyên test mới. Kế tiếp phục hồi Docker → preflight/harness → real traces/browser → cleanup/audits → checkpoint PL09, chưa PL10/11. [Fresh receipts](docs/evidence/logs/2026-10-13-pl09-s1/continuation-20261014-104303/). Restart Docker chưa thực hiện vì có thể tác động Qdrant/dev/shared containers.

**13/10/2026: PL09-S1 vẫn in_progress, dashboard thật còn pending.** Metadata Python/Medusa đã có **418 Python / 461 backend (38 suites) / 8 UI unit**, static/types/guarded lint; **9 telemetry DB/HTTP cases** và **102 relevant regression cases** đạt. Gói Python50files/import/fingerprint parity, captured metadata/privacy/source/dev audits đã có. Dev7catalogcounts0 chỉ đọc. Còn Langfuse readiness/spans REST/browser và final Docker audit: host khoảng2,6GiB, cần≥10GiB và daemon hoạt động. Chưa PL10/11. [Session21](docs/implementation/sessions/2026-10-13-21-pl09-s1.md) · [Evidence](docs/evidence/2026-10-13-PL-09-S1.md)

**Preflight mới 13/10/2026 15:29:** source/runtime giữ nguyên; host còn 2,61 GiB, Docker info timeout sau 10 giây, cổng 13090 trống. Chưa pull/up hoặc chạy lại tests. Audit read-only của DB dev (7 counts bằng 0), tài nguyên test và metadata đã lưu đã có receipt mới. Dashboard/browser/Docker audit vẫn pending; tiếp PL09 sau khi host còn ít nhất 10 GiB và Docker hoạt động. [Fresh evidence](docs/evidence/logs/2026-10-13-pl09-s1/continuation-20261013-082922/)


Quyết định07/10: user chấp thuận **Medusa TypeScript + AI Python/FastAPI/LangGraph Python**. Đợt10 PY01 → PY02 bridge → PY03 provider/retrieval → PY04 checkpoint/memory thay targetJS ở lộ trình dưới. Scope/QA/live/evaluation/report giữ; lịch và giờTS cũ là lịch sử, cần đo remaining sau PY02. [Runbook Python](docs/implementation/python-ai-runbook.md).

Lập 05/10/2026; cập nhật phạm vi 06/10/2026 theo yêu cầu hoàn thiện pipeline và từng agent. Lịch chuẩn 10 tuần tương đương khoảng 2,5 tháng; lịch tập trung 30 ngày là kế hoạch nguồn lực, chưa phải ngày nộp do trường xác nhận.

Điểm bắt đầu: [docs/README.md](docs/README.md). Trạng thái thật: [progress](docs/implementation/progress.md). Thiết kế mở rộng: [complete pipeline](docs/implementation/complete-pipeline.md). Task/file/dependency/DoD/prompt: [master plan](docs/superpowers/plans/2026-10-06-complete-pipeline.md). Kiểm thử: [QA strategy](docs/implementation/testing-strategy.md).

**Snapshot checkpoint20 — 13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](docs/implementation/sessions/2026-10-13-20-pl08-s1.md) [UI evidence](docs/evidence/2026-10-13-PL-08-S1.md) [UI runbook](docs/implementation/storefront-ai-ui-runbook.md).

## Phạm vi đã cập nhật

Bốn vai trò Coordinator/Product/Support/Advisor; LangGraph Python orchestration; Medusa catalog/commerce tools; BM25 và Qdrant semantic retrieval với ingestion/version/delete; memory ngắn hạn, preference dài hạn opt-in và shared state trong lượt; request reservation/replay/quota/validation; UI/E2E; Langfuse; Docker Compose/readiness/backup/restore; CI; B0/B1/B2 cùng guardrails và báo cáo đồ án.

Giữ nguyên source và evidence P00–P03, không reset DB hoặc làm lại từ đầu. Qdrant/local E5 có S1/S2 engineering evidence; Medusa↔Python bridge có PY02 service/DB engineering acceptance với scripted LLM. PY04-T1/T2 đã có checkpoint storage, quyền Medusa và native LangGraph resume trong chế độ PostgreSQL chủ động cấu hình; mặc định vẫn `off`. T3 preference opt-in đã có engineering API/context evidence; full model/UI/operational acceptance còn riêng. PL06-S1/S2 reservation và public Python API có scoped engineering evidence; PL07-S1 trust/security có scoped engineering evidence; full model-live/UI/production, Langfuse và Docker app còn checkpoint riêng. Data thật tìm/chọn sau. Không seed catalog DB dev; fixture integration/demo chỉ DB test/demo riêng đã xác minh. Python AI service là quyết định mới được user chấp thuận07/10; không thêm agent mới, agent giao dịch hoặc hạ tầng phân tán để tăng số lượng thành phần.

PL-01-S1/S2/S3 engineering đã đạt ngày06/10: semantic v2/budget/quantity và handoff v1 trong executor,175unit tests +18DB/process +12HTTP và backend checks; [evidence](docs/evidence/2026-10-06-PL-01-S3.md). Sau PL-01 là P04-T1/AG-01; cập nhật S2 ở đoạn dưới, live acceptance vẫn pending. Estimates lịch vẫn là tổng scope danh nghĩa; chưa đo lại remaining sau AG-01.

Ngày07/10, **PL-04 retrieval/fallback engineering và semantic dev đạt** sau P04-T1/AG-01 engineering + PL-03S1/S2:322unit,11retrieval/19knowledge Qdrant, types/lint/backend+Admin build; dev7counts0/resources sạch.48devqueries BM25 Recall.8611 vs E5 threshold.86 Recall.8333, no-answer12/12 cả hai; giữ BM25 default, vector dev candidate. [Đợt07/prompt AG-02](docs/implementation/sessions/2026-10-07-07-pl04.md), [PL-04 evidence](docs/evidence/2026-10-07-PL-04.md). AG-02-S1 đã thực hiện theo xác nhận, xem mốc mới nhất ở đầu file. Single-host/dev không thay LLM-live/held-out/answer quality; chưa nối vector/chat, product demo/API/UI và persistent app deployment pending.

## Một Coordinator điều hướng chính

**B1 gồm 1 Coordinator + 3 chuyên viên: Product, Support, Advisor.** Coordinator hiểu intent/conditions và chọn `clarify/product/policy/combined`; LangGraph thực thi nhánh đã kiểm tra, điều hành state/budget/deadline. LangGraph/orchestrator là runtime code, không là agent điều hướng thứ hai. Validator là code, không role thứ năm.

Luồng runtime: xác thực/nạp phiên → **Coordinator** → chuyên viên cần thiết → validator → commit/trả lời. Product-only đi Product → Advisor; policy-only đi Support; combined lấy evidence Product+Support rồi Advisor tổng hợp; clarify hỏi lại và kết thúc qua validation. Không bắt mọi lượt gọi đủ bốn role.

Coordinator core hiện đã có P02 evidence và tiếp tục dùng khi hoàn thiện specialists. PL-01-S3 kiểm tra routing contract/core trước P04-T1; AG-04 là nghiệm thu/hardening graph+memory+multi-turn cuối, không phải đợi đến cuối mới có điều hướng. Giữ số roles và quỹ giờ hiện tại.

## Thứ tự hoàn thiện từ hiện trạng

**PL-01 contracts → P04-T1/AG-01 Product → PL-03/04 + AG-02 Support → AG-03 Advisor → PL-02/05 + AG-04 Coordinator → PL-06/P04-T2 → PL-07/P04-T3/PL-08 → PL-09/10/11 → PL-12/P05 → P06/P07.**

Coordinator vẫn đứng đầu luồng runtime. Thứ tự trên là thứ tự hoàn thiện từng chuyên viên với direct harness và evidence, không bắt tất cả câu hỏi gọi đủ bốn vai trò. PL IDs thay EXT IDs đã trao đổi; QA-01…08 xuyên từng task, không cộng thành một dự án thứ hai.

Mỗi AG có engineering gate (contracts/unit/integration áp dụng) và live acceptance (provider/rubric/user review). Thiếu key: tiếp tục nhiệm vụ độc lập sau engineering gate, giữ live gate pending. Full pipeline quality/final freeze cần các live gates và E2E phù hợp.

## Lịch chuẩn 10 tuần cho phạm vi đầy đủ

| Tuần | Công việc | Cổng và hướng dẫn |
|---|---|---|
| 1 | P00 nền sạch, đề cương, requirements/QA | Runtime/DB mới không seed; [P00](docs/implementation/phases/00-foundation.md) |
| 2 | P01 contracts/B0/provider/eval runner | Baseline engineering và live pilot khi có key; [P01](docs/implementation/phases/01-baseline.md) |
| 3–4 | P02/P03 core; PL-01, P04-T1, AG-01 | Product Medusa tools/scoping/negative tests; [master plan](docs/superpowers/plans/2026-10-06-complete-pipeline.md) |
| 5 | PL-03/04, AG-02 | Ingestion/Qdrant/retrieval nguồn versioned, Support acceptance |
| 6 | AG-03, PL-02/05, AG-04 | Advisor grounding, LangGraph bounded state, memory ownership/expiry |
| 7 | PL-06/07, P04-T2/T3, PL-08/09/10/11 | Reliability/UI/E2E, observability, container và CI; tài liệu chuẩn bị cùng tasks |
| 8 | PL-12, P05 | Freeze/held-out B0/B1/B2, retrieval/memory studies riêng, human rubric |
| 9 | P06 | Report/results/limits, diagrams/runbook/slide/demo và requirement evidence |
| 10 | P07 | Regression, fresh Docker environment, restore/rehearsal, release snapshot |

Tuần 7 có tải lớn; sau AG-01 cập nhật quỹ giờ và dịch việc vận hành độc lập sang các buổi trước nếu prerequisites đã đủ. Không gọi subagent hoặc đảo dependency chỉ để khớp bảng lịch. Phạm vi không tự giảm khi mốc trượt.

## Lịch tập trung 30 ngày từ lần tiếp tục hiện tại

R1 là ngày bắt đầu triển khai bản kế hoạch mở rộng, không làm lại P00–P03 đã có evidence. Đây là lịch dự kiến của công việc còn lại; giờ còn cần phải đo lại theo source sau PL-01/AG-01.

| Khoảng | Task tập trung | Đầu ra phải xem |
|---|---|---|
| R1–R6 | PL-01, P04-T1, AG-01 | Product tools/integration, source-grounded dev cases và ước lượng remaining work |
| R7–R12 | PL-03/04, AG-02 | Index/update/delete, retrieval benchmark, Support citations/failures |
| R13–R17 | AG-03, PL-02/05, AG-04 | Advice/routing/state/memory engineering; live acceptance khi có key |
| R18–R22 | PL-06/07, P04-T2/T3, PL-08/09/10/11 | E2E, concurrency/security/faults, dashboard, Docker, CI/runbook |
| R23–R27 | PL-12/P05; viết P06 song song | Frozen experiments/raw failures/metrics/human audit và report |
| R28–R30 | P06/P07 | Fresh setup/restore/regression, hồ sơ và demo bảo vệ |

Provider pilot chạy ngay khi key có, không dồn tất cả tới R23. Data thật phải được chuẩn hóa/versioned/test trước khi đưa vào benchmark; nếu đến muộn, report ghi rõ benchmark demo và giới hạn. Không lấy fixture để tuyên bố hiệu quả trên khách thật.

## Điều chỉnh sau khi đọc bài Mastering DA

Nguồn/selection: [article review](docs/research/mastering-da-multi-agent-review.md). Hoàn thiện từng agent vẫn là hướng chính; các ý được đưa vào subtask hiện có thay vì tăng role:

| Mốc | Nội dung bổ sung | Gate |
|---|---|---|
| R1–R6 / tuần 3–4 | PL-01-S1/S2/S3: business semantics, boundary/quantity tests và agent cards/envelopes | Nghĩa nghiệp vụ/schema/callers thống nhất trước Product adapter acceptance |
| Theo từng AG | Human review record, role metrics/permission/failure | Engineering/live tách; phản hồi trên dev được version hóa |
| R18–R22 / tuần 7 | PL-09-S1 và PL-10-S1/S2: failure taxonomy, staging riêng và rollback rehearsal | Trace→cause, fault/restore/compatibility evidence |
| R23–R27 / tuần 8 | PL-12-S1: feedback/regression/rubric joins | Raw results không sửa, held-out không làm tuning |

10 giờ danh nghĩa thêm so với bản pipeline trước nằm trong PL-01 (+4), PL-09 (+2), PL-10 (+2), PL-12 (+2); bảng giờ hiện tại đã bao gồm, không cộng lại lần hai. Khi implementation source/API khác estimate, cập nhật remaining work, không tự bỏ QA. Song song combined chỉ là experiment sau khi stable, không thay thứ tự phát triển từng agent.

## Ước lượng và xử lý trượt mốc

Kế hoạch ban đầu là 214 giờ. Scope PL thêm khoảng 110 giờ danh nghĩa (khoảng 100–140 giờ), tổng toàn dự án khoảng **324 giờ danh nghĩa / 314–354 giờ theo biến động**. AG/QA hardening tái sử dụng core và tests trong feature, không cộng toàn bộ lần thứ hai. Đây là tổng scope từ đầu, không phải 324 giờ còn lại và không phải giờ thực tế đã dùng.

30 ngày có thể cần tăng giờ tập trung đáng kể; chưa đủ dữ liệu để bảo đảm hoàn tất. Sau PL-01/AG-01 ghi giờ đã dùng/remaining và spike risks. Nếu remaining work vượt quỹ thực tế, báo deadline/nguồn lực cần điều chỉnh; không bỏ evaluation, kiểm thử, memory hoặc vận hành để gọi bản thiếu evidence là hoàn chỉnh.

## P00–P07 và task mở rộng

| Giai đoạn | Scope giữ lại và mở rộng |
|---|---|
| P00/P01 | Nền sạch, B0/contracts/provider/runner; evidence cũ giữ nguyên, live deferred theo quyết định key |
| P02/P03 | Role core/session/BM25 đã có offline/DB evidence; PL-01/02/03/04/05 và AG acceptance bổ sung mức hoàn thiện |
| P04 | Tools/API/UI core + PL-06/07/08; demo fixtures riêng, không seed DB dev |
| P05 | PL-12 + comparison/ablation/rubric/uncertainty; retrieval/memory studies tách để tránh confound |
| P06 | Report/requirements/diagram/setup/slide/demo bao phủ ecosystem và QA |
| P07 | PL-09/10/11 được triển khai trước freeze/release; P07 xác minh fresh setup/backup/restore/CI evidence tương ứng |

Lịch/giờ ở phase files 00–07 và các bảng ban đầu trong spec là provenance kế hoạch cũ. Lịch ở file này và task dependencies ở master plan có ưu tiên cho phần mở rộng.

## Quy tắc và hoàn tất

1. Task có evidence/DoD đúng mức mới được tick; engineering không thay live acceptance.
2. Sau task báo thay đổi, ý nghĩa, QA/evidence, giới hạn và task tiếp; user review tại agent live, UI E2E, frozen evaluation và release.
   Theo yêu cầu07/10, cuối mỗi đợt còn lưu session roadmap/prompt và dừng để người dùng xác nhận tiếp tục, kể cả task độc lập.
3. Dev để tuning, freeze trước held-out. Nếu sửa sau held-out, version run mới và công khai reuse/leakage; không ghi đè kết quả xấu.
4. Không seed/import data dev, dùng DB/collections test riêng; không reset dữ liệu người dùng, không tự commit/push/publish.
5. Quality targets là mục tiêu chưa đo; có model-live results, scope/ownership/failure/restore và fresh-environment evidence mới kết luận tương ứng.
6. Đồ án hoàn tất theo [requirements](docs/implementation/requirements.md), AG/PL/QA gates và rubric trường khi được cung cấp; baseline không bắt buộc thua multi-agent.

## Remaining sau PY03-S1

[Đợt12](docs/implementation/sessions/2026-10-07-12-py03-s1.md) ghi task/evidence/giới hạn và prompt E5/Qdrant PY03-S2. Remaining dự kiến18–27ngày tập trung: vector/lifecycle2–4, checkpoint/memory3–4, reliability/API/UI4–6, security/monitoring/Docker/CI4–6, catalog/evaluation/report5–7. Chưa cam kết deadline; ghi wall-clock/command durations trong evidence, không suy ra tốc độ hoàn thiện đồ án từ automated tests. Model-live/data/E5 acceptance có uncertainty. Catalog demo riêng trước UI/quality; dev sạch không seed. Web vẫn TS, full evaluation/report scope giữ.

## Remaining sau PY03-S2

[Session13](docs/implementation/sessions/2026-10-09-13-py03-s2.md) có roadmap đã làm/prompt PY04-T1. Dự kiến16–23ngày tập trung còn lại: memory/checkpoint3–4;reliability/API/UI4–6;security/monitoring/Compose/CI4–6;catalog/evaluation/report5–7, có thể chồng việc độc lập. Estimate không là deadline cam kết; automated runtime không là effort đồ án. Engineering không phụ thuộc key tiếp tục từng đợt user xác nhận. Chọn data có provenance cho demoDB riêng trước UI/quality; devDB sạch giữ. MộtCoordinator+3roles, không thêm agent; giữ B0/B1/B2 fair comparison/ablation/report scope.

## Checkpoint PY04-T3 — đợt16

T1/T2 durable storage/native resume và T3 opt-in preferences đã có scoped engineering evidence. Đợt tiếp [PL06-S1 theo session16](docs/implementation/sessions/2026-10-09-16-py04-t3.md) làm durable reservation/recovery/quota ở Medusa, bắt đầu bằng AG04 engineering preflight; full routing/live quality vẫn riêng. Sau đó reliability/public API/security → UI/E2E → monitoring/Docker/restore/CI → licensed catalog/model-live → fair frozen B0/B1/B2/retrieval/memory studies → report/slide/demo/release.

Giữ lịch10tuần/2,5tháng và lịch tập trung30ngày, đầy đủ scope. Các estimate remaining ở snapshot đợt12/13 phía trên là lịch sử; chưa có timesheet/effort mới để cam kết ngày nộp hoặc trừ số ngày từ automated runtime. Evidence ghi command durations, không quy đổi thành tốc độ hoàn thành đồ án. Data/domain/license và provider/rubric/UI switch/freeze cần checkpoint riêng; engineering S1 chưa cần key/catalog. Dừng sau mỗi đợt theo xác nhận người dùng.


## Checkpoint PL06-S1 — đợt17

S1 chốt durable quyền thực thi và quota ở Medusa, callback fence, atomic commit/history replay và conservative ambiguity; native SIGKILL giữ original counters/deadline/một charge. [Session17](docs/implementation/sessions/2026-10-11-17-pl06-s1.md). Tiếp theo PL06-S2/P04-T2-S1 public Python API với ownership/safe errors/quota/security HTTP tests, rồi UI/browser E2E. Không tick full PL06/public API hoặc AG04 live từ S1. Các checkpoint cũ là lịch sử, lịch10tuần/30ngày giữ đủ scope.

## Checkpoint PL06-S2 — đợt18

Public Python turn API qua Medusa đã có strict body/auth before parsing, safe errors/replay/quota và local admission. 19 public HTTP cases, public native SIGKILL giữ budget/deadline/receipt, public consent withdrawal đã kiểm chứng. [Session18](docs/implementation/sessions/2026-10-11-18-pl06-s2.md). Tiếp PL07-S1 trust/security trước UI, rồi P04-T3/PL08 chat/settings/browser E2E; không tự chuyển website hoặc áp migration dev. Lịch 10 tuần/30 ngày giữ đủ scope; whole PL06/P04/live/ops chưa đóng.

## Checkpoint20 — PL08-S1 ngày13/10

UI chat/preferences và browser engineering đã có [session20](docs/implementation/sessions/2026-10-13-20-pl08-s1.md). PL09-S1 đã được authorize và có engineering evidence ở [session21](docs/implementation/sessions/2026-10-13-21-pl09-s1.md); dashboard/cleanup đã đạt scopedengineering14/10, dừng checkpoint để userreview. Người dùng review UI theo [ảnh/runbook](docs/implementation/storefront-ai-ui-runbook.md) và trace thật khi có. Tiếp PL10Docker/readiness/private gateway/restore →PL11CI →full combination/provider-live/fairB0/B1/B2 →report/demo. Lịch10tuần/2,5tháng và30ngày tập trung giữ toàn bộ scope; kết quả fixture không đóng live/user/production gates. Không auto-migrate dev/đổi executor.

## Checkpoint22 — PL10-S1 ngày15/10

Container staging/demo local và evidence ở [session22](docs/implementation/sessions/2026-10-15-22-pl10-s1.md), [runbook](docs/implementation/container-runbook.md). Dừng checkpoint để userreview. Tiếp PL10-S2 (backup/restore/rollback, fallback có nhãn) → PL11 CI → full combination/provider-live/fairB0/B1/B2 → report/demo. Blocker mở: nhiều cặp backend+Python (sticky routing hoặc durable lease authority), crash autorestart, hosting/TLS thật. Không auto-migrate dev/đổi executor.

## Checkpoint23 — PL10-S2 ngày15/10

Backup/restore/rollback/fallback local và evidence ở [session23](docs/implementation/sessions/2026-10-15-23-pl10-s2.md), [runbook](docs/implementation/container-runbook.md). Dừng checkpoint để userreview. Tiếp PL11 CI/safe runners → full combination/provider-live/fairB0/B1/B2 → report/demo. Mở: nhiều cặp backend+Python, crash autorestart, readiness theo schema/provider, nhãn mode ở storefront, hosting/TLS thật. Không auto-migrate dev/đổi executor.
