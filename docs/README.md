# Bắt đầu đồ án AI multi-agent

**26/10/2026 — Trạng thái hiện tại (PR #22 đến #42 đã merge, CI 4/4 mỗi PR).** Catalog demo mặc định là 240 sản phẩm Fashion Product Images có ảnh, cây danh mục cửa hàng, giao diện cửa hàng tiếng Việt (trang chủ, chat gõ ngay, thẻ có ảnh/size/thêm giỏ, bảng so sánh, "Hành trình xử lý"). Chủ dự án chọn **giữ multi-agent, làm sâu agent tư vấn sản phẩm**: B2 là trợ lý chính thức, Advisor bằng model để cho đồ án tốt nghiệp. Lớp luật có phiên bản (hỏi tiếp trên sản phẩm đã hiện, tương tự, phối đồ, tư vấn size, hỏi lại, ngoài phạm vi, ngân sách bằng đồng, "rẻ nhất", họa tiết/tay áo/dịp mặc, so sánh nhanh) và **đường nhanh không gọi LLM** cho câu luật đọc trọn ([design](report/design.md) 3.9). Đánh giá ngoài protocol: lần chạy trọn bộ 31/35, độ chính xác điều kiện 1,00; sau cải tiến 49/52 lượt đạt không gọi model, trung vị khoảng 0,2 s ([results](report/results.md) 6.7, có bảng các lần chạy). Báo cáo (chương 3, 4, 8, 9, phạm vi) và [kịch bản demo](demo/script.md) cập nhật cùng ngày. Còn lại: một lần chạy trọn bộ 52 lượt trên phiên bản cuối khi nâng trần gọi model (ledger 1453/1455), bộ câu của người ngoài và người chấm chất lượng (đồ án tốt nghiệp). Việc hoãn: [backlog](implementation/backlog.md).

**15/10/2026 — PL10-S2 verified scoped engineering, chờ userreview.** Backup/restore sang target mới (checksum 12 bảng + Qdrant), vector knowledge rollback, rehearsal rollback bằng migration tổng hợp (additive/breaking), fallback scripted có nhãn, outage provider an toàn và fault backup/restore đã có evidence local rồi cleanup exact owned (Docker về đúng baseline). Backend489tests/41suites, Python418; dev SELECT7counts0. Không hosted/model-live/capacity; readiness chưa phát hiện schema hỏng, nhiều cặp backend+Python và crash-autorestart vẫn mở. [Session23](implementation/sessions/2026-10-15-23-pl10-s2.md), [runbook](implementation/container-runbook.md), [evidence](evidence/2026-10-15-PL-10-S2.md). Chưa PL11.


**15/10/2026 — PL10-S1 verified scoped engineering, chờ userreview.** Stack local owned (Caddy TLS gateway, Medusa+Python sidecar, Postgres, Redis, Qdrant) dựng, chạy scripted turn 4 branch qua gateway, Redis shared admission fail-closed, fault/restart/persistence/rotation, rồi cleanup. Backend487tests/41suites, Python418, tsc/lint/ruff/mypy đạt; dev SELECT7counts0; owned resources=0, inventory khớp baseline. Provider scripted, không model-live/hosted/capacity; nhiều cặp backend+Python và crash-autorestart chưa chứng minh. [Session22](implementation/sessions/2026-10-15-22-pl10-s1.md), [runbook](implementation/container-runbook.md), [evidence](evidence/2026-10-15-PL-10-S1.md). Chưa PL10-S2/PL11.


**14/10/2026 — PL09-S1 verified scoped engineering, chờ userreview.** Docker restart được user cho phép; image ClickHouse truncated đã repair cùng digest và healthIPv4 được sửa. RealLangfuse readiness/authAPI/browser đạt; final10/10telemetry,11traces/136storedspans với4roles/parentage/commit/fault/sharedbudget/replayoriginalmetadata. Backend462tests/38suites/types/guardedlint;607capturedspans/116provider metadata rows privacy đạt. DevSELECT7counts0;3ownednamespaces/state cleaned,17recordedPythonPIDs absent,sharedresource names giữ nguyên. Dashboard đã cleanup; xem screenshots/metadata pilot. Chưa model-live/semanticquality/hosting/PL10/11. [Final receipts](evidence/logs/2026-10-13-pl09-s1/langfuse-20261014-112301/). Các snapshots pending phía dưới là lịch sử trước restart.

**14/10/2026 — PL09-S1 vẫn in_progress:** disk gate đạt (17,42 GiB trống), loopback13090 trống; Docker engine/status timeout15s trên host, RAM/inventory chưa xác minh. Source không đổi nên giữ engineering checks trước, không rerun app tests. Fresh dev SELECT7counts0, 15ownedPythonPIDs absent và privacy335capturedspans/72metadata records đạt; chưa có Langfuse thật/REST/browser. Không pull/up hoặc tạo tài nguyên test mới. Kế tiếp phục hồi Docker → preflight/harness → real traces/browser → cleanup/audits → checkpoint PL09, chưa PL10/11. [Fresh receipts](evidence/logs/2026-10-13-pl09-s1/continuation-20261014-104303/). Restart Docker chưa thực hiện vì có thể tác động Qdrant/dev/shared containers.

**13/10/2026: PL09-S1 vẫn in_progress, dashboard thật còn pending.** Metadata Python/Medusa đã có **418 Python / 461 backend (38 suites) / 8 UI unit**, static/types/guarded lint; **9 telemetry DB/HTTP cases** và **102 relevant regression cases** đạt. Gói Python50files/import/fingerprint parity, captured metadata/privacy/source/dev audits đã có. Dev7catalogcounts0 chỉ đọc. Còn Langfuse readiness/spans REST/browser và final Docker audit: host khoảng2,6GiB, cần≥10GiB và daemon hoạt động. Chưa PL10/11. [Session21](implementation/sessions/2026-10-13-21-pl09-s1.md) · [Evidence](evidence/2026-10-13-PL-09-S1.md) · [Observability](implementation/observability.md)

**Preflight mới 13/10/2026 15:29:** source/runtime giữ nguyên; host còn 2,61 GiB, Docker info timeout sau 10 giây, cổng 13090 trống. Chưa pull/up hoặc chạy lại tests. Audit read-only của DB dev (7 counts bằng 0), tài nguyên test và metadata đã lưu đã có receipt mới. Dashboard/browser/Docker audit vẫn pending; tiếp PL09 sau khi host còn ít nhất 10 GiB và Docker hoạt động. [Fresh evidence](evidence/logs/2026-10-13-pl09-s1/continuation-20261013-082922/)


Quyết định mới07/10: **chỉ AI chuyển sang Python**, Medusa/Next.js giữ TypeScript. Đọc [Python runbook](implementation/python-ai-runbook.md) và [đợt21/prompt tiếp tục PL09](implementation/sessions/2026-10-13-21-pl09-s1.md) trước prompts/historyTS. Không reset P00 hoặc đổi web executor từ engineering tests.

Bộ tài liệu này là điểm bắt đầu triển khai. Phạm vi đã được người dùng chấp thuận ngày 05/10/2026: trợ lý mua sắm AI ứng dụng có thực nghiệm, bốn vai trò, data thật chọn sau, lịch chuẩn 10 tuần và lịch tập trung 30 ngày.

**Snapshot checkpoint20 — 13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](implementation/sessions/2026-10-13-20-pl08-s1.md) [UI evidence](evidence/2026-10-13-PL-08-S1.md) [UI runbook](implementation/storefront-ai-ui-runbook.md).

## Đọc và thực hiện theo thứ tự

1. [Định hướng và phạm vi](do-an-ai-multi-agent.md): bài toán, đóng góp đồ án, giới hạn và thực nghiệm.
2. [Lộ trình](../ROADMAP.md): lịch, phụ thuộc và cổng nghiệm thu.
3. [Luồng kiến trúc](implementation/architecture.md): request đi qua đâu, ai quyết định, ai đọc dữ liệu.
4. [Yêu cầu và bằng chứng](implementation/requirements.md): mỗi yêu cầu phải được kiểm chứng thế nào.
5. [Bảng tiến độ](implementation/progress.md): việc đã làm và task tiếp theo.
6. [P00 — Nền Medusa sạch](implementation/phases/00-foundation.md): bắt đầu từ đây.
7. [Mốc xem kết quả](implementation/review-checkpoints.md): khi nào người dùng cần kiểm chứng thủ công.

Mỗi file giai đoạn có mục tiêu, đầu vào, file dự kiến, thứ tự làm, kiểm chứng, Definition of Done và prompt thực hiện. Chép prompt cuối file vào chat đang làm dự án. Prompt của một giai đoạn cho phép thực hiện giai đoạn đó; không tự chạy tất cả giai đoạn tiếp theo.

## Kế hoạch mở rộng và hoàn thiện từng agent — 06/10/2026

Theo yêu cầu người dùng, bổ sung LangGraph Python, Qdrant/ingestion, memory, trust/reliability, Langfuse, Docker/restore, CI và kiểm thử đầy đủ. Đây là kiến trúc đích; progress/evidence phân biệt thành phần đã triển khai với phần planned.

PL-01 contracts/semantics/handoff đã đạt engineering ngày06/10: [plan cụ thể](superpowers/plans/2026-10-06-pl01-contracts.md), [S1](evidence/2026-10-06-PL-01-S1.md), [S2](evidence/2026-10-06-PL-01-S2.md), [S3](evidence/2026-10-06-PL-01-S3.md).175unit/18DB-process/12HTTP và backend checks/scripted smoke đạt; provider-live chưa có. Tiếp theo P04-T1/AG-01; các frameworks/services mở rộng vẫn planned.

- [Thiết kế pipeline](implementation/complete-pipeline.md): stack, ba luồng, memory/communication/trust và cổng từng agent.
- [Master task plan](superpowers/plans/2026-10-06-complete-pipeline.md): PL-01…12, AG-01…04, files/dependencies/DoD/prompt; thay các mã EXT tạm.
- [Chiến lược kiểm thử](implementation/testing-strategy.md): QA-01…08, isolation, software vs model quality và human review.

Hệ thống có **1 Coordinator điều hướng chính +3 chuyên viên**. Coordinator đứng đầu runtime, core được recheck ở PL-01-S3 ngay trước Product; AG-04 là nghiệm thu cuối. Ưu tiên hoàn thiện **Product → Support → Advisor → Coordinator**, giữ bốn vai trò. Bắt đầu PL-01 rồi P04-T1/AG-01, không làm lại P00–P03. Giữ API key/live quality pending nếu chưa có key; tiếp tục engineering độc lập. Không seed catalog DB dev; fixture thật cho integration dùng DB test/demo riêng. Lịch mới và giờ mở rộng trong ROADMAP thay lịch ban đầu ở phase files. Đọc progress trước mỗi task.

## Chọn lọc từ bài Mastering DA

[Đối chiếu bài và quyết định](research/mastering-da-multi-agent-review.md) giải thích nội dung áp dụng cho e-commerce, nội dung không chọn và claim cần đo. Bổ sung vào các task PL hiện có:

- [Business semantics](implementation/business-semantics.md): giá/variant/quantity/budget/stock/source thống nhất.
- [Agent cards](implementation/agent-cards.md): trách nhiệm, permission, handoff và failure riêng.
- [Human review/feedback](implementation/review-feedback.md): review → dev regression → version, không tự sửa runtime.
- [Staging/release](implementation/staging-release.md): environment riêng, trace lỗi, restore/rollback và demo dự phòng.

Thứ tự từng agent và task tiếp theo giữ nguyên. Core + PL estimate mới 324 giờ danh nghĩa, không phải giờ còn lại; không áp lịch 2–4 tuần mỗi agent của bài vào lịch đồ án. Những docs này là spec/acceptance, không evidence các thành phần đã triển khai.

## Cách dùng trong một buổi làm việc

Preview ngày07/10 đã chạy: storefront `http://localhost:8001/dk`, Admin `http://localhost:9000/app`; storefront còn khung rỗng do chưa region/catalog và chưa chat AI. [Nhật ký preview và lộ trình tiếp](implementation/sessions/2026-10-07-02-web-preview.md). S3/AG-01 engineering và PL-03-S2 local E5/Qdrant/CLI/lifecycle đã kiểm chứng; PL-04 benchmark/fallback đã có engineering/dev evidence; [đợt07/prompt AG-02](implementation/sessions/2026-10-07-07-pl04.md) là checkpoint lịch sử; đợt08 Support đã tiếp nối, LLM-live/UI chưa đạt. Không seed để xem web; trạng thái preview là snapshot07/10, không bảo đảm server còn chạy ở lượt sau.

Đọc bảng tiến độ và nhật ký gần nhất → chọn phạm vi đợt đã được xác nhận → đọc plan → triển khai/kiểm chứng → lưu evidence → cập nhật tiến độ và roadmap tiếp → báo cáo → chờ xác nhận đợt sau.

Theo yêu cầu07/10/2026, mỗi lần làm phải ghi việc đã thực hiện và lộ trình tiếp theo. [Đợt01 P04-T1-S1](implementation/sessions/2026-10-07-01-p04-t1-s1.md) đã hoàn tất nền safe runner/Medusa integration;203unit +4DB tests, lint/typecheck đạt, DB dev vẫn chưa seed. [Evidence](evidence/2026-10-07-P04-T1-S1.md). **Đợt03 P04-T1-S2 adapters đã kiểm chứng**:230unit +21adapter DB +4foundation, dev7counts0. [Nhật ký và prompt S3](implementation/sessions/2026-10-07-03-p04-t1-s2.md), [evidence](evidence/2026-10-07-P04-T1-S2.md), [API mapping](implementation/medusa-adapter-mapping.md). **Đợt04 S3 / AG-01 engineering đạt**:231unit +23Product flow/21adapter/4foundation DB tests;24trace/evidence records, dev7counts0. [Nhật ký và prompt PL-03-S1](implementation/sessions/2026-10-07-04-p04-t1-s3.md), [S3 evidence](evidence/2026-10-07-P04-T1-S3.md). **Đợt05 PL-03-S1 đạt**:275unit +13Qdrant thật/test-double embedding, regression23Product/21adapter/4foundation; dev7counts0. [Nhật ký/prompt S2](implementation/sessions/2026-10-07-05-pl03-s1.md), [evidence](evidence/2026-10-07-PL-03-S1.md), [knowledge runbook](implementation/knowledge-index-runbook.md). **Đợt06 PL-03-S2 đạt**:315unit/19Qdrant, real E5/CLI10policies/servicefault/restart và regression23Product/21adapter/4foundation; types/lint/backend+Admin build đạt, dev7counts0. [Nhật ký/prompt PL-04](implementation/sessions/2026-10-07-06-pl03-s2.md), [S2 evidence](evidence/2026-10-07-PL-03-S2.md). **Đợt07 PL-04 đạt engineering/dev**:322unit/11retrieval/19knowledge,48semantic dev queries cùng corpus/chunks, fallback strict freshness. BM25 Recall.8611 vs E5.86 Recall.8333, no-answer12/12; giữ BM25 default. [Nhật ký/prompt AG-02](implementation/sessions/2026-10-07-07-pl04.md), [evidence](evidence/2026-10-07-PL-04.md), [retrieval runbook](implementation/retrieval-runbook.md). AG-02-S1/AG-03-S1 TS đã đạt engineering đợt08/09; Python PY01 đợt10 và PY02 đợt11 đã tiếp nối, PY03-S1 đợt12 đã đạt engineering, PY03-S2 vector đã đạt engineering/dev ở đợt13; LLM-live/held-out/product demo/API/UI pending. Persistent Compose mới config-validated; restart proof dùng owned test container/bind storage. Checkpoint PL-04 chỉ engineering/semantic dev benchmark, chưa quality held-out/LLM/UI.

Không đánh dấu hoàn tất vì đã có file hoặc mock test vượt qua. Evidence phải phân biệt unit/mock, database integration, provider thật và E2E. Tài liệu và báo cáo học thuật được viết cùng công việc, không dồn đến cuối.

Prompt bắt đầu ngay:

```text
Đọc AGENTS.md, docs/README.md, ROADMAP.md và docs/implementation/progress.md.
Thực hiện P00 theo docs/implementation/phases/00-foundation.md và
docs/superpowers/plans/2026-10-05-p00-foundation.md.
Giải thích ngắn luồng và tác động trước khi làm, rồi thực hiện các bước đã được phép.
Giữ nguyên source/data cũ trong bản backup. Dùng database phát triển mới.
Không seed catalog, không tải dataset, không làm AI ở P00.
Sau mỗi task, kiểm chứng thật, lưu evidence không chứa secret và cập nhật tiến độ.
Nếu thiếu quyền/credential cần thiết, hoàn tất việc độc lập rồi hỏi đúng thông tin đang thiếu.
Kết thúc khi cổng P00 đạt hoặc có blocker cụ thể; không tự chuyển sang P01.
```

## Tiếp tục khi đổi chat hoặc bị gián đoạn

```text
Tiếp tục đồ án trong /Users/ngockhanh/Documents/my-medusa-store.
Đọc AGENTS.md, docs/README.md, ROADMAP.md, docs/implementation/progress.md
và evidence của task gần nhất. Kiểm tra Git và runtime thực tế trước khi sửa.
Đọc thêm complete-pipeline.md, testing-strategy.md và master plan mở rộng.
Tiếp tục task kế tiếp trong progress; hoàn thiện từng agent, không làm lại việc đã có evidence.
Nếu bảng tiến độ khác source, xác minh rồi sửa bảng tiến độ, không tự suy ra đã thành công.
Giữ nguyên scope đã chốt và tách kết quả mock khỏi integration/provider/E2E thật.
Chỉ thực hiện một đợt đã được xác nhận. Lưu nhật ký việc đã làm/evidence/lộ trình tiếp/prompt,
rồi dừng để tôi xác nhận đợt sau theo review-checkpoints.md ngày07/10/2026.
```

## Bản đồ tài liệu

| File | Vai trò |
|---|---|
| `docs/do-an-ai-multi-agent.md` | Spec phạm vi đã chấp thuận |
| `docs/prompt-do-an-ai-multi-agent.md` | Prompt tổng thể khi cần điều phối toàn dự án |
| `ROADMAP.md` | Lịch triển khai chính thức trong repo |
| `docs/implementation/complete-pipeline.md` | Kiến trúc đích mở rộng và gate từng agent |
| `docs/implementation/testing-strategy.md` | QA matrix, test isolation và quality evaluation |
| `docs/superpowers/plans/2026-10-06-complete-pipeline.md` | Task PL/AG, dependencies, files, DoD và prompt |
| `docs/implementation/architecture.md` | Luồng, contracts, ranh giới và quyết định kỹ thuật |
| `docs/implementation/requirements.md` | Yêu cầu → giai đoạn → evidence |
| `docs/implementation/progress.md` | Trạng thái thực tế và task tiếp theo |
| `docs/implementation/sessions/*.md` | Nhật ký từng đợt, lộ trình đã làm/tiếp theo và prompt xác nhận |
| `docs/implementation/phases/00-*.md` đến `07-*.md` | Hướng dẫn và prompt từng giai đoạn |
| `docs/superpowers/plans/2026-10-05-p00-foundation.md` | Kế hoạch thao tác chi tiết cho giai đoạn đầu |
| `docs/evidence/README.md` | Quy tắc và mẫu ghi bằng chứng |

Các file ứng dụng trong runbook được tạo theo giai đoạn tương ứng. P00 đã triển khai setup và script bootstrap cấu hình; xem [progress](implementation/progress.md) và [local setup](implementation/local-setup.md). P01 có contracts/fixtures/provider candidate/B0/runner offline. P02 có Coordinator/Product/Advisor, orchestrator và runner B1 đã kiểm chứng offline; xem [task plan](superpowers/plans/2026-10-06-p02-multi-agent.md), [evidence](evidence/2026-10-06-P02-T3.md) và [AI runbook](../ai-evals/README.md). P03-T1 đã có BM25/Support và policy/combined grounding kiểm chứng offline; xem [evidence](evidence/2026-10-06-P03-T1.md) và [task plan](superpowers/plans/2026-10-06-p03-t1-support-retrieval.md). P03-T2/T3 đã có module/migration, session API và ownership; kiểm chứng 17 DB/process + 12 HTTP tests, xem [evidence](evidence/2026-10-06-P03-T3.md). Provider-live/UI và P04–P07 vẫn pending.

Quyết định 06/10/2026: người dùng cài API key sau, yêu cầu tiếp tục phần tiếp theo. Có thể triển khai/kiểm chứng phần offline độc lập; P01/P02 live pilot và acceptance chất lượng vẫn pending. Prompt bắt đầu P00 được giữ như hướng dẫn tái kiểm tra; không reset môi trường đã có evidence.
