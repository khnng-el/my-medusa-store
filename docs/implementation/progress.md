# Tiến độ thực tế

**22/10/2026 — P06 related work mở rộng (18 nguồn).** Đọc sâu ba nguồn chính qua bản HTML arXiv (τ-bench: định nghĩa và ước lượng pass^k, hạn chế tự nêu; MAST: 3 nhóm và 14 kiểu lỗi, κ 0,88; MT-Bench: định nghĩa thiên lệch, đồng thuận 66/85% so với người 63/81%, các biện pháp) và thêm nguồn cho mua sắm hội thoại (ShoppingBench, Shopping Companion, khách mô phỏng), bộ nhớ (MemGPT), prompt injection (Greshake), thống kê (Field-Welsh, Brown-Cai-DasGupta chưa đối chiếu trang gốc). Công cụ chỉ đọc 100.000 ký tự đầu của hai trang dài; PDF không đọc được. Không phải khảo sát có hệ thống; chưa ai đọc toàn văn. [Evidence](../evidence/2026-10-22-P06-related-work.md), [chương](../report/related-work.md), [backlog](../implementation/backlog.md) BL-14, BL-21. Chưa P07.

**22/10/2026 — P06 related work bản nháp.** [related-work](../report/related-work.md) viết từ 11 nguồn truy cập thật (ReAct, Toolformer, RAG, AutoGen, MetaGPT, Anthropic Building effective agents, LangGraph, WebShop, τ-bench, MAST, LLM-as-judge), **mức đọc tóm tắt**, danh sách tác giả/ngày cần đối chiếu thủ công; τ-bench gợi ý chỉ số nhất quán pass^k (BL-21, chưa làm). Không nguồn nào dùng làm bằng chứng cho chất lượng hệ thống. Còn lại ở P06: kết quả, kết luận (cần held-out). [Evidence](../evidence/2026-10-22-P06-related-work.md), [backlog](../implementation/backlog.md). Chưa P07.

**20/10/2026 — P06 bản nháp phần không cần số liệu mới.** Viết [outline](../report/outline.md), [introduction](../report/introduction.md), [design](../report/design.md), [implementation](../report/implementation.md) (đóng góp so với starter, quy mô, kiểm thử), [limitations](../report/limitations.md), [requirements-matrix](../report/requirements-matrix.md), [error-analysis sơ bộ](../report/error-analysis.md), [demo script](../demo/script.md) và [slide outline](../demo/slide-outline.md); **chưa viết**: [related-work](../report/related-work.md) (cần nguồn thật, BL-14), [results](../report/results.md) và [conclusion](../report/conclusion.md) (cần held-out sau freeze). Không tạo deck/Word/PDF; chưa có rubric của trường. Chưa P07.

**20/10/2026 — Backlog việc hoãn.** Theo yêu cầu chủ dự án (chỉnh sau, ghi lại), các lỗi D1-D5 của pilot, đo dao động/tổng quát hóa, review của người, điều kiện freeze, pricing, gateway ở runtime Python, related work và các việc vận hành được ghi ở [backlog](backlog.md) (BL-01..BL-20, kèm bằng chứng và điều kiện). Chuyển sang P06 phần không cần số liệu mới.

**20/10/2026 — PL12-S12 dev iteration 1, chờ userreview.** Sửa C1-C3 trên dev (server điền tham số `catalog_search`; bước cuối Product bỏ qua nội dung; chấp nhận đúng một hàng rào ``` quanh JSON; hướng dẫn từ vựng catalog trong mô tả tool dùng chung + prompt Coordinator/B0; `coordinator-v3`, `product-v3`, `b0-v3`). Lặp pilot trên cùng 10 case (một lần chạy, **trong mẫu**): đạt ràng buộc cứng B0 8/10, B1 7/10, B2 7/10 (trước 3/5/5), sổ 195/300. Còn lỗi: D1 Coordinator trả `attributes` dạng chuỗi (rất có thể do lời văn của mình, chưa sửa để mã khớp với trạng thái đã đo), D2 truy vấn hội không diễn đạt được hai sản phẩm (cần quyết định thiết kế), D3 timeout 20 s, D4/D5 lỗi riêng của B0. Chưa kết luận gì về cấu hình nào tốt hơn. [Evidence](../evidence/2026-10-20-PL-12-S12.md). Chưa CI run cho commit này; chưa P05.

**20/10/2026 — PL12-S11 công cụ chẩn đoán và tổng hợp nhiều lần chạy, chờ userreview.** `RecordingProvider` lưu tối đa 8 trao đổi đã làm sạch (60 ký tự đầu system prompt, tên tool, đầu vào/ra cắt, mã lỗi an toàn) vào trường `diagnostics` của lượt lỗi hoặc không đạt ràng buộc cứng; lượt đạt không có. `ai:pilot-summary` tổng hợp nhiều lần chạy theo cấu hình (tỷ lệ đạt từng lần, số lần gọi, case không ổn định, `instabilityMeasured`), chỉ đọc, từ chối held-out. Không gọi model (sổ vẫn 110/300). Backend589tests/49suites (+9), tsc/lint đạt; 129 file raw không đổi. Chạy lặp tốn khoảng 82 lần gọi/lượt, sổ còn 190: cần bạn quyết định nâng trần hay sửa C1-C3 trước. [Evidence](../evidence/2026-10-20-PL-12-S11.md). Chưa CI run cho commit này; chưa P05.

**20/10/2026 — PL12-S10 phân tích lỗi pilot, chờ review của người.** Chạy lại 7 lượt lỗi có ghi đầu vào/đầu ra (25 lần gọi, sổ 110/300): kết quả một lần chạy dao động (2/7 lượt đổi từ lỗi sang đạt khi chạy lại); nguyên nhân gốc có bằng chứng: C1 tìm catalog rỗng do truy vấn quá cụ thể/dịch tiếng Anh (cả B0 lẫn B1), C2 model không chép đúng tham số tool tin cậy (validator đòi bằng từng trường), C3 bước cuối của Product không trả JSON thuần dù có `response_format`, C4 chạm trần 4 lần gọi do thử lại truy vấn; lỗi gateway = 0. Đề xuất sửa (chưa làm, cần đồng ý) và danh sách review cho người; không ghi review record `llm-judge` vì nguyên nhân của lượt pilot chưa quan sát trực tiếp. [Evidence](../evidence/2026-10-20-PL-12-S10.md). Chưa CI run cho commit này; chưa P05.

**20/10/2026 — PL12-S9 smoke và pilot dev qua gateway, chờ userreview.** Smoke 3/3 đạt (JSON, tool call, tool-result, có usage; gateway báo `deepseek-v4.1-flash`). Pilot dev B0/B1/B2 trên cùng 10 case (một lần chạy, chưa tinh chỉnh, held-out không chạy): đạt ràng buộc cứng 3/5/5 trên 10, 28/31/23 lần gọi; lỗi B1/B2 tập trung ở agent Product/Coordinator không qua validator chặt (tín hiệu tinh chỉnh dev, không phải lỗi gateway: lỗi mạng/auth/upstream = 0). Đã dùng 85/300 lần gọi (sổ `ai-evals/budget/gateway-ledger.jsonl`). **Không phải kết quả đánh giá**: n=10, nhiễu lớn, chưa review người. [Evidence](../evidence/2026-10-20-PL-12-S9.md), [runbook](live-pilot-runbook.md). Chưa CI run cho commit này; chưa P05.

**20/10/2026 — PL12-S9 chuẩn bị live pilot, chờ key.** Provider OpenAI-compatible cho gateway `9router.pmai.space/v1` (URL https/DNS/`/v1`, model allowlist 3 ID, không redirect, không trường riêng DeepSeek), sổ đếm lần gọi bền vững `ai-evals/budget/gateway-ledger.jsonl` với trần bắt buộc 300 (đếm cả lỗi/retry, kiểm trước khi gọi, không chứa key/nội dung), ghi model do gateway báo, loader `.env.gateway` (gitignore), nối runner và `ai:gateway-smoke`. Model chính `alitp-intl/deepseek-v4.1-flash`. Backend580tests/48suites (+14), tsc/lint đạt; chưa có lần gọi thật; pricing chưa xác minh. [Session35](sessions/2026-10-20-35-pl12-s9.md), [runbook](live-pilot-runbook.md). Chờ `.env.gateway`; chưa P05.

**20/10/2026 — PL12-S8 verified scoped engineering, chờ userreview.** B2 chạy được cùng checkpoint native: `safe_graph.py` chọn nút B2 theo cấu hình nhưng **giữ nguyên tên node/bước** (schema lưu trữ không đổi); binding đã ký kiểm theo cấu hình trước khi đụng lưu trữ; fingerprint thêm `configuration` chỉ khi B2. Stack thật (suite `python-b2-native`, 4/4, DB checkpoint riêng): product 3/2, combined 3/3 (`partial`), policy 3/1, clarify 1/0, không có lượt gọi advisor, checkpoint chỉ lưu tiến trình. 11 mode Python (154 test) và 5 mode DB đạt; backend566tests/47suites, Python439, tsc/lint/ruff/mypy đạt; 115 file raw không đổi; dev SELECT7counts0. Provider double, chưa live. [Session34](sessions/2026-10-20-34-pl12-s8.md), [b2-ablation](b2-ablation.md), [evidence](../evidence/2026-10-20-PL-12-S8.md). CI thật đạt (run 39385484841, commit e302017, gồm python-b2-native trên runner); chưa P05.

**20/10/2026 — PL11-S3 verified scoped engineering, chờ userreview.** Nâng `actions/checkout` v7.0.1, `setup-node` v7.0.0, `setup-python` v7.0.0 (pin SHA, `using: node24`): run 39368958112 đạt 4/4 job, 0 cảnh báo Node 20. Thử cache kho pnpm rồi gỡ: khôi phục 13-20 s ≈ phần cài tiết kiệm (31-33 s xuống 14-19 s), lần miss tốn thêm 8-10 s lưu, nhỏ hơn dao động giữa các lần chạy. actionlint sạch, 0 secrets. [Session33](sessions/2026-10-20-33-pl11-s3.md), [evidence](../evidence/2026-10-20-PL-11-S3.md), [ci-runbook](ci-runbook.md). CI thật của cấu hình cuối đạt (run 39370530795, commit 7524d1a, 4/4 job, 0 cảnh báo Node 20); chưa P05.

**20/10/2026 — PL12-S7 verified scoped engineering, chờ userreview.** B2 (B1 bỏ Advisor riêng) ở runtime Python production: cấu hình triển khai `AI_RUNTIME_CONFIGURATION`/`AI_PYTHON_CONFIGURATION` (mặc định B1), composer `no-advisor-composer-v1`, đồ thị B2, header `x-ai-configuration` kiểm hai phía, session theo cấu hình, B2 bị từ chối cùng checkpoint native. Stack thật (suite `python-b2`, 7/7): product 3 model/2 tool, combined 3/3 nguồn `partial`, policy/clarify giống B1, không có lượt gọi advisor, lệch cấu hình bị chặn cả hai phía. 10/10 mode Python (151 test) và 5 mode DB đạt khi Medusa nay luôn gửi header. Backend566tests/47suites, Python429, tsc/lint/ruff/mypy đạt; 115 file raw không đổi; dev SELECT7counts0. Provider double, chưa live; chưa port sang checkpoint native. [Session32](sessions/2026-10-20-32-pl12-s7.md), [b2-ablation](b2-ablation.md), [evidence](../evidence/2026-10-20-PL-12-S7.md). CI thật đạt (run 39368067286, commit 551806c, gồm python-b2 trên runner); chưa P05.

**20/10/2026 — PL11-S2 verified scoped engineering, chờ userreview.** Job CI `db-python` (`scripts/ci/db-python.sh`): 9 suite khởi động service Python thật (python-bridge, python-policy, python-memory, turn-reservation, public-turn, python-checkpoint, python-memory-runtime, turn-reservation-runtime, memory-python; 144 test) với Postgres service và provider double loopback. Chạy cục bộ 9/9 rồi trên runner thật: run 39363673002, commit 941296d, 4/4 job đạt, log xác nhận đủ 144 test. Loại `storefront-ui` (Playwright) và `telemetry` (Docker/Langfuse). actionlint sạch, 0 secrets; DB test/checkpoint 0, Docker 16/9/8/7, dev SELECT7counts0. [Session31](sessions/2026-10-20-31-pl11-s2.md), [evidence](../evidence/2026-10-20-PL-11-S2.md), [ci-runbook](ci-runbook.md). Chưa P05.

**20/10/2026 — PL12-S6 verified scoped engineering, chờ userreview.** Memory study qua lượt Python thật: suite `memory-python` (cục bộ, cần venv) chạy 23 case memory-dev-v1 qua public turn thật Medusa + PostgreSQL + uvicorn + provider double HTTP: giá trị sở thích trong prompt Advisor khớp oracle, đúng 1 lần gọi Advisor, Coordinator/Product/Support không nhận hint, không định danh, `nextState` giống baseline không memory; 23/23 case, 35/35 lượt hỏi. Lần đầu 21/24 do phép kiểm rò rỉ của mình dương tính giả (size M trùng điều kiện demo), đã sửa bằng so baseline. Backend557tests/46suites, 5 mode DB đạt, Python418, tsc/lint đạt; 115 file raw không đổi; dev SELECT7counts0. Provider là double: chưa chứng minh model thật; suite chưa ở CI. [Session30](sessions/2026-10-20-30-pl12-s6.md), [memory-study](memory-study.md), [evidence](../evidence/2026-10-20-PL-12-S6.md). CI thật đạt (run 39362939875, commit 3641a7d; suite memory-python không chạy trong CI); chưa P05.

**20/10/2026 — PL12-S5 verified scoped engineering, chờ userreview.** Harness memory trên stack thật: suite `memory-cases` (mode mới, có trong job DB của CI) chạy 23 case memory-dev-v1 trên Medusa + PostgreSQL test, sở thích ghi qua HTTP có xác thực (JWT khách + publishable key), quan sát qua `loadSessionMemory`: 23/23 case, 35/35 lượt hỏi khớp oracle, 0 rò chéo chủ/kênh/guest; test chống xanh giả lệch đúng. Backend557tests/46suites, 5 mode DB đạt, Python418, tsc/lint đạt; 115 file raw không đổi; dev SELECT7counts0, DB test 0. Dừng ở envelope trao cho Python (chưa qua Advisor); chưa chấm xếp hạng. Không live/freeze. [Session29](sessions/2026-10-20-29-pl12-s5.md), [memory-study](memory-study.md), [evidence](../evidence/2026-10-20-PL-12-S5.md). CI thật đạt (run 39361854510, commit c8ba565, gồm memory-cases 24/24 trên runner); chưa P05.

**20/10/2026 — PL12-S4 verified scoped engineering, chờ userreview.** Memory study: 23 dev case `memory-dev-v1` (10 nhóm: opt-in, default-off, withdraw, delete, expiry biên, cô lập chủ, guest, replace, kênh bán, bật lại), validator + mô hình tham chiếu + scorer, `ai:memory-cases`, gắn vào protocol bằng hash. 23/23 case khớp khi replay qua `changePreference`/`expirePreference` thật (CRUD bộ nhớ, đồng hồ giả). Backend557tests/46suites (+36), Python418, tsc/lint đạt; 114 file raw không đổi; dev SELECT7counts0. Chưa có harness chạy hệ thống thật; chưa chấm tác động xếp hạng (chưa có mapping từ vựng preference sang catalog). Không live/freeze. [Session28](sessions/2026-10-20-28-pl12-s4.md), [memory-study](memory-study.md), [evidence](../evidence/2026-10-20-PL-12-S4.md). CI thật đạt (run 39360569112, commit 556eb47); chưa P05.

**20/10/2026 — PL12-S3 verified scoped engineering, chờ userreview.** B2 (B1 bỏ Advisor riêng) trong runner TypeScript: code composer `no-advisor-composer-v1`, policy-only giữ nguyên, combined gắn passage `partial`, cùng validator, 3 lần gọi model (B1 4). `--configuration B2` + manifest `pl12-b2-split-v1.json` + 1 run offline scripted. Backend521tests/44suites (+12), Python418, tsc/lint đạt; 109 file raw không đổi; dev SELECT7counts0. Phát hiện: manifest B0/B1 cũ đã lệch hash với source (sinh lại trước freeze). Không live/freeze/held-out; runtime Python chưa có B2. [Session27](sessions/2026-10-20-27-pl12-s3.md), [B2](b2-ablation.md), [evidence](../evidence/2026-10-20-PL-12-S3.md). CI thật đạt (run 39294888571, commit bed0af7); chưa P05.

**20/10/2026 — PL12-S2 verified scoped engineering, chờ userreview.** Protocol `eval-protocol-v1` (draft) trong `../report/evaluation-protocol.md`: B0/B1/B2 công bằng (B2 chỉ bỏ Advisor, validator giữ), >=2 run/cấu hình (>=360 run), metric/mẫu số, thống kê theo cụm family, retrieval study và memory study riêng, quy trình freeze. Manifest máy đọc + `ai:protocol check|freeze` (freeze bị từ chối: 14 mục pending). Backend509tests/43suites (+8), Python418, tsc/lint đạt; 109 file raw eval không đổi; dev SELECT7counts0. Không live/freeze/held-out. [Session26](sessions/2026-10-20-26-pl12-s2.md), [protocol](../report/evaluation-protocol.md), [evidence](../evidence/2026-10-20-PL-12-S2.md). CI thật đạt (run 39293634972, commit 3670bc7); chưa P05.

**20/10/2026 — PL12-S1 verified scoped engineering, chờ userreview.** Review record `review-record-v1`, validator (join run/case/config/version/raw+case-set hash, trùng, redaction, held-out chỉ mở khi manifest `frozen`), join bất biến, audit sampling >=20% phân tầng, dev candidate chống leakage, CLI `ai:review`. Backend501tests/42suites (+12), Python418, tsc/ai-evals tsc/lint đạt; 109 file raw eval không đổi; dev SELECT7counts0, Docker 16/9/8/7. Không live/review thật; CI thật đạt (run 39292279959, commit 0941226). [Session25](sessions/2026-10-20-25-pl12-s1.md), [rubric](review-rubric.md), [evidence](../evidence/2026-10-20-PL-12-S1.md). Chưa PL12-S2/P05.

**19/10/2026 — PL11-S1 verified scoped engineering, chờ userreview.** CI scripts `scripts/ci/*` + `.github/workflows/ci.yaml`; local-CI reproduction trong container sạch (Node22, Python3.12.14, frozen lockfiles, test offline): backend489/41suites, Python418, UI8, DB63 test Postgres-only, 10 kiểm tra âm, 2 snapshot tái lập giống nhau. Cleanup exact owned (Docker về 16/9/8/7); dev SELECT7counts0. **Actual CI run đạt 20/10/2026** (repo private khnng-el/my-medusa-store, PR #1, 3/3 job, commit dd55b1b); storefront lint đầy đủ đỏ do code upstream (gate phạm vi AI). [Session24](sessions/2026-10-19-24-pl11-s1.md), [runbook](ci-runbook.md), [evidence](../evidence/2026-10-19-PL-11-S1.md). Chưa provider-live/PL12.

**15/10/2026 — PL10-S2 verified scoped engineering, chờ userreview.** Backup/restore sang target mới (checksum 12 bảng + Qdrant), vector knowledge rollback, rehearsal rollback bằng migration tổng hợp (additive/breaking), fallback scripted có nhãn, outage provider an toàn và fault backup/restore đã có evidence local rồi cleanup exact owned (Docker về đúng baseline). Backend489tests/41suites, Python418; dev SELECT7counts0. Không hosted/model-live/capacity; readiness chưa phát hiện schema hỏng, nhiều cặp backend+Python và crash-autorestart vẫn mở. [Session23](../implementation/sessions/2026-10-15-23-pl10-s2.md), [runbook](../implementation/container-runbook.md), [evidence](../evidence/2026-10-15-PL-10-S2.md). Chưa PL11.


**15/10/2026 — PL10-S1 verified scoped engineering, chờ userreview.** Stack local owned (Caddy TLS gateway, Medusa+Python sidecar, Postgres, Redis, Qdrant) dựng, chạy scripted turn 4 branch qua gateway, Redis shared admission fail-closed, fault/restart/persistence/rotation, rồi cleanup. Backend487tests/41suites, Python418, tsc/lint/ruff/mypy đạt; dev SELECT7counts0; owned resources=0, inventory khớp baseline. Provider scripted, không model-live/hosted/capacity; nhiều cặp backend+Python và crash-autorestart chưa chứng minh. [Session22](../implementation/sessions/2026-10-15-22-pl10-s1.md), [runbook](../implementation/container-runbook.md), [evidence](../evidence/2026-10-15-PL-10-S1.md). Chưa PL10-S2/PL11.


**14/10/2026 — PL09-S1 verified scoped engineering, chờ userreview.** Docker restart được user cho phép; image ClickHouse truncated đã repair cùng digest và healthIPv4 được sửa. RealLangfuse readiness/authAPI/browser đạt; final10/10telemetry,11traces/136storedspans với4roles/parentage/commit/fault/sharedbudget/replayoriginalmetadata. Backend462tests/38suites/types/guardedlint;607capturedspans/116provider metadata rows privacy đạt. DevSELECT7counts0;3ownednamespaces/state cleaned,17recordedPythonPIDs absent,sharedresource names giữ nguyên. Dashboard đã cleanup; xem screenshots/metadata pilot. Chưa model-live/semanticquality/hosting/PL10/11. [Final receipts](../evidence/logs/2026-10-13-pl09-s1/langfuse-20261014-112301/). Các snapshots pending phía dưới là lịch sử trước restart.

**14/10/2026 — PL09-S1 vẫn in_progress:** disk gate đạt (17,42 GiB trống), loopback13090 trống; Docker engine/status timeout15s trên host, RAM/inventory chưa xác minh. Source không đổi nên giữ engineering checks trước, không rerun app tests. Fresh dev SELECT7counts0, 15ownedPythonPIDs absent và privacy335capturedspans/72metadata records đạt; chưa có Langfuse thật/REST/browser. Không pull/up hoặc tạo tài nguyên test mới. Kế tiếp phục hồi Docker → preflight/harness → real traces/browser → cleanup/audits → checkpoint PL09, chưa PL10/11. [Fresh receipts](../evidence/logs/2026-10-13-pl09-s1/continuation-20261014-104303/). Restart Docker chưa thực hiện vì có thể tác động Qdrant/dev/shared containers.

**13/10/2026: PL09-S1 vẫn in_progress, dashboard thật còn pending.** Metadata Python/Medusa đã có **418 Python / 461 backend (38 suites) / 8 UI unit**, static/types/guarded lint; **9 telemetry DB/HTTP cases** và **102 relevant regression cases** đạt. Gói Python50files/import/fingerprint parity, captured metadata/privacy/source/dev audits đã có. Dev7catalogcounts0 chỉ đọc. Còn Langfuse readiness/spans REST/browser và final Docker audit: host khoảng2,6GiB, cần≥10GiB và daemon hoạt động. Chưa PL10/11. [Session21](sessions/2026-10-13-21-pl09-s1.md) · [Evidence](../evidence/2026-10-13-PL-09-S1.md) · [Observability](observability.md)

**Preflight mới 13/10/2026 15:29:** source/runtime giữ nguyên; host còn 2,61 GiB, Docker info timeout sau 10 giây, cổng 13090 trống. Chưa pull/up hoặc chạy lại tests. Audit read-only của DB dev (7 counts bằng 0), tài nguyên test và metadata đã lưu đã có receipt mới. Dashboard/browser/Docker audit vẫn pending; tiếp PL09 sau khi host còn ít nhất 10 GiB và Docker hoạt động. [Fresh evidence](../evidence/logs/2026-10-13-pl09-s1/continuation-20261013-082922/)


**Snapshot checkpoint20 — 13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](sessions/2026-10-13-20-pl08-s1.md) [UI evidence](../evidence/2026-10-13-PL-08-S1.md) [UI runbook](storefront-ai-ui-runbook.md).

Snapshot lịch sử 09/10/2026: **PY04-T3 opt-in preferences đạt engineering cục bộ**. 365 Python/418 TS unit,18API+13runtime memory cases,20T2+10PY02+8PY03-S1 regressions, source/wheel21storage+5native mỗi loại,ruff/mypy46files/types/Medusa lint/package/audits đạt. 49packagedfiles khớp;26testDBnames/18possibletemplates/44PIDs audit không residual,dev7catalogcounts0. T1/T2/T3 scoped engineering đã có; full native+vector+memory/AG04 live/UI/ops giữ riêng, không đóng whole PY04 từ T3. Memory/checkpoint mặc định `off`, BM25. **Đợt kế PL06-S1** durable Medusa reservation/recovery/quota boundary, kèm AG04 engineering preflight. [Session16/prompt S1](sessions/2026-10-09-16-py04-t3.md), [evidence T3](../evidence/2026-10-09-PY-04-T3.md), [memory runbook](python-memory-runbook.md).

## Quy ước

`planned`: chưa chạy. `in_progress`: đang thực hiện. `blocked`: thiếu điều kiện cụ thể. `verified`: đã có evidence và đạt Definition of Done. Hậu tố `(offline)` chỉ xác nhận phạm vi unit/scripted, không đạt toàn bộ live DoD của phase. Cột evidence để `chưa có` đến khi kiểm tra thực sự; không ghi kết quả dự kiến vào cột này.

## Baseline đã biết

- Source chính thức Medusa 2.19.0, commit `b08e6d9d3a8b75de2902e8a0cf4f9f179237b40c`.
- Root pnpm 10.11.1, Next.js 15.5.21; storefront tồn tại.
- Dependency cài bằng Corepack pnpm 10.11.1. S2 thêm backend @huggingface/transformers3.8.1 và package scripts; pnpm cập nhật lockfile/transitive snapshots, không hand-edit. Root/storefront declared dependencies giữ nguyên.
- DB local đang dùng `medusa_ai_dev_20261005_clean`, schema migration bằng `--skip-scripts`; product/variant/region/inventory bằng 0.
- Backend/Admin và storefront bootstrap/build/typecheck đã kiểm chứng. Lint storefront có 10 lỗi baseline và 3 warnings; không báo all checks pass.
- P00 có bootstrap key/channel cấu hình. P01/P02/P03-T1 có contracts/fixtures, 4 vai trò B1, BM25 và runner offline. P03-T2/T3 có conversation module/migration, session API/ownership/retention/idempotent storage và DB/HTTP/process tests. Medusa adapters có S2 và Product branch có S3 scripted/DB engineering acceptance; chưa provider thật/chat UI. Xem [local setup](local-setup.md) và [AI runbook](../../ai-evals/README.md).
- Backup cũ ở `/Users/ngockhanh/Documents/my-medusa-store-backup-20261005`; không tự dùng lại.

## Chuyển AI sang Python — quyết định 07/10/2026

Theo yêu cầu mới, Medusa/Next.js vẫn TypeScript; agents/orchestration/grounding/retrieval target Python. Bảo toàn117TSsource/dependency files làm baseline; không coi evidence TS service như Python service acceptance. Không reset DB hoặc seed. [Design](../superpowers/specs/2026-10-07-python-ai-service-design.md), [task plan](../superpowers/plans/2026-10-07-py01-ai-service.md).

| Task | Nội dung | Trạng thái | Evidence / tiếp theo |
|---|---|---|---|
| PY01-T1 | Pydantic contracts/grounding/money +32TSgolden probes | verified software;31tests | [evidence](../evidence/2026-10-07-PY-01.md) |
| PY01-T2 |4agents/stateless LangGraph/shared budget/trace isolation | verified offline;35tests/4branch smoke | [runbook](python-ai-runbook.md) |
| PY01-T3 |FastAPI internalauth/ASGI/startup HTTP/package/docs | verified scoped;24ASGI/90Python total +375TS;dev7counts0 | [đợt10](sessions/2026-10-07-10-py01.md) |
| PY02 | Medusa↔Python authenticated read-only tools/session-response bridge | verified engineering; model scripted | [đợt 11](sessions/2026-10-07-11-py02.md), [evidence](../evidence/2026-10-07-PY-02.md) |
| PY03 |Python provider/BM25/E5/Qdrant migration +live pilot khi key có | in_progress quality;S1/S2 engineering verified | [session13](sessions/2026-10-09-13-py03-s2.md); BM25default, live pending |
| PY03-S1-T1 |DeepSeek bounded HTTP provider/shared retry budget | verified offline;35provider tests | [evidence](../evidence/2026-10-07-PY-03-S1.md) |
| PY03-S1-T2 |BM25/scoped snapshot/hash parity | verified offline;36dev rankings parity | [runbook](python-provider-policy-runbook.md) |
| PY03-S1-T3 |Medusa attest/citation commit +production factory/readiness/cleanup | verified engineering;8policy integration | [evidence](../evidence/2026-10-07-PY-03-S1.md) |
| PY03-S1-T4 |Regression/package/resource/source/docs audit | verified;199Python/398TS/8policy+10bridge;dev7counts0 | [session12](sessions/2026-10-07-12-py03-s1.md) |
| PY03-S2 |Python E5/Qdrant ingest/update/delete/freshness/GC/benchmark | verified single-host engineering/dev | [evidence](../evidence/2026-10-09-PY-03-S2.md) |
| PY03-S2-T1 |E5 CPU/pinned artifacts/runtime/prefix/token/pooling/cancellation | verified;real ONNX | [runbook](python-vector-runbook.md) |
| PY03-S2-T2 |Owned index/history/stage/activation/delete/retire/GC/CLI/shared lock | verified;real Qdrant lifecycle/restart/faults | [evidence](../evidence/2026-10-09-PY-03-S2.md) |
| PY03-S2-T3 |Async runtime/vector mode/Medusa index authority/lock through commit | verified;10vector service tests | [session13](sessions/2026-10-09-13-py03-s2.md) |
| PY03-S2-T4 |36devqueries/regression/package/audits/docs | verified;255Python/406TS;dev7counts0 | [evidence](../evidence/2026-10-09-PY-03-S2.md) |
| PY04 | Durable checkpoint/owner authority/memory/Coordinator | in_progress; T1/T2/T3 scoped engineering verified; full native+vector+memory/Coordinator/live/ops còn riêng | [checkpoint](python-checkpoint-runbook.md), [memory](python-memory-runbook.md) |
| PY04-T1.1 |Safe schema/authority/ports + memory/delete boundary | verified offline;53new tests | [design](../superpowers/specs/2026-10-09-py04-t1-checkpoint-design.md) |
| PY04-T1.2 |Own PostgreSQL migration/replay/CAS/usage/TTL/delete | verified storage engineering | [evidence](../evidence/2026-10-09-PY-04-T1.md) |
| PY04-T1.3 |Restart/parallel/fault/regression/package/source/dev/resource audits | verified;308Python/406TS/21DBgroups;39artifactfiles/dev7counts0 | [ledger](../evidence/logs/2026-10-09-py04-t1/check-results.json) |
| PY04-T1.4 |Docs/progress/ROADMAP/session/checkpoint/next prompt | verified;dừng trước T2 | [session14](sessions/2026-10-09-14-py04-t1.md) |
| PY04-T2.1 |Execution/deletion seals, safe native cursor, runtime/settings fingerprint | verified; strict contracts và cross-language signatures | [design](../superpowers/specs/2026-10-09-py04-t2-resume-design.md) |
| PY04-T2.2 |SQL002/fenced claim/heartbeat/durable charges/native saver | verified; 21 storage +5 native DB groups source/wheel | [evidence T2](../evidence/2026-10-09-PY-04-T2.md) |
| PY04-T2.3 |Medusa fresh authority/receipt/scoped delete/Python wiring | verified engineering; 20 service cases, 2 SIGKILL resumes | [service log](../evidence/logs/2026-10-09-py04-t2/t23-service-release.log) |
| PY04-T2.4 |Regressions/package/hash/resource/docs/checkpoint | verified; 341Python/410TS/48packagedfiles/dev7counts0 | [session15](sessions/2026-10-09-15-py04-t2.md), [ledger](../evidence/logs/2026-10-09-py04-t2/check-results.json) |
| PY04-T3 | Customer opt-in preferences/consent/version/TTL/lifecycle | verified scoped engineering; UI/model-live/ops còn riêng | [evidence T3](../evidence/2026-10-09-PY-04-T3.md) |
| PY04-T3.1 | Strict TS/Python allowlist/config/schema/transient Advisor context | verified TDD; current conditions giữ nguyên | [design](../superpowers/specs/2026-10-09-py04-t3-memory-design.md) |
| PY04-T3.2 | Medusa persistence/migration/authenticated API/CAS/lifecycle/cleanup | verified; 18 real Medusa/PG/HTTP cases gồm reload và row-lock race | [API log](../evidence/logs/2026-10-09-py04-t3/memory-db-api-final-corrected.log) |
| PY04-T3.3 | Bridge/fresh memory authority/native inputDigest/atomic commit/no-reset | verified; 13 real runtime cases, native/stateless/SIGKILL/withdrawal | [service log](../evidence/logs/2026-10-09-py04-t3/t33-service-green.log) |
| PY04-T3.4 | Regression/static/artifact/source/resource/docs/checkpoint | verified; 365Python/418TS/49packagedfiles/dev7counts0; self-review | [session16](sessions/2026-10-09-16-py04-t3.md), [ledger](../evidence/logs/2026-10-09-py04-t3/check-results.json) |

Source TS AG01/02/03 evidence giữ như baseline lịch sử. Python real commerce bridge có PY02 engineering acceptance; AG role quality/retrieval provider-live chưa nghiệm thu; full PL02/AG04/QA03/QA08 không tick từ offline graph. Sau PY02–04 tiếp PL06/P04-T2/API/UI/security/monitoring/Docker/CI/fair eval/report, không giảm phạm vi. Migration thêm effort, estimates TS cũ chưa là remaining Python work.

## Backlog triển khai

| Task | Nội dung | Phụ thuộc | Trạng thái | Evidence |
|---|---|---|---|---|
| P00-T1 | Git/workspace/runtime/dependency | Không | verified | [evidence](../evidence/2026-10-05-P00-T1.md) |
| P00-T2 | DB phát triển mới và cấu hình local | P00-T1 | verified | [evidence](../evidence/2026-10-05-P00-T2.md) |
| P00-T3 | Migration/smoke nền chưa seed | P00-T2 | verified | [evidence và giới hạn](../evidence/2026-10-05-P00-T3.md) |
| P01-T1 | Contracts và fixtures/provenance | P00 | verified | [evidence](../evidence/2026-10-05-P01-T1.md) |
| P01-T2 | Provider/usage/budget + pilot thật | P01-T1 | in_progress (offline verified, live deferred) | [offline evidence](../evidence/2026-10-05-P01-T2.md) |
| P01-T3 | Tools, B0 và eval runner dev | P01-T2 | in_progress (offline verified, live pending) | [evidence](../evidence/2026-10-05-P01-T3.md) |
| P02-T1 | Coordinator và routing state | P01 offline | verified (unit/offline) | [evidence](../evidence/2026-10-06-P02-T1.md) |
| P02-T2 | Product specialist và Advisor | P02-T1 | verified (unit/offline) | [evidence](../evidence/2026-10-06-P02-T2.md) |
| P02-T3 | Validation, trace, giới hạn/handoff | P02-T2 | verified (offline), live pending | [evidence](../evidence/2026-10-06-P02-T3.md) |
| P03-T1 | Knowledge retrieval và Support | P02 offline | verified (offline), live pending | [evidence](../evidence/2026-10-06-P03-T1.md) |
| P03-T2 | Conversation module/migration/service | P03-T1 | verified (DB/process), provider/UI pending | [evidence](../evidence/2026-10-06-P03-T2.md) |
| P03-T3 | Ownership và multi-turn integration | P03-T2 | verified (HTTP/DB), provider/UI pending | [evidence](../evidence/2026-10-06-P03-T3.md) |
| P04-T1 | Medusa adapters + fixture DB test riêng | P03 engineering, PL-01 | in_progress; S1–S3 verified, public demo script pending | [S2](../evidence/2026-10-07-P04-T1-S2.md), [S3](../evidence/2026-10-07-P04-T1-S3.md) |
| P04-T2 | Workflow/endpoint/quota | P04-T1, PL-06 | in_progress; API và PL07-S1 scoped engineering verified; UI/ops/full quality riêng | [S2](../evidence/2026-10-11-PL-06-S2.md), [security](../evidence/2026-10-12-PL-07-S1.md) |
| P04-T3 | Chat UI/server action + live E2E | P04-T2 | scoped UI engineering verified; user/live pending | [session20](sessions/2026-10-13-20-pl08-s1.md) |
| P05-T1 | Cases/rubric và freeze manifest | P04 live E2E, AG live gates, PL-12 | planned | chưa có |
| P05-T2 | Runs B0/B1/B2 và scoring | P05-T1 | planned | chưa có |
| P05-T3 | Metrics/uncertainty/error analysis | P05-T2 | planned | chưa có |
| P06-T1 | Báo cáo và requirement evidence | P05 | planned | chưa có |
| P06-T2 | Setup/runbook/slide/demo | P06-T1 | planned | chưa có |
| P07-T1 | Regression/fresh environment/release | P06 | planned | chưa có |

## Backlog mở rộng — trạng thái từng task

Thiết kế: [complete pipeline](complete-pipeline.md), [master plan](../superpowers/plans/2026-10-06-complete-pipeline.md), [test strategy](testing-strategy.md). PL là EXT đã đề xuất, AG là hoàn thiện role hiện có; QA gắn với feature task để tránh làm/cộng giờ hai lần.

| Task | Nội dung | Phụ thuộc engineering | Trạng thái | Evidence |
|---|---|---|---|---|
| PL-01 | Contracts/handoff/provenance/error/state | P03 core | verified engineering; live pending | [S1](../evidence/2026-10-06-PL-01-S1.md), [S2](../evidence/2026-10-06-PL-01-S2.md), [S3](../evidence/2026-10-06-PL-01-S3.md) |
| AG-01 | Product tool-grounded acceptance | PL-01, P04-T1 commerce integration | verified engineering on scripted/Medusa DB fixtures; live pending key | [S3](../evidence/2026-10-07-P04-T1-S3.md) |
| PL-03 | Ingestion/embedding/Qdrant version/update/delete | AG-01 engineering | verified engineering single-host/demo; benchmark/deployment separate | [S1](../evidence/2026-10-07-PL-03-S1.md), [S2](../evidence/2026-10-07-PL-03-S2.md) |
| PL-04 | BM25/vector retrieval benchmark/fallback | PL-03 | verified engineering single-host + real semantic dev only; BM25 default retained | [evidence](../evidence/2026-10-07-PL-04.md) |
| AG-02 | Support source-grounded acceptance | PL-04, AG-01 engineering | S1 engineering verified; combined structured guard đã có AG-03; live pending key | [evidence](../evidence/2026-10-07-AG-02-S1.md) |
| AG-03 | Advisor verified advice/combined acceptance | AG-01/02 engineering | S1 engineering verified; live pending key | [evidence](../evidence/2026-10-07-AG-03-S1.md) |
| PL-02 | LangGraph Python/checkpoint authority | PL-01, AG-03; PY migration | in_progress; T1/T2 native storage/resume/authority và T3 context verified; full Coordinator/B0 parity/live/combination gate riêng | [T2](../evidence/2026-10-09-PY-04-T2.md), [T3](../evidence/2026-10-09-PY-04-T3.md) |
| PL-05 | Preference opt-in + shared state/retention | PL-02, P03 sessions | in_progress; T3 engineering API/context/CAS/expiry verified; UI/scheduler/backup/full studies pending | [T3](../evidence/2026-10-09-PY-04-T3.md), [runbook](python-memory-runbook.md) |
| AG-04 | Coordinator routing/state/graph acceptance | PL-02/05, AG-03 engineering | S1 scoped engineering preflight verified; full native+vector+memory/live routing acceptance pending | [S1](../evidence/2026-10-11-PL-06-S1.md) |
| PL-06 | Reservation/replay/retry/deadline/concurrency | AG-04 engineering preflight | in_progress; PL06-S1/S2 verified scoped engineering; full combination/security/ops pending | [S1](../evidence/2026-10-11-PL-06-S1.md), [S2](../evidence/2026-10-11-PL-06-S2.md), [prompt security](sessions/2026-10-11-18-pl06-s2.md) |
| PL-07 | Trust/injection/permissions/secret audit | P04-T2, AG engineering | in_progress; S1 deterministic/HTTP verified, model-live/UI/production riêng | [S1](../evidence/2026-10-12-PL-07-S1.md) |
| PL-08 | UI memory/error contract + browser E2E | P04-T3, PL-05/07 | S1 verified engineering; user/live/production pending | [evidence](../evidence/2026-10-13-PL-08-S1.md) |
| PL-09 | Langfuse trace/metrics/dashboard | PL-06/07 | verified scoped engineering; userreview pending | [PL09 evidence](../evidence/2026-10-13-PL-09-S1.md); real REST/browser/replay/fault/views/cleanup đạt14/10 |
| PL-10 | Compose/readiness/persistence/restore | Integration app, PL-03/09 decisions | S1 và S2 verified scoped engineering (15/10); chờ review | [PL10-S1](../evidence/2026-10-15-PL-10-S1.md), [PL10-S2](../evidence/2026-10-15-PL-10-S2.md) |
| PL-11 | CI/safe runners/reproducibility | QA harness, PL-10 | planned | chưa có |
| PL-12 | Expanded protocol/fair freeze/studies | Engineering gates; live gates before final freeze | planned | chưa có |
| QA | Phạm vi acceptance mở rộng | Trạng thái | Evidence |
|---|---|---|---|
| QA-01 | Contracts/unit | Python365/TS444 và relevant scoped contracts verified; future regressions pending | [T3](../evidence/2026-10-09-PY-04-T3.md) |
| QA-02 | Graph/handoff | PY04-T2 native resume và T3 memory context/no-reset verified engineering; full Coordinator/live/combination gate pending | [T2](../evidence/2026-10-09-PY-04-T2.md), [T3](../evidence/2026-10-09-PY-04-T3.md) |
| QA-03 | DB/Qdrant/Medusa integration | T3 18API+13runtime/26storage groups source+wheel verified scoped; full native+vector+memory/app gate pending | [T3](../evidence/2026-10-09-PY-04-T3.md), [PY03-S2](../evidence/2026-10-09-PY-03-S2.md) |
| QA-04 | HTTP/concurrency/attempt counters | T3 CAS/PG locks, S1 durable reservation và S2 public HTTP/native resume verified; full security/ops pending | [S2](../evidence/2026-10-11-PL-06-S2.md) |
| QA-05 | Injection/permission/privacy | PL07-S1 permission/grounding/auth/body/error/privacy verified engineering; UI/model-live/production còn riêng | [PL07-S1](../evidence/2026-10-12-PL-07-S1.md), [T3](../evidence/2026-10-09-PY-04-T3.md), [AG03](../evidence/2026-10-07-AG-03-S1.md) |
| QA-06 | Browser E2E | planned | chưa có |
| QA-07 | Fault/deployment/backup/restore | Qdrant lifecycle/fallback và T2/T3 SIGKILL/withdrawal/source-wheel storage verified; operations/deployment pending | [T3](../evidence/2026-10-09-PY-04-T3.md), [PL04](../evidence/2026-10-07-PL-04.md) |
| QA-08 | Provider-live/retrieval/memory/B0-B1-B2 quality | retrieval dev subset verified; provider/held-out/memory/B0-B1-B2 quality planned | [PL-04](../evidence/2026-10-07-PL-04.md) |

PL/AG engineering status không tự tick live gates. QA gate được cập nhật khi feature owner chạy và dẫn evidence cụ thể; không báo tất cả planned QA đồng nghĩa chưa có bất kỳ test core nào.

## Đợt P04-T1 hiện tại

| Subtask | Nội dung | Trạng thái | Evidence / bước tiếp |
|---|---|---|---|
| P04-T1-S1 | Safe runner + Medusa foundation DB test | verified | [Evidence](../evidence/2026-10-07-P04-T1-S1.md), [nhật ký đợt01](sessions/2026-10-07-01-p04-t1-s1.md) |
| P04-T1-S2 | Catalog/commerce adapters + fixture integrations | verified | [Evidence](../evidence/2026-10-07-P04-T1-S2.md), [nhật ký đợt03](sessions/2026-10-07-03-p04-t1-s2.md) |
| P04-T1-S3 / AG-01 engineering | Product flow qua Medusa adapters, failures/trace | verified engineering; live pending | [Evidence](../evidence/2026-10-07-P04-T1-S3.md), [nhật ký đợt04](sessions/2026-10-07-04-p04-t1-s3.md) |

S1 nền kiểm thử; S2 adapters; S3 Product branch/AG-01 engineering. Public demo fixture script dry-run/apply/manifest trên DB demo riêng còn pending ở P04-T1 trước API/UI E2E; test helper không thay script đó. Commerce integration prerequisite cho PL-03 đã đạt. Không tick AG-live, toàn bộ P04 hay PL-11 CI từ scripted/DB acceptance.

## Đợt PL-03 hiện tại

| Subtask | Nội dung | Trạng thái | Evidence / bước tiếp |
|---|---|---|---|
| PL-03-S1 | Manifest/chunks/embedding contract/Qdrant isolated storage | verified engineering; nonsemantic test double | [Evidence](../evidence/2026-10-07-PL-03-S1.md), [đợt05](sessions/2026-10-07-05-pl03-s1.md) |
| PL-03-S2 | Real embedding/apply/GC/activation/fault/persistence | verified engineering single-host/demo | [Evidence](../evidence/2026-10-07-PL-03-S2.md), [đợt06/prompt PL-04](sessions/2026-10-07-06-pl03-s2.md) |

S1 logical snapshots giữ provenance. S2 có local writer lock/readback reconciliation và physical GC retired passages sau5phút; orphan/legacy thiếu retirement giữ để audit. Restart cùng owned container/storage đã kiểm chứng, không là backup/restore hoặc persistent demo deployment. Real E5 semantic pilot đạt; PL-04 đã đo/tune dev retrieval, xem đợt07; không dùng SHA256 probes thay Recall/MRR.


## Đợt PL-04 đã thực hiện

| Subtask | Nội dung | Trạng thái | Evidence |
|---|---|---|---|
| PL04-T1 | Shared snapshot/oracle/metrics + strict freshness fallback | verified engineering single-host;11Qdrant acceptance | [evidence](../evidence/2026-10-07-PL-04.md) |
| PL04-T2 | Real E5/Qdrant48devcases/grid/no-answer/latency/error analysis | verified dev calibration only; BM25 Recall higher at strict no-answer | [runbook/raw](retrieval-runbook.md) |
| PL04-T3 | Regression/types/lint/build/audit/docs/checkpoint | verified;322unit/19knowledge, dev7counts0, cleanup | [đợt07/prompt](sessions/2026-10-07-07-pl04.md) |

Fallback đọc fresh equivalent active manifest dưới shared writer lock; total outage/unknown active không dùng RAM cũ. PL-04 không đổi fixture IDs/Support/chat. Candidate0.86 mất4paraphrase sources và một nửa4multi-source answers, chưa quality held-out/LLM. User đã xác nhận AG-02-S1; kết quả ở phần dưới, similarity không thay claim validation.

## Đợt AG-02-S1 đã thực hiện

| Subtask | Nội dung | Trạng thái | Evidence |
|---|---|---|---|
| AG02-S1-T1 | Structured claims/whole-passage render/source guards/Coordinator abstention | verified engineering;20new unit cases | [evidence](../evidence/2026-10-07-AG-02-S1.md) |
| AG02-S1-T2 | Immutable trusted scope +14Qdrant/16real E5-scripted contract cases | verified scoped integration; model selection/coverage not measured | [runbook/raw](support-runbook.md) |
| AG02-S1-T3 | Regression/types/lint/build/dev/resource/source audit/docs/checkpoint | verified;342unit/19knowledge/11retrieval/3smoke; dev7counts0 | [đợt08/prompt AG-03](sessions/2026-10-07-08-ag02-s1.md) |

Ở đợt08, policy-only có exact excerpt guard và combined retrieval/handoff; đợt09 bên dưới đã thêm structured Advisor guard cho combined. Live Support/Advisor cần key/rubric; provisional eval manifests stale, chưa fair freeze và không đọc held-out để regenerate. Giữ BM25 mặc định.

## Đợt AG-03-S1 đã thực hiện

| Subtask | Nội dung | Trạng thái | Evidence |
|---|---|---|---|
| AG03-S1-T1 | Structured selection/refs/eligibility/snapshot + deterministic product/policy render | verified engineering;33Advisor acceptance cases | [runbook](advisor-runbook.md) |
| AG03-S1-T2 |15Advisor Medusa tests + Product/adapters/foundation/Support/knowledge regression | verified DB/service wiring; model scripted | [evidence](../evidence/2026-10-07-AG-03-S1.md) |
| AG03-S1-T3 | Types/lint/build/smoke/dev/resource/source audit/docs/checkpoint | verified;375unit/27suites;dev7counts0 | [đợt09/prompt PL-02](sessions/2026-10-07-09-ag03-s1.md) |

Product-only/combined không nhận prose tự do; unknown giữ thiếu dữ liệu, giá/quantity từng offer riêng và coverage policy độc lập. LLM relevance/helpfulness/coverage, nguồn thay đổi trong generation/commit, content safety và B0 guardrail parity còn pending. Không seed/key/held-out/API/UI; PL-02 kế tiếp chờ xác nhận.

## Subtasks chọn lọc từ Mastering DA

[Article review](../research/mastering-da-multi-agent-review.md) đã được viết sau khi đọc tab Chrome. PL-01 semantics/envelope đã có engineering evidence; feedback/staging vẫn planned. Mỗi dòng giữ gate riêng, không tick AG/live từ docs hoặc scripted tests.

| Subtask | Công việc | Phụ thuộc | Trạng thái | Evidence |
|---|---|---|---|---|
| PL-01-S1 | Từ điển business semantics và field meaning | P03 contracts | verified design/source mapping | [S1](../evidence/2026-10-06-PL-01-S1.md) |
| PL-01-S2 | Boundary/quantity/budget scope invariants/tests | PL-01-S1 | verified unit/DB/HTTP; live pending | [S2](../evidence/2026-10-06-PL-01-S2.md) |
| PL-01-S3 | Recheck Coordinator core + agent cards/versioned handoff trước Product | PL-01-S1/S2 | verified unit/runtime; live pending | [S3](../evidence/2026-10-06-PL-01-S3.md) |
| PL-09-S1 | Failure taxonomy và trace→primary cause | PL-09, PL-06 | verified scoped engineering; userreview pending | [Session21](sessions/2026-10-13-21-pl09-s1.md); real dashboard trace→cause→runbook/screenshots đạt |
| PL-10-S1 | Staging/demo riêng, readiness/fault walkthrough | PL-10, AG/P04 gates | verified scoped engineering, chờ review (15/10) | [session22](sessions/2026-10-15-22-pl10-s1.md), [evidence](../evidence/2026-10-15-PL-10-S1.md) |
| PL-10-S2 | Restore/rollback compatibility/fallback rehearsal | PL-10-S1 | verified scoped engineering, chờ review (15/10) | [session23](sessions/2026-10-15-23-pl10-s2.md), [evidence](../evidence/2026-10-15-PL-10-S2.md) |
| PL-12-S1 | Human review verdicts → dev regression/version | Schema offline; live records require AG runs | planned; protocol written | chưa có run evidence |

## Nhật ký

PL-01 ngày06/10: chốt semantic v2; giữ quantity qua nhiều lượt/DB replay, operator/scope exact; handoff v1 dùng trong dispatcher/merge và correlated sanitized trace.175unit+18module/process+12HTTP pass, backend lint/typecheck/build và B0/B1scripted smoke pass. Live/Medusa adapter/graph chưa nghiệm thu. Tiếp theo P04-T1/AG-01; [S3 evidence](../evidence/2026-10-06-PL-01-S3.md).

| Ngày | Task | Kết quả thực tế | Việc tiếp theo |
|---|---|---|---|
| 05/10/2026 | Lập tài liệu | Tạo roadmap, hướng dẫn/prompt theo giai đoạn; chưa triển khai ứng dụng | P00-T1 |
| 05/10/2026 | P00-T1/T2/T3 | Dependency, DB riêng `_clean`, bootstrap/runtime/checks; lỗi lint storefront baseline được ghi; chưa làm AI | P01-T1 khi được yêu cầu |
| 05/10/2026 | P01-T1 | 24 products/10 passages demo, contracts/adapters, 18 unit tests + lint/typecheck; DB vẫn rỗng | P01-T2 |
| 05/10/2026 | P01-T2 offline | Provider/budget/telemetry, 29 unit tests + lint/typecheck; live pilot chưa có key | Chuẩn bị T3 offline, chờ key/pilot |
| 05/10/2026 | P01-T3 offline | B0/tools/validator/runner, 120 cases/60-60 split, 41 unit tests; scripted smoke có raw output; chưa provider thật | P01-T2/T3 live pilot |
| 06/10/2026 | P02-T1 offline | Coordinator/state patch, 16 routing tests pass; live key được người dùng hoãn | P02-T2 |
| 06/10/2026 | P02-T2 offline | Product/Advisor, 78 AI tests pass; backend lint/typecheck pass, chưa model thật | P02-T3 |
| 06/10/2026 | P02-T3 offline | 96 tests + backend/runner typecheck/lint/build pass; B0/B1 scripted smoke; DB vẫn trống | P03-T1, live pilot khi key có |
| 06/10/2026 | P03-T1 offline | Recheck P02; BM25/Support/combined,124 tests + typecheck/lint/build pass; retrieval12 dev turns,3policy smoke; DB catalog vẫn trống | P03-T2, live pilot khi key có |
| 06/10/2026 | P03-T2 DB | Module/retention/atomic retry,16 DB tests, migration `_clean` với skip-scripts;124 AI tests và backend checks pass | P03-T3 |
| 06/10/2026 | P03-T3 HTTP/DB |12 HTTP +17 module/process tests pass; safe identity/scope/state, typecheck/lint/build; DB dev catalog/AI vẫn 0 | P04-T1; live pilot/UI review khi đủ điều kiện |
| 06/10/2026 | Mở rộng kế hoạch | Thêm thiết kế PL/AG/QA, hoàn thiện từng agent và lịch revised; docs-only, không cài stack/seed/code; [docs evidence](../evidence/2026-10-06-pipeline-plan.md) | PL-01 → P04-T1/AG-01 |
| 06/10/2026 | Đọc Mastering DA / lọc roadmap | Source review, semantics/cards/feedback/staging và subtask QA; [docs evidence](../evidence/2026-10-06-mastering-da-plan.md); không code/seed/cài stack | PL-01-S1/S2/S3 → P04-T1/AG-01 |
| 06/10/2026 | PL-01-S1/S2/S3 | Semantics v2/handoff v1;175unit/18DB-process/12HTTP và checks/scripted smoke pass; live pending | P04-T1/AG-01 |
| 07/10/2026 | P04-T1-S1 | Safe runner;203unit +4Medusa/DB foundation tests, lint/typecheck/syntax pass; dev7counts0; [evidence](../evidence/2026-10-07-P04-T1-S1.md) | Dừng; chờ xác nhận P04-T1-S2 |
| 07/10/2026 | Web preview | Backend9000 và storefront8001 chạy; health/storefront/Admin HTTP200, browser hiển thị khung/Cart(0); chưa region/catalog/chat AI; [nhật ký](sessions/2026-10-07-02-web-preview.md) | Người dùng xem web; sau đó user đã cho tiếp tục S2 |

| 07/10/2026 | P04-T1-S2 | Catalog/commerce adapters;230unit/21adapter DB/4foundation, lint/types/syntax pass; dev7counts0; [evidence](../evidence/2026-10-07-P04-T1-S2.md) | Dừng; chờ xác nhận S3/AG-01 engineering |

| 07/10/2026 | P04-T1-S3 / AG-01 engineering |231unit/23Product DB/21adapter/4foundation, lint/types/syntax;24trace records; dev7counts0; [evidence](../evidence/2026-10-07-P04-T1-S3.md) | Dừng; chờ xác nhận PL-03-S1; live/demo script pending |

| 07/10/2026 | PL-03-S1 |275unit/13real Qdrant test-double;23Product/21adapter/4foundation regression;dev7counts0; [evidence](../evidence/2026-10-07-PL-03-S1.md) | Dừng; chờ PL-03-S2 real embedding/apply/GC; semantic/live pending |

| 07/10/2026 | PL-03-S2 / đợt06 | 315unit/19Qdrant, real E5 10policy CLI/fault/restart,23Product/21adapter/4foundation,types/lint/backend+Admin build;dev7counts0 | PL-04 benchmark/fallback chờ xác nhận; [session](sessions/2026-10-07-06-pl03-s2.md) |

| 07/10/2026 | PL-04 / đợt07 |322unit/11retrieval/19knowledge và48real E5devqueries; BM25 default; dev7counts0 | User đã cho tiếp tục AG-02-S1 |
| 07/10/2026 | AG-02-S1 / đợt08 |342unit/14Support Qdrant/16real E5-scripted contracts/19knowledge/11retrieval/3smoke;types/lint/build;dev7counts0 | Dừng chờ AG-03-S1; AG-02live pending key; [session](sessions/2026-10-07-08-ag02-s1.md) |

## Blocker và quyết định

PL-01-S2:145unit/18module-process/12HTTP pass, dev counts0; S3 mở rộng thành175unit và checks/build/smoke pass. [S2](../evidence/2026-10-06-PL-01-S2.md), [S3](../evidence/2026-10-06-PL-01-S3.md); không đổi AG/live gates từ fixture evidence.

P01 live checkpoint thiếu provider key local hợp lệ. Đã hỏi lựa chọn provider; trong lúc chưa có câu trả lời, chuẩn bị DeepSeek theo docs hiện tại dưới dạng candidate, chưa chốt live acceptance. Người dùng đặt key trong `.env` local, không gửi chat. Quyết định 06/10/2026: người dùng cài key sau và yêu cầu triển khai phần tiếp theo. P02 và P03-T1 đã tiếp tục/kiểm chứng offline theo [P02 plan](../superpowers/plans/2026-10-06-p02-multi-agent.md) và [P03-T1 plan](../superpowers/plans/2026-10-06-p03-t1-support-retrieval.md); live acceptance vẫn pending. Quyết định này thay cổng dừng vì thiếu key trong runbook/P01 plan cũ. Sau pilot sẽ báo người dùng xem `review.md` 10–20 cases, không lấy scripted output thay live evidence.

Lint storefront baseline chưa đạt; theo dõi/xử lý nếu ảnh hưởng UI P04, không tắt rule. `db:migrate` luôn dùng `--skip-scripts` trên nền chưa seed; DB tạm `medusa_ai_dev_20261005` đã bị script starter tự seed và không dùng tiếp, giữ riêng không xóa. DB cũ của người dùng không bị tác động. Xem [mốc người dùng kiểm chứng](review-checkpoints.md).

## Cách cập nhật sau mỗi task

Ghi trạng thái → đường dẫn evidence → kết quả kiểm chứng → lỗi/giới hạn → task tiếp theo. Không tự tick task khác vì có thể phụ thuộc một phần công việc giống nhau. Nếu Git/source khác nhật ký, xác minh rồi sửa nhật ký.

Sau mỗi task nhỏ gửi báo cáo trong chat: đã làm gì, giải thích ý nghĩa trong luồng, kiểm chứng được mức nào, đầu ra/evidence ở đâu và bước tiếp theo. Theo [quy ước báo cáo và human review](review-checkpoints.md), không chỉ cập nhật file hoặc báo số tests.

**Quyết định07/10/2026:** mỗi lần triển khai là một đợt có phạm vi xác định; lưu `sessions/<ngày>-<đợt>-<task>.md` với việc đã làm, kết quả, giới hạn, roadmap tiếp và prompt. Sau báo cáo cuối đợt dừng để người dùng xác nhận tiếp tục, kể cả task kế tiếp không phụ thuộc key. Yêu cầu này thay quy tắc tự tiếp tục task độc lập ở ranh giới các đợt; không đòi duyệt từng lệnh hoặc unit test trong đợt đã được phép.

## Quyết định hoàn thiện ecosystem — 06/10/2026

Người dùng chấp thuận bổ sung các phương án đã đề xuất vào docs, ưu tiên hoàn thiện từng agent để hướng tới đồ án tốt nghiệp. Giữ bốn vai trò, không thêm Critic hoặc giao dịch. Ở quyết định docs06/10, LangGraph/Qdrant/Docker/Langfuse/memory dài hạn còn planned; trạng thái triển khai07/10 ở đầu file, Qdrant/E5 S1/S2 và expanded QA tương ứng đã có evidence. Không tự ghi fixture vào DB dev từ yêu cầu docs; integration fixtures dùng DB test/demo riêng. Quỹ scope mới khoảng 324 giờ danh nghĩa; remaining work và lịch 30 ngày phải đo lại sau PL-01/AG-01, không bảo đảm bằng ước lượng cũ 214 giờ.

## Quyết định sau bài Mastering DA

Giữ bốn vai trò hierarchical/cooperative; typed handoff trong backend, không tự thêm BI agents/MCP/message bus. PL-01 bổ sung business semantics/cards; PL-09/10 failure attribution/staging/rollback; PL-12 human verdict/dev feedback. Multi-agent faster/more accurate/fault-isolated là giả thuyết cần đo. Các subtask tăng khoảng 10 giờ danh nghĩa trong task owners, tổng scope estimate 324 giờ, không là remaining hours. Article/official docs đã đọc, tests ứng dụng/provider/services không chạy trong lượt docs-only.

## Làm rõ plan tổng thể: một Coordinator điều hướng

06/10/2026: user yêu cầu cập nhật plan để có một điều hướng. B1 gồm 1 Coordinator +3 chuyên viên; LangGraph là runtime thực thi. Coordinator core từ P02 giữ hoạt động và được recheck ở PL-01-S3 trước P04-T1/AG-01; AG-04 là hoàn thiện/nghiệm thu cuối. Runtime luôn Coordinator sau auth/context, phát triển vẫn Product→Support→Advisor→Coordinator. Không thêm role, không tăng estimate, không tick implementation từ docs. [Evidence docs](../evidence/2026-10-06-coordinator-plan.md).

| 07/10/2026 | AG-03-S1 / đợt09 |375unit/15Advisor PG/23Product/21adapter/4foundation/16Support Qdrant/16E5scripted/19knowledge/3smoke;types/lint/build;dev7counts0 | Dừng; PL-02 chờ xác nhận; [session09](sessions/2026-10-07-09-ag03-s1.md) |

| 07/10/2026 | PY01 / đợt10 |90Python/32golden/4LangGraph branches/24ASGI/owned HTTP fail-closed;375TS regression;types/lint/package;dev7counts0 | Dừng, PY02 chờ xác nhận; [session10](sessions/2026-10-07-10-py01.md) |

## Checkpoint PY02

| Ngày | Đợt | Đã kiểm chứng | Tiếp theo |
|---|---|---|---|
| 07/10/2026 | PY02 / đợt 11 | 127 Python /393 TS unit /10 two-process /18 DB /12 HTTP regression; scoped bridge/handoff/commit/replay; dev 7 counts 0; cleanup verified | Dừng, PY03 chờ xác nhận; [session11](sessions/2026-10-07-11-py02.md) |

## Checkpoint PY03-S1

| Ngày | Đợt | Đã kiểm chứng | Tiếp theo |
|---|---|---|---|
| 07/10/2026 | PY03-S1 / đợt12 |199Python/398TSunit;8policy HTTP-provider-double +10bridge;36lexical dev parity;source/package/resource audits;dev7counts0 | Dừng; PY03-S2 chờ xác nhận; [session12](sessions/2026-10-07-12-py03-s1.md) |

## Checkpoint PY03-S2

| Ngày | Đợt | Kết quả | Tiếp theo |
|---|---|---|---|
| 09/10/2026 | PY03-S2 / đợt13 |255Python/406TS;10vector+8S1+10PY02;36devqueries;package/DB/resource audits | Dừng;PY04-T1 chờ xác nhận ở [session13](sessions/2026-10-09-13-py03-s2.md);live/data/UI pending |
| 09/10/2026 | PY04-T1 / đợt14 |308Python/406TS/21DBgroups source+wheel;39artifactfiles;6DB/16PIDs cleanup/dev7counts0 | Dừng;PY04-T2 chờ xác nhận ở [session14](sessions/2026-10-09-14-py04-t1.md);graph resume/preferences/live/UI pending |
| 09/10/2026 | PY04-T2 / đợt15 |341Python/410TS;20native+10PY02+8PY03S1;26DBgroups source+wheel;48artifactfiles;22DB/8template/38PID audit/dev7counts0 | Dừng ở checkpoint T2; PY04-T3 preferences theo [session15/prompt](sessions/2026-10-09-15-py04-t2.md); live/UI/deploy pending |

## Checkpoint PY04-T3

| Ngày | Đợt | Kết quả thực tế | Tiếp theo |
|---|---|---|---|
| 09/10/2026 | PY04-T3 / đợt16 | 365Python/418TS;18API+13runtime memory;20T2+10PY02+8PY03S1;26DBgroups source+wheel;49artifactfiles;26testnames/18possibletemplates/44PIDs audit/dev7counts0 | Dừng tại T3; PL06-S1 theo [session16/prompt](sessions/2026-10-09-16-py04-t3.md) chờ xác nhận; full live/UI/ops/combination gates riêng |

First RED có SDK dotenv attempt trước khi isolation preload được bổ sung; log giữ và không tính isolated acceptance. Subsequent runs có guard tests/config tạm explicit. Không chủ động mở/in/copy key; no provider-live/held-out/seed/dev migration/deploy/webswitch/commit/push. Xem evidence T3 cho repairs/warnings và resource audit chính xác; automated duration không là effort đồ án.


## PL06-S1 / đợt17 — đã thực hiện

| Subtask | Đã làm | Trạng thái | Evidence / tiếp theo |
|---|---|---|---|
| PL06-S1.1 | Context/schema/lease cap | verified;3focused units RED→GREEN | [design](../superpowers/specs/2026-10-11-pl06-s1-reservation-design.md) |
| PL06-S1.2 | Durable ledger/migration/quota/fence/atomic commit/delete/reload | verified;15real Medusa/PG cases | [DB log](../evidence/logs/2026-10-11-pl06-s1/s12-db-final.log) |
| PL06-S1.3 | Workflow/callback/faults/AG04 scoped preflight/native ledger | verified;10faultHTTP+relevant regressions | [runtime log](../evidence/logs/2026-10-11-pl06-s1/s13-runtime-final.log) |
| PL06-S1.4 | Static/source-wheel/resource/docs/self-review/checkpoint | verified scoped;no dev migration/web switch | [evidence](../evidence/2026-10-11-PL-06-S1.md), [session17/prompt S2](sessions/2026-10-11-17-pl06-s1.md) |

Tiếp theo PL06-S2/P04-T2-S1 public Python turn API. S1 không staging candidate result, không automatically recover unknown dispatched crash hoặc exactly-once provider billing. Local durable quota60distinct/session/7days và max3native deliveries không phải global abuse limiter. Full PL06/P04-T2/AG04/live/UI/ops còn gates riêng.

## Checkpoint PL06-S2 — đợt18

| Task | Kết quả | Evidence / tiếp theo |
|---|---|---|
| S2.1 | Closed body, bounded stream, safe errors/projection, local admission; 23 new unit/53 focused RED→GREEN | [Plan](../superpowers/plans/2026-10-11-pl06-s2-public-turn.md) |
| S2.2 | Thin public route; guest/customer/channel auth before body; 16 initial HTTP cases | [Runbook](python-public-turn-runbook.md) |
| S2.3 | 19 final public HTTP; 22 native incl public SIGKILL/receipt; 13 memory incl public withdrawal | [Evidence](../evidence/2026-10-11-PL-06-S2.md) |
| S2.4 | 444 TS/365 Python/static/source-wheel/audits; 18 DB names/12 possible templates/39 PIDs no residual; dev 7 counts 0 | [Session18/prompt security](sessions/2026-10-11-18-pl06-s2.md) |

S1/S2 API engineering đã có. Giới hạn tiếp nhận process-local không thay IP/shared limiter hoặc production abuse acceptance; generated S1 migration chưa áp dev. Dừng đợt18; PL07-S1/P04-T2-S2 trust/security trước UI cần user “tiếp tục”. P04-T3/PL08 browser UI, full native+vector+memory, provider-live/evaluation và vận hành còn các checkpoint riêng.

## Checkpoint PL07-S1 — đợt19

[S1 evidence](../evidence/2026-10-12-PL-07-S1.md), [session19/prompt UI](sessions/2026-10-12-19-pl07-s1.md), [security runbook](python-security-runbook.md). 451 TS/36 suites, 396 Python;23 public/security +19 preferences API;22 native/13 memory/15 reservation DB/10 fault/10 bridge/8 policy;source/wheel mỗi loại21 storage+5 native groups/static/package/audits đạt. Dev7 catalog counts0, chỉ đọc;18 recorded DB names/12 possible templates/39 PIDs không residual.

S1.1 sửa invalid bearer downgrade, parser ordering/bounded JSON/safe errors; S1.2 scripted attacks/tool/evidence/no-commit; S1.3 regressions/audits và production boundary. Không thêm agent/LLM Critic/repair loop. Nguyên văn nguồn độc hại có thể hiển thị, Coordinator clarification/query interpretation cần live rubric; không claim injection immunity hoặc mọi prose verified. Process-local admission/lease chưa fleet-safe: PL10 gateway/shared limiter/proxy/affinity/session-create/concurrency cần acceptance riêng.

Dừng checkpoint19; tiếp P04-T3/PL08-S1 chat/settings/browser E2E để người dùng xem trực tiếp, sau đó monitoring/ops/evaluation/report. Không actual.env/key/held-out/provider-live/seed/import/reset/dev migration/deploy/web switch/worktree/subagents/commit/push. Model-live/full native+vector+memory/UI/production gates giữ riêng.

## PL08-S1 — đợt20 ngày13/10/2026

[Session20](sessions/2026-10-13-20-pl08-s1.md), [evidence](../evidence/2026-10-13-PL-08-S1.md), [UI runbook](storefront-ai-ui-runbook.md). Trang assistant và customer preferences, encrypted HttpOnly session/Origin/server identity, pending sameID/reload/replay, current scoped cards/sources và escaped text đã kiểm chứng. Medusa snapshot JSON không giữ giá trị đã bỏ; Next15 dev Flight privacy được kiểm tra cả JWT/cookie/capability trong9categories. SSR loader server-only, chỉ guarded browser actions.

454TS/37suites,396Python,8UIunit,7integrationgroups +10browsercases;23public/19preference/22native/13memoryruntime/15reservationDB/10fault; fulltypes/scopedlint/ownedproductionbuild đạt. Full legacy storefrontlint10errors/3warnings và framework/CLI/SDK warnings còn baseline; không tắt rule. Source626baseline/14changes/24newsourcefiles; dev7counts0, cleanup/resource/privacy/docs audits có evidence. Chỉ scoped self-review.

| 13/10/2026 | P04-T3/PL08-S1 / đợt20 | UI engineering +realNext/Chrome/Medusa/PG/Python scripted; build/static/regressions/audits | Dừng review UI; kế PL09-S1 observability theo prompt session20 |

User walkthrough/live quality/full native+vector+memory/productionTLS/ops chưa nghiệm thu. Không actual.env/key/held-out/provider-live/seed/import/reset/devmigration/deploy/webswitch/worktree/subagents/commit/push. Tiếp PL09→PL10→PL11→fair evaluation/report; xác nhận tiếp tục khác với nghiệm thu UI/model.

Đợt21/13-10: PL09-S1 in_progress. Python418/backend461/UI8, telemetry DB/HTTP9 và102regressions, package50files/import/fingerprint, privacy/source/dev audits đã có; dashboard thật và Docker resource audit pending. Tiếp phần dashboard sau host≥10GiB/daemon ready, rồi user review checkpoint; không PL10/11.

Đợt22/15-10: PL10-S1 local container staging đạt scoped engineering (backend487/Python418, dev SELECT7counts0, cleanup owned=0). Tiếp PL10-S2 restore/rollback chỉ sau user xác nhận; PL11 CI sau đó. Không hosted/model-live/provider-live/dev seed.

Đợt23/15-10: PL10-S2 đạt scoped engineering (backend489/Python418, dev SELECT7counts0, Docker về baseline). Tiếp PL11 CI chỉ sau user xác nhận; không hosted/model-live/provider-live/dev seed.
