# Kiến trúc đích và chiến lược hoàn thiện từng agent

Quyết định ngày 06/10/2026 theo yêu cầu người dùng: bổ sung các phương án pipeline và kiểm thử đã trao đổi; hoàn thiện từng agent trước khi nghiệm thu toàn hệ thống, hướng tới hồ sơ đồ án tốt nghiệp. Đây là thiết kế đã chấp thuận để lập task, không phải bằng chứng các công nghệ đã được cài đặt.

**13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](sessions/2026-10-13-20-pl08-s1.md) [UI evidence](../evidence/2026-10-13-PL-08-S1.md) [UI runbook](storefront-ai-ui-runbook.md).

## 1. Phạm vi và nguồn sự thật

Giữ bốn vai trò Coordinator, Product, Support, Advisor. Validator, retrieval, memory, telemetry và ingestion là thành phần phần mềm, không đếm thành LLM agent. Không thêm Critic, marketing, fraud, warehouse agent hoặc agent thực hiện giao dịch trong đợt này. Agent phản biện là phương án nghiên cứu tương lai chỉ khi dev evidence cho thấy lợi ích cụ thể; không là deliverable bắt buộc.

Cập nhật 07/10: source TypeScript có AG01/02/03 +Qdrant/E5 engineering evidence; user chấp thuận chuyển riêng AI sang Python. PY01/PY02 đã có stateless LangGraph, full handoff guards/parent correlation, Medusa HTTP read-only bridge và session commit/replay engineering acceptance: 127 Python tests, 10 two-process tests với scripted LLM. PY03-S1provider/BM25/authority đã đạt engineering theo đợt12; Pythonvector/checkpoint/memory/Docker/Langfuse và provider-live còn gates riêng. [Python runbook](python-ai-runbook.md), [đợt 11](sessions/2026-10-07-11-py02.md). Evidence TS/session module/DB bảo toàn, không reset.

Tài liệu này quy định kiến trúc mở rộng; [task plan](../superpowers/plans/2026-10-06-complete-pipeline.md) quy định việc thực hiện; [test strategy](testing-strategy.md) quy định cổng kiểm chứng; [progress](progress.md) là trạng thái thực tế. Các task EXT trước đây được chính thức hóa thành PL; QA-01…08 được giữ nguyên. Lịch/ước lượng cũ trong phase runbook là lịch ban đầu, được thay thế bởi [ROADMAP](../../ROADMAP.md). Khi có xung đột về scope mở rộng, dùng quyết định này; không diễn giải task planned thành implemented.

## 1.1. Coordinator duy nhất và bảng điều hướng runtime

Hệ thống B1 có **1 Coordinator + 3 chuyên viên**. Coordinator là điểm quyết định điều hướng sau ownership/quota/context; Product, Support, Advisor không tự gọi hoặc phân việc cho nhau ngoài explicit graph/handoff. LangGraph là runtime thi hành plan đã validate, không thêm một orchestrator LLM riêng. Validator giữ quyền chặn output độc lập bằng code.

| Branch từ Coordinator | Vai trò được chạy | Điểm kết thúc |
|---|---|---|
| `clarify` | Coordinator hỏi rõ/chào hỏi | Validator → commit/response; không gọi chuyên viên không cần thiết |
| `product` | Product → Advisor | Validator → commit/response |
| `policy` | Support | Validator → commit/response |
| `combined` | Product + Support evidence → Advisor tổng hợp | Validator → commit/response, failure policy có kiểm chứng |

Branch/conditions/quantity/policy query theo schema PL-01 và source contracts; model không trực tiếp quyết định tool permission hoặc identity. Invalid plan không dispatch ngẫu nhiên; clarify/safe error. Retry/repair phải theo same deadline/budget và không tạo coordinator thứ hai. Returned trace cho thấy routing decision, branch executions và validation.

Coordinator core giữ hoạt động từ đầu, được recheck ở PL-01-S3 trước Product integration. AG-04 là cổng hoàn thiện sau specialists/LangGraph/memory, không là thời điểm đầu tiên tạo Coordinator. Python LangGraph bốn nhánh và native resume đã có engineering evidence; AG-04 full routing/multi-turn/live acceptance giữ riêng.

## 2. Stack và trách nhiệm

| Thành phần | Trách nhiệm và giới hạn |
|---|---|
| Medusa 2.19.0 / TypeScript | Catalog/commerce/owner/session/API/workflows authoritative; cung cấp internal read-only bridge cho Python ở PY02. |
| Python3.12 / FastAPI / Pydantic2 | Một AI service chứa bốn agents/validation/retrieval target, uv/uv.lock; không một service cho mỗi agent. |
| LangGraph Python1.2.14 | Graph bốn nhánh và PY04-T2 native resume dùng safe projection/durable budgets; mode off stateless. T3 fresh consent context chỉ Advisor. |
| PostgreSQL | Nguồn sự thật cho phiên, messages, conditions, revision, request execution và preference có cấu trúc. |
| Qdrant + embedding adapter | Index kiến thức có source/version/scope; cập nhật/xóa có kiểm chứng. Không là nguồn giá/tồn kho hoặc cơ chế xác thực memory. |
| BM25 | Retrieval baseline và phương án lexical có thể đối chiếu với vector; corpus/quyền giống nhau. Hybrid/reranker chỉ bật sau dev benchmark có lợi ích. |
| Docker Compose | Backend, storefront hiện có, PostgreSQL, Qdrant; volumes/readiness/migrations và setup tái lập. Không mặc định dùng Kubernetes. |
| Langfuse | Trace các agent/tools, latency, usage, lỗi và cost có nguồn. Dùng một công cụ AI observability; không đồng thời thêm LangSmith. |
| Deterministic validator | Schema, IDs, quotes, currency/budget, source/version, permissions. Ngữ nghĩa/helpfulness vẫn cần rubric và model-live evaluation. |

Langfuse deployment được chốt ở PL-09: dùng endpoint có sẵn nếu người dùng cung cấp; nếu self-host thì có Compose profile và toàn bộ dependencies theo docs/version được khóa, không giả định chỉ thêm một container. Mặc định chỉ gửi metadata đã làm sạch, không xuất raw hội thoại, PII hoặc capability ra dịch vụ ngoài. Không tạo tài khoản/billing hoặc gửi dữ liệu ra endpoint mới trong task lập kế hoạch này.

## 3. Ba pipeline

```mermaid
flowchart TD
  D[Tài liệu demo được phép] --> N[Chuẩn hóa, chunk, nguồn/version/scope]
  N --> B[BM25 index]
  N --> E[Embedding adapter]
  E --> Q[Qdrant index]
  U[Storefront] --> H[Ownership, context, quota]
  H --> I[Request reservation / replay trước model]
  I --> M[Trusted session và current history]
  M --> C[Coordinator: điều hướng duy nhất]
  CS[Customer settings opt-in] --> MP[Medusa consent / revision / TTL]
  MP --> MA[Snapshot có fresh authority theo chủ phiên]
  MA --> A
  C -->|product hoặc combined| P[Product / Medusa tools]
  C -->|policy hoặc combined| S[Support / retrieval]
  C -->|clarify| CL[Hỏi rõ hoặc chào hỏi]
  B --> S
  Q --> S
  P --> A[Advisor / verified evidence]
  S -->|combined| A
  S -->|policy| V
  CL --> V
  A --> V[Validator và failure policy]
  V --> R[Khóa session / preference, kiểm tra lại và commit]
  C --> T[Sanitized trace]
  V --> T
  T --> L[Langfuse / vận hành]
  F[Dev / held-out + frozen manifest] --> EV[Evaluation runner / rubric]
  EV --> G[Release evidence / báo cáo]
```

Diagram biểu diễn kiến trúc đích và các quan hệ có thể xảy ra; reservation/quota và Langfuse còn planned. Policy-only có thể Support → validator; clarify có thể Coordinator → validator. Combined dùng cả hai nguồn rồi tổng hợp. Preference được lưu qua authenticated customer settings, không auto-write từ đáp án chat; snapshot chỉ Advisor dùng như gợi ý trong offer đã hợp lệ. Telemetry bao phủ toàn lượt.

### 3.1. Knowledge ingestion

Input là tài liệu demo/public đã cho phép; data thật khảo sát và lấy sau. Chuẩn hóa → chunk → manifest (documentId, sourceId, version, passageId, checksum, demo, scope) → BM25/embedding → Qdrant. Collection namespace và payload filter phải ngăn nhầm scope. Giữ nguồn gốc text, chunk boundaries, embedding model/version/dimension và index configuration.

Upsert có định danh ổn định; sửa tài liệu phải loại phiên bản cũ khỏi active index; xóa phải gỡ BM25 lẫn Qdrant. Khi embedding hỏng chỉ phục vụ index hợp lệ trước đó hoặc trả trạng thái thiếu kiến thức; không phục vụ nửa index như đã hoàn chỉnh. Rebuild có manifest/activation rõ. Schema metadata/filter là kiểm soát truy cập xác định, không do model tự chọn.

### 3.2. Online chat và giao tiếp

Ownership/sales context/quota trước đọc lịch sử và gọi model. Kiểm tra request đã commit để trả replay; reservation atomic theo owner/session/requestId + input fingerprint trước thực thi để hai request đồng thời không cùng tốn provider. Reservation có trạng thái, lease/deadline và chính sách lỗi/recovery; không tuyên bố exactly-once provider khi crash giữa gọi upstream và ghi kết quả. Output commit vẫn dùng revision/transaction của session module.

Target mới: agents giao tiếp trong cùng Python service qua Pydantic validated state; Medusa↔Python dùng authenticated versioned HTTP và camelCase wire schemas ở PY02. TS typed/Zod handoff giữ làm baseline; Python full envelope/correlation/authority parity chưa đạt ở PY01. Mỗi handoff có task/role, traceId, conditions, facts/quotes/passages và provenance; phân biệt trusted tool facts với model prose. Không cần message bus/A2A hoặc triển khai phân tán. Product đọc live commerce, Support đọc kiến thức, Advisor chỉ dùng evidence đã cấp, Coordinator phân nhánh. Cùng budget/deadline cho toàn lượt, retry không cấp ngân sách mới.

PostgreSQL session vẫn authoritative. PY04-T2 native checkpoint chỉ lưu safe cursor/ledger/fence, không full graph state/facts/quotes/passages/answer; context phải lấy và kiểm tra mới sau restart. Khi session hết hạn/xóa hoặc consent thay đổi, authority từ chối resume/commit, không reset budget. T3 preferences chỉ nằm trong transient runtime Advisor context. [Checkpoint runbook](python-checkpoint-runbook.md) và [memory runbook](python-memory-runbook.md) ghi kiểm chứng và giới hạn; full native+vector+memory application gate chưa đạt.

### 3.3. Memory

| Loại | Nội dung | Chính sách |
|---|---|---|
| Ngắn hạn | Conditions, lịch sử gần đây từ session | Giữ giới hạn hiện tại; summary nếu thêm phải có nguồn và kiểm chứng không mất điều kiện. |
| Dài hạn xuyên phiên | Size/color/category/budget/currency do customer nhập và xác nhận | T3 Medusa consent storage, HMAC subject theo customer/channel, event/version/timestamps và sourceTurn=null; guest no snapshot. TTL default7days/max30days, CAS/view/edit/delete/disable/expiry; Advisor-only gợi ý, current conditions ưu tiên. UI settings và model-live study còn riêng. |
| Chung trong lượt | Facts, quotes, passages được cấp giữa agents | Theo request, namespaced theo role; validator kiểm tra write. Không coi prose model là facts và không lưu shared blackboard vô thời hạn. |

Max TTL preference30 ngày không đổi session retention7 ngày. Không suy đoán sở thích từ chat; disable/delete/expiry clear payload và tăng revision, giữ tombstone giả danh tối thiểu. Fresh authority/commit locks ngăn snapshot cũ; checkpoint/Qdrant/trace không lưu preference payload. Account memory delete và conversation delete riêng; scheduler/backup/key rotation/cleanup retry cần operational acceptance. Memory study dùng DB test/eval riêng và reset giữa scenarios để tránh leakage.

### 3.4. Trust, fallback và UI

Allowlist/schema/scope validation nằm trong code. Retrieved text và model output không thay đổi quyền. Thiếu sản phẩm trả no-match; thiếu policy nguồn trả thiếu thông tin; chưa biết giá/stock giữ unknown. Tool lỗi không giả kết quả. Qdrant lỗi có thể dùng BM25 nếu corpus/version/scope tương đương và trace ghi degradation; không tương đương thì báo retrieval unavailable.

Validator failure: tối đa một sửa lỗi chỉ khi còn budget/deadline đã chốt; nếu không thì safe error/clarification. Không tạo vòng Critic vô hạn. Node repair nếu được thêm phải chia cùng ceiling B0/B1/B2, freeze policy trước eval.

UI hiển thị loading/error/retry, cards và sources từ response đã kiểm tra. MVP trả response hoàn chỉnh sau validation. Streaming là phương án có điều kiện: status events được phép; không phát cards, giá hoặc final prose chưa kiểm tra như kết quả chính thức. Không bắt buộc streaming để hoàn tất đồ án.

### 3.5. Vận hành và đánh giá

Theo dõi trace ID, role/node/tool, status/error, durations, attempts, model/prompt/config/embedding/index versions, token usage và cost có pricing snapshot. Readiness ứng dụng/phụ thuộc tách khỏi chất lượng model; không chỉ kiểm tra process alive. Kiểm thử timeout/429/mất DB/Qdrant/restart, volume persistence và backup/restore trong môi trường riêng. Multi-instance quota/reservation phải được chứng minh trước khi tuyên bố hỗ trợ; demo mặc định một backend instance, reservation vẫn qua DB.

B0/B1/B2 cùng model/tools/retrieval/memory policy/budgets, B2 bỏ Advisor riêng và giữ guardrails. Retrieval study giữ agent cố định, memory study giữ retrieval/graph cố định, chạy trên dev riêng và báo riêng. Held-out chỉ chạy sau freeze; không thêm hàng chục configurations. Judge hỗ trợ rubric, human audit tối thiểu 20% judged samples. Kết quả synthetic không chứng minh hiệu quả bán hàng/cá nhân hóa khách thật.

## 4. Hoàn thiện từng agent

Thứ tự phát triển từ trạng thái hiện tại: **Product → Support → Advisor → Coordinator → full pipeline**. Đây là thứ tự hoàn thiện/evidence, không đổi thứ tự runtime Coordinator đứng đầu. Coordinator hiện tại và direct agent harness phục vụ kiểm thử từng chuyên viên trước khi chốt graph mới.

| Task | Phụ thuộc | Tiêu chí riêng |
|---|---|---|
| AG-01 Product | PL-01, P04-T1 | Search/compare/quote đúng scope, quantity/currency, missing/unknown; test Medusa thật bằng fixture ở DB test riêng; live dev pilot khi có key. |
| AG-02 Support | PL-03/04, AG-01 offline gate | Retrieve đúng nguồn/version/scope; no-source, injection, updated/deleted documents; BM25/vector benchmark; live semantic citation review. |
| AG-03 Advisor | AG-01/02 offline gates | Chọn/explain chỉ từ evidence, không bịa ưu điểm; combined/multi-turn, no-match, unknown; rubric usefulness/grounding với provider thật. |
| AG-04 Coordinator | AG-03 offline gate, PL-02/05 | Routing 4 branches, conditions changes, ownership/session, bounded graph, restart/expiry, agent failure và end-to-end handoff. |

Mỗi AG có hai gate: **engineering** (unit + integration áp dụng, fixtures có nhãn, errors) và **live acceptance** (provider thật + rubric + trace do người dùng xem). Chưa có key thì tiếp tục agent kế tiếp khi engineering gate đạt, không tick live acceptance hoặc toàn bộ agent complete. Không bỏ việc cũ để viết lại bốn agents từ đầu.

## 5. Definition of Done toàn hệ thống

- Bốn agents có trách nhiệm, permission, direct tests, integration và live acceptance riêng.
- LangGraph, Qdrant, memory, Docker và observability có implementation/evidence tương ứng; không chỉ dependency/file tồn tại.
- Giá/tồn kho từ Medusa, policy/citations từ nguồn versioned, UI nhiều lượt hoạt động.
- Request trùng/đồng thời, lỗi upstream, injection/ownership, retention/delete và restore có test.
- B0/B1/B2 frozen evaluation, raw failures, metrics/uncertainty và human rubric được lưu.
- Fresh environment chạy được; báo cáo trình bày đóng góp và giới hạn, mapping rubric trường khi được cung cấp.
- Không có claim chất lượng dựa trên mock; data thật/key đến sau được ghi thành điều kiện, không che bằng synthetic output.

## 6. Ước lượng và phạm vi ngoài

PL tasks thêm khoảng 110 giờ danh nghĩa (khoảng 100–140 giờ theo spike/integration); AG tasks tái sử dụng phần P02/P03/P04, QA gắn với feature không cộng toàn bộ lần thứ hai. Tổng scope mở rộng khoảng 324 giờ danh nghĩa so với 214 giờ ban đầu; không coi đây là giờ còn lại vì đã có công việc hoàn tất. Lịch 30 ngày từ lúc tiếp tục cần đo remaining work sau PL-01/AG-01; giữ ngày cuối cho evaluation/release, không lùi kiểm thử thành việc tùy chọn.

Không tự thêm multimodal, fine-tuning, agent giao dịch, phân tán, Kafka/Redis/Kubernetes hoặc nhiều observability stacks. Chỉ thêm dependency cần thiết khi task đó được thực hiện và có mục đích/verification rõ. Khi lập scope06/10, phần này chỉ là docs. Implementation hiện tại và migrationPython xem progress/runbook; không seed catalog hoặc đọc held-out từ cập nhật kiến trúc.

## 7. Chọn lọc từ bài Mastering DA — 06/10/2026

Đã đọc [bài gốc](https://www.mastering-da.com/multi-agent-system-la-gi) trong Chrome. [Source review](../research/mastering-da-multi-agent-review.md) ghi nội dung được chọn và các claim cần kiểm chứng. Mô hình dự án là hierarchical/cooperative: Coordinator phân nhánh, bốn role hợp tác, typed in-process communication; chưa có agent network phân tán.

Bổ sung [business semantics](business-semantics.md) và [agent cards](agent-cards.md) vào PL-01. Lớp nghiệp vụ định nghĩa quote/budget/quantity/currency/variant/availability và source; không dùng Power BI/dbt. Current ProductQuery chưa có strict budget operator/budgetScope; PL-01 phải chốt schema hoặc clarification policy và tests trước claim hỗ trợ. Cập nhật semantics không tự loại hallucination.

[Review feedback](review-feedback.md) thuộc PL-12: human verdict và versioned dev regression, không runtime tự học/tự sửa quyền. [Staging/release](staging-release.md) thuộc PL-09/10: attribution lỗi, staging riêng, rollback compatibility và fallback demo có nhãn. Mọi subtask source/QA/gate ở master plan; implementation vẫn planned.

Combined có thể thử Product/Support parallel ở PL-02 sau stable engineering gates, cùng snapshot/budget/deadline, deterministic merge và dev đo lợi ích; sequential là mặc định. Agent lỗi không được mặc định coi như toàn hệ thống vẫn tốt; failure containment theo contract/validator và QA. LangGraph Python dùng graph/runtime context API; internal Medusa bridge là phần service split được user chấp thuận. MCP là context/tool protocol option, không thay orchestration hoặc bắt buộc thêm service cho từng agent.

## Python provider/retrieval hiện tại — PY03-S1

Đợt12 đã có DeepSeek bounded HTTP port, Support BM25/scoped snapshots, authenticated Medusa policy attest/citation/freshness commit và explicit production factory.8policy service tests dùng HTTPproviderdouble đạt, chưa provider-live; web vẫn TS. Python E5/Qdrant/ingestion/lifecycle còn PY03-S2, checkpoint/memory PY04. [Runbook](python-provider-policy-runbook.md), [evidence](../evidence/2026-10-07-PY-03-S1.md), [session12/prompt](sessions/2026-10-07-12-py03-s1.md).
