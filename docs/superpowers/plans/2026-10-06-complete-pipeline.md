# Complete Pipeline Implementation Plan

**14/10/2026 — PL09-S1 verified scoped engineering, chờ userreview.** Docker restart được user cho phép; image ClickHouse truncated đã repair cùng digest và healthIPv4 được sửa. RealLangfuse readiness/authAPI/browser đạt; final10/10telemetry,11traces/136storedspans với4roles/parentage/commit/fault/sharedbudget/replayoriginalmetadata. Backend462tests/38suites/types/guardedlint;607capturedspans/116provider metadata rows privacy đạt. DevSELECT7counts0;3ownednamespaces/state cleaned,17recordedPythonPIDs absent,sharedresource names giữ nguyên. Dashboard đã cleanup; xem screenshots/metadata pilot. Chưa model-live/semanticquality/hosting/PL10/11. [Final receipts](../../evidence/logs/2026-10-13-pl09-s1/langfuse-20261014-112301/). Các snapshots pending phía dưới là lịch sử trước restart.

**14/10/2026 — PL09-S1 vẫn in_progress:** disk gate đạt (17,42 GiB trống), loopback13090 trống; Docker engine/status timeout15s trên host, RAM/inventory chưa xác minh. Source không đổi nên giữ engineering checks trước, không rerun app tests. Fresh dev SELECT7counts0, 15ownedPythonPIDs absent và privacy335capturedspans/72metadata records đạt; chưa có Langfuse thật/REST/browser. Không pull/up hoặc tạo tài nguyên test mới. Kế tiếp phục hồi Docker → preflight/harness → real traces/browser → cleanup/audits → checkpoint PL09, chưa PL10/11. [Fresh receipts](../../evidence/logs/2026-10-13-pl09-s1/continuation-20261014-104303/). Restart Docker chưa thực hiện vì có thể tác động Qdrant/dev/shared containers.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Thực hiện trong chat hiện tại; không tự gọi subagent hoặc tạo chat mới. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hoàn thiện từng agent và tích hợp LangGraph, retrieval/memory, Medusa/UI, observability, Docker, kiểm thử và evaluation thành hệ thống có evidence cho đồ án tốt nghiệp.

**Architecture:** Target07/10: MedusaTypeScript authoritative commerce/session/owner vàAI servicePython/FastAPI chứa4roles/Pydantic/LangGraph. Authenticated internal HTTP bridge/Python provider/retrieval/checkpoint theo PY01–04; PostgreSQL/Qdrant/validator/Langfuse scope giữ. TS source/evidence là baseline đến khi switch được nghiệm thu.

**Tech Stack:** Medusa2.19.0/Corepackpnpm10.11.1/PostgreSQL; Python3.12.14/uv/Pydantic2/FastAPI/LangGraph Python1.2.14. Qdrant/embedding/Docker/Langfuse/CI theo task; không nâng Medusa hoặc triển khaiLangGraph.js. [Python design](../specs/2026-10-07-python-ai-service-design.md), [PY01 plan](2026-10-07-py01-ai-service.md), [runbook](../../implementation/python-ai-runbook.md).

**Spec:** [complete-pipeline.md](../../implementation/complete-pipeline.md), [testing-strategy.md](../../implementation/testing-strategy.md).

## Global Constraints

- Giữ bốn vai trò; Product → Support → Advisor → Coordinator là thứ tự hoàn thiện, không đổi thứ tự runtime.
- Bảo toàn source dirty/evidence P00–P03; không reset/commit/push ngoài yêu cầu.
- Không seed catalog vào DB dev `_clean`; fixture integration chỉ DB test/demo riêng đã xác minh. Data thật/key chọn sau, không tải hoặc lấy lại từ backup.
- Migrations mới sinh bằng Medusa CLI; migrate với `--skip-scripts`; không sửa migration cũ/raw DB client trong application.
- Secrets chỉ env local, không copy/print/log; schema/allowlist/context bằng code.
- Session retention 7 ngày giữ nguyên; preference demo tối đa 30 ngày, chỉ customer xác thực opt-in; guest không có cross-session preference mặc định.
- B0/B1/B2 cùng tools/data/retrieval/memory policy/model/settings/ceilings; dev trước freeze trước held-out; giữ validator trong B2.
- Không dùng mock/integration làm live quality acceptance. API key thiếu không chặn engineering tasks độc lập.
- Files/commandsTS dưới đây mô tả baseline/ownerMedusa; AI implementation paths chuyển Python theoPY01–04. Chỉ tick engineering/live theo progress/evidence, không dùng oldTSpaths làm lệnh triển khaiPython.

## Quy ước thực hiện

Đây là master plan cho nhiều subsystem. Trước task code, đọc source/API version hiện tại và viết task plan thao tác nhỏ tương ứng trong cùng thư mục plans; không scaffold toàn bộ backlog. Giữ inputs/outputs theo `contracts.ts` đã có; PL-01 chốt schema bổ sung trước callers, không tự suy đoán chữ ký framework từ tài liệu master này.

Mỗi task dùng vòng chung: (1) kiểm tra prerequisites/source; (2) viết regression/negative test chứng minh hành vi; (3) chạy test để xác nhận lỗi cần sửa; (4) implement đúng scope; (5) chạy tests + checks liên quan; (6) lưu evidence/progress và báo người dùng. Không viết test mirror implementation hoặc tests cho sửa docs đơn giản. Tasks PL/AG chưa thực hiện đều `planned`; checkbox dưới đây không là task đã chạy.

Commands unit/checks hiện có, chạy từ `apps/backend`:

```bash
rtk corepack pnpm run test:unit
rtk corepack pnpm run lint
rtk corepack pnpm exec tsc --noEmit
```

Safe session regression hiện có: `rtk corepack pnpm run ai:test:modules` và `rtk corepack pnpm run ai:test:http`. Runner này chưa bao gồm adapters/chat/pipeline suites. P04-T1 tạo `integration-tests/ai-pipeline-runner.cjs`, config test mode `integration:pipeline` với suites `integration-tests/ai-pipeline/*.spec.ts`, script `ai:test:pipeline` và allowlisted suite selector. Mỗi invocation cấp DB test mới và/hoặc Qdrant collection test riêng; preflight trước reset/delete. PL-03 bổ sung knowledge mode, các task sau bổ sung mode tương ứng. Lệnh tương lai chỉ chạy sau script/suite có thật và environment được kiểm tra.

## Coordinator baseline và runtime routing bắt buộc

B1 có **1 Coordinator + 3 chuyên viên**, tổng 4 roles. Coordinator hiện tại dùng xuyên quá trình xây từng specialist; PL-01-S3 phải recheck routing/schema trước P04-T1. Không đặt điều hướng lần đầu ở cuối backlog. AG-04 kiểm chứng hoàn thiện graph+memory+handoff+live routing sau các chuyên viên. Không đổi estimate hoặc thêm agent.

Runtime: server identity/context → Coordinator validated plan → LangGraph/executor dispatch → evidence/answer validation → session commit. `product`: Product→Advisor; `policy`: Support; `combined`: Product+Support→Advisor; `clarify`: hỏi lại/chào hỏi. Graph chỉ chạy nhánh cần thiết, invalid branch không dispatch.

- [x] PL-01-S3 recheck core bốn nhánh, trusted condition/quantity patch và invalid plan trước adapter integration; giữ legacy unit/regression evidence separate với lần chạy mới.
- [ ] PL-02 graph schema/conditional edges xuất phát từ một Coordinator; assert chuyên viên không bypass dispatcher hoặc tự gọi backend/role mới; code/runtime không đếm thành LLM agent.
- [ ] AG-04/QA-02 nghiệm thu trace một routing authority, đúng branches/handoff, safe invalid output và shared budget/deadline kể cả retry; live semantic routing chờ key.

## Mapping và phụ thuộc

EXT-01…EXT-12 đã trao đổi tương ứng PL-01…PL-12; QA-01…QA-08 là test matrix được tích hợp trong từng task, không tạo bộ sản phẩm thứ hai. AG-01…04 là acceptance/hardening cho role hiện có, không thêm bốn agent mới.

```mermaid
flowchart LR
  PL01[PL-01 Contracts] --> P04T1[P04-T1 Medusa tools]
  P04T1 --> AG01[AG-01 Product]
  AG01 --> PL03[PL-03 Ingestion]
  PL03 --> PL04[PL-04 Retrieval]
  PL04 --> AG02[AG-02 Support]
  AG02 --> AG03[AG-03 Advisor]
  AG03 --> PL02[PL-02 LangGraph]
  PL02 --> PL05[PL-05 Memory]
  PL05 --> AG04[AG-04 Coordinator]
  AG04 --> PL06[PL-06 Reliability]
  PL06 --> P04T2[P04-T2 Chat workflow]
  P04T2 --> PL07[PL-07 Trust]
  PL07 --> UI[P04-T3 / PL-08 UI]
  UI --> OPS[PL-09 / PL-10 / PL-11 Ops]
  OPS --> EVAL[PL-12 / P05 Evaluation]
  EVAL --> REL[P06 / P07 Delivery]
```

Đây là thứ tự mặc định một người triển khai. Docs, cases và unit harness có thể chuẩn bị độc lập trong từng task, không đồng nghĩa gọi nhiều agents triển khai. AG engineering gate trước AG tiếp theo; live gate chờ key nhưng phải có trước final quality acceptance.

## PL-01 — Hợp đồng pipeline và business semantics (8 giờ thêm)

**Dependencies:** P03 offline/DB/HTTP evidence. **Files:** sửa `apps/backend/src/lib/ai/contracts.ts`, `validation.ts`, `telemetry.ts` nếu cần schema mới; tạo `src/lib/ai/__tests__/pipeline-contracts.unit.spec.ts`; cập nhật architecture/test matrix. **Inputs/outputs:** RunContext/ChatResult hiện có → role handoff/provenance/state/error và request identity schema dùng chung; chốt names trong code trước PL-02/05/06.

- [x] Đối chiếu contracts/tool dispatcher hiện tại với spec, ghi dữ kiện trusted và prose untrusted; giữ compatibility B0/B1.
- [x] Viết tests cho missing provenance, cross-scope facts, unknown amount/stock, invalid handoff version/scope; request fingerprint/reservation theo PL-06; schema không nhận capability/header.
- [x] Bổ sung schema tối thiểu, cập nhật caller chịu ảnh hưởng và manifest version; chạy unit, lint/typecheck.
- [x] Evidence `YYYY-MM-DD-PL-01.md`; DoD: schema/handoff/error nhất quán, không thay agent behavior ngầm. QA-01/05.

## P04-T1 + AG-01 — Hoàn thiện Product (giờ nằm trong phần core)

**Dependencies:** PL-01. **Files:** Medusa adapters và integration trong [P04](../../implementation/phases/04-integration.md); thêm safe runner/config/script nói trên, `integration-tests/ai-pipeline/adapters.spec.ts`, `src/lib/ai/__tests__/product-acceptance.unit.spec.ts`; cập nhật `agents/product.ts`/prompt chỉ khi tests chứng minh cần. **Interface:** CatalogProvider/CommerceProvider hiện có, quantity/amount semantics giữ nguyên.

- [ ] Tra API Medusa 2.19, viết schema/filter/price/availability tests và safe runner preflight; fixtures chỉ DB test riêng.
- [ ] Implement bounded adapter qua module/query/workflow; verify published/channel/region, price exponent conversion và unknown inventory.
- [ ] Chạy unit + `rtk corepack pnpm run ai:test:pipeline -- adapters` sau khi script có thật; inspect tool outputs và session regression phù hợp.
- [ ] AG-01 engineering: tìm/so sánh/quote và negative paths đạt. AG-01 live: 10–20 dev cases khi key có, rubric/trace và người dùng xem. Chưa có key để live pending. QA-01/03/05/08.

## PL-03 — Knowledge ingestion (8 giờ thêm)

**Dependencies:** AG-01 engineering gate. **Files:** tạo `src/lib/ai/knowledge/{manifest,ingest}.ts`, `embeddings/provider.ts`, `adapters/qdrant-knowledge.ts`, `src/scripts/ai-index-knowledge.ts`, `src/lib/ai/__tests__/knowledge-ingest.unit.spec.ts`, `integration-tests/ai-pipeline/knowledge.spec.ts`; cập nhật package scripts/dependencies/env template và runbook. **Interface:** versioned demo documents → active index manifest; retrieval vẫn trả PolicyPassage của KnowledgeProvider.

- [x] Chốt embedding model/dimension/token limits và Qdrant version theo docs/spike; chưa key thì dùng deterministic embedding stub cho contract tests, không gọi đó là semantic evidence.
- [x] Test stable IDs/upsert, document version replacement/delete, payload scope filtering, failed batch activation/dimension mismatch; không dùng data thật.
- [x] Implement indexing dry-run/default, explicit apply vào local test/demo collection; thêm safe knowledge runner mode.
- [x] Chạy unit + `rtk corepack pnpm run ai:test:pipeline -- knowledge` khi script/services sẵn sàng. DoD: real Qdrant upsert/query/update/delete và manifest verified; local E5 semantic pilot đạt; LLM-live/benchmark/deployment còn gates riêng. QA-03/05/07.

S1/S2 engineering đạt phạm vi single-host/demo ngày07/10: [S2 evidence](../../evidence/2026-10-07-PL-03-S2.md), [đợt06](../../implementation/sessions/2026-10-07-06-pl03-s2.md). Conservative retired GC giữ orphan/legacy thiếu marker để audit. Threshold/Recall/MRR thuộc PL-04 tiếp theo.

## PL-04 — Retrieval benchmark và fallback (10 giờ thêm)

**Dependencies:** PL-03. **Files:** sửa `adapters/{fixture-knowledge,qdrant-knowledge}.ts`, `retrieval/`, `ai-evals/scripts/retrieval.ts`; tạo `ai-evals/manifests/retrieval/`, `src/lib/ai/__tests__/retrieval-acceptance.unit.spec.ts`; mở rộng knowledge integration suite. **Interface:** query + trusted scope → bounded passages từ cùng corpus/version, retrieval configuration ghi manifest.

- [x] Gán oracle passage IDs trên dev cases; giữ corpus/chunks/scope giữa BM25 và vector, không tuning held-out.
- [x] Test no-source, wrong scope/version, deleted passage, Qdrant failure và BM25 fallback chỉ khi active corpus tương đương.
- [x] Đo Recall@k/MRR và latency; chỉ thử hybrid/rerank nếu dev error analysis cho thấy cần, ghi cả cấu hình không tốt.
- [x] Chạy unit/knowledge integration và retrieval runner có configuration flags sau khi đã thêm flags thực tế. DoD: semantic retrieval có embedding thật hoặc gate đó pending, không dùng stub để kết luận vector hơn BM25. QA-01/03/08.

Engineering single-host/demo và semantic dev đạt07/10: [PL-04 evidence](../../evidence/2026-10-07-PL-04.md), [đợt07/prompt AG-02](../../implementation/sessions/2026-10-07-07-pl04.md), [runbook/raw/error analysis](../../implementation/retrieval-runbook.md).48devcases, BM25 Recall.8611/MRR.8472 vs E5.86 Recall.8333/MRR.875; no-answer12/12 cả hai. Giữ BM25 default, vector dev candidate opt-in; hybrid/rerank chưa triển khai.11fallback +19knowledge cases/322unit; no held-out/LLM/UI. AG-02 cần xét multi-source/paraphrase coverage, không mặc định similarity threshold chứng minh claim.

## AG-02 / AG-03 — Hoàn thiện Support rồi Advisor (giờ core)

**Dependencies:** AG-02 cần PL-04; AG-03 cần AG-01/02 engineering gates. **Files:** `agents/{support,advisor}.ts`, prompts tương ứng, `validation.ts` khi cần; tạo `__tests__/{support,advisor}-acceptance.unit.spec.ts` dưới lib/ai, dev review/rubric trong ai-evals. **Interface:** Support dùng KnowledgeProvider/passages; Advisor chỉ nhận verified product/policy evidence từ handoff.

- [x] AG-02-S1 engineering: structured whole-passage claims/source citations, partial/insufficient/no-source, nguồn cũ/xóa, scope/injected tool guards;342unit/14Support Qdrant/16real E5-scripted contracts và19knowledge/11retrieval regression. [Evidence](../../evidence/2026-10-07-AG-02-S1.md), [runbook](../../implementation/support-runbook.md), [đợt08/prompt AG-03](../../implementation/sessions/2026-10-07-08-ag02-s1.md). Đây là mốc đợt08; Advisor structured combined guard đã tiếp nối ở AG-03-S1 bên dưới.
- [ ] AG-02 live:10–20devcases/rubric kiểm tra relevance/coverage/qualifiers và source hỗ trợ phát biểu; scripted oracle16/16 không thay chất lượng model. Full content injection/source-change during generation pending PL-06/07.
- [x] AG-03-S1 engineering: structured selection/refs + deterministic render từ facts/quotes/whole-policy passages; combined/no-match/unknown/đổi nhu cầu;375unit/15Advisor PG/16Support Qdrant và scoped regressions. [Evidence](../../evidence/2026-10-07-AG-03-S1.md), [runbook](../../implementation/advisor-runbook.md), [đợt09/prompt PL-02](../../implementation/sessions/2026-10-07-09-ag03-s1.md).
- [ ] AG-03 live:10–20devcases/rubric relevance/helpfulness/grounding/coverage; scripted decisions không chứng minh model quality.
- [x] Lưu engineering evidence riêng AG-02-S1/AG-03-S1, prompt/source/config hashes và raw records; không gọi thêm reviewer agent. QA-01/03/05 subsets.
- [ ] Live evidence/rubric cả AG-02/03; QA-08 semantic acceptance/final freeze.

AG-02-S1/AG-03-S1 đã lưu support-v2/advisor-v4/source/run hashes; live gates giữ pending. B0 còn free prose: thiết kế shared structured guardrails trong Advisor runbook phải triển khai/chốt trước P05fair freeze. Provisional evaluation manifests lệch source/prompt, không tự regenerate bằng runner đọc held-out. User đã chọn Python; PY01 đợt10 và PY02 đợt11 đã kiểm chứng engineering, PY03 kế tiếp chờ xác nhận.

## PL-02 — LangGraph Python / checkpoint (estimateJS cũ10giờ, cần đo lại)

**Dependencies:** AG03/PL01TSbaseline, PY01–04migration. **Files:** `apps/ai-service/src/medusa_ai/graph.py`, `runtime.py`, `agents/`, `tests/test_graph.py`; durable checkpoint/Python persistence design ởPY04 sau authenticated bridgePY02. **Interface:** Python run_chat→camelCaseChatResult;Medusa session authority/owner/sales giữ ởbackend.

- [x] PY01 graph/context API/version pin,4branches/sequential/attempt-deadline/history/termination;35graph tests/offline smoke. Khôngcheckpointer hoặcresume. [Evidence](../../evidence/2026-10-07-PY-01.md).
- [x] PY02 authenticated bridge +handoff guards/parent correlation/scope integrity;10 two-process tests, không cấp client checkpoint/owner/capability. [Evidence](../../evidence/2026-10-07-PY-02.md).
- [x] PY04-T1/T2 durable schema/thread-owner authority/TTL/delete, real PostgreSQL persistence/native LangGraph restart/replay/expiry/fencing và cumulative budgets. T3 bind consent/preferences vào fresh authority, không persist preference payload. [T2 evidence](../../evidence/2026-10-09-PY-04-T2.md), [T3 evidence](../../evidence/2026-10-09-PY-04-T3.md). Default checkpoint `off`; full native+vector+memory combination còn riêng.
- [ ] Full PL02 acceptance sauPY02/PY04 +samePythonB0/B1guardrails/live routingAG04. QA01/02/03/07;PythonASGI không thayDB/service tests.

## PL-05 — Memory policy và persistence (10 giờ thêm)

**Dependencies:** PY02/PY04 và P03-T2/T3. Medusa giữ consent/preferences trong module conversation để khóa cùng commit; Python chỉ nhận context theo lượt. **Files thực tế T3:** `apps/backend/src/modules/ai-conversation/{models/preference.ts,preference-service.ts,service.ts}`, CLI migration `Migration20261009132538.ts`; `src/lib/ai/memory/{contracts,http}.ts`, `src/lib/ai/__tests__/shopping-memory.unit.spec.ts`; `src/api/store/ai/preferences/[salesChannelId]/route.ts`, `src/workflows/{ai-preference,ai-memory-authority}.ts`, cleanup job; `apps/ai-service/src/medusa_ai/memory.py`, memory tests và `integration-tests/ai-pipeline/{python-memory,python-memory-runtime}.spec.ts`. Không tạo module identity riêng hoặc Qdrant user profile.

- [x] T3.1 chốt size/color/category/budget allowlist, server customer/channel HMAC scope, explicit customer consent; guest snapshot null, Advisor-only hint và current conditions giữ nguyên. [Design](../specs/2026-10-09-py04-t3-memory-design.md).
- [x] T3.2 module/workflow/file-based API/migration mới: view/edit/disable/delete, CAS revision, default7days/max30days, GET no renew, payload clear/TTL/bounded cleanup. Provenance settings/event/version, sourceTurn=null; không auto lưu raw chat. [Runbook](../../implementation/python-memory-runbook.md).
- [x] T3.3 fresh native/stateless authority, memory-bound inputDigest, atomic session+preference commit; guest/cross-customer/channel/withdrawal/expiry/race/process reload/SIGKILL/no-reset và cleanup pending kiểm chứng. Conversation retention7days/checkpoint cleanup giữ semantics T1/T2, account preference delete riêng.
- [x] T3.4 units/static, safe `ai:test:pipeline -- python-memory` và `-- python-memory-runtime`,20T2+10PY02+8PY03S1 regressions, source/wheel/DB/resource/docs audits. 18API+13runtime cases; QA-01/02/03/04/05/07 scoped engineering. [Evidence](../../evidence/2026-10-09-PY-04-T3.md), [session16](../../implementation/sessions/2026-10-09-16-py04-t3.md).
- [ ] Full native+vector+memory application gate, scheduler/cleanup retry/backup/key rotation/restore acceptance và UI controls PL-08 đã scoped engineering; user/live acceptance còn riêng; live personalization/memory study theo PL-12. T3 không tự đóng full PL-05 hoặc AG-04.

## AG-04 — Hoàn thiện Coordinator (giờ core)

**Dependencies:** PY02/PY03/PY04 và PL05; AG03TSbaseline. **Files:** `apps/ai-service/src/medusa_ai/agents/coordinator.py`, prompts/graph/memory, Python Coordinator/service integration tests vàdevtraces; TSrouting suites giữbaseline. **Interface:** trusted current input/history → bounded branch plan, không tự cấp tool permissions. T3 preferences chỉ vào transient Advisor hint để xếp hạng offer đã hợp lệ; Coordinator không nhận/merge preferences vào routing conditions.

- [ ] Test clarify/product/policy/combined, changing/resetting conditions, preference conflicts, quantity/currency và invalid owner context.
- [ ] Chạy graph/persistence restart/expiry tests, ensure deleted session không resurrect từ checkpoint.
- [ ] Live 10–20 dev routing/multi-turn cases khi có key; review branch/handoff với người dùng. DoD engineering/live tách riêng. QA-01/02/03/05/08.

## PL-06 — Reliability và chống thực thi trùng (10 giờ thêm)

**Dependencies:** AG-04 engineering; PL06-S1 bắt đầu bằng engineering preflight/regressions sau PY04-T3, full live AG gate giữ riêng. P04-T2 triển khai sau hoặc cùng task có boundary rõ. **Files:** mở rộng conversation module bằng execution model/migration mới, Python-turn workflow/execution helpers và integration/HTTP tests; chốt file/state machine cụ thể trong S1 design trước code. **Interface:** requestId + owner/session + input fingerprint + revision → durable reserve/replay/run/validate/commit/recover/fail, có lease/deadline/quota boundary.

**11/10 PL06-S1 verified scoped engineering:** new `ai_turn_execution` model/CLI migration, context/session/memory hashes, session→execution transaction lock, local quota60distinct/session, max3native deliveries, fence/original20s cap, callback authority và atomic commit.15DB+10faultHTTP và native/memory/provider regressions đạt. [Evidence](../../evidence/2026-10-11-PL-06-S1.md), [runbook](../../implementation/python-turn-reservation-runbook.md), [session17/prompt S2](../../implementation/sessions/2026-10-11-17-pl06-s1.md). Snapshot S1: generated migration chưa áp dev; lúc S1 public API/security và whole PL06 còn pending. S2 hiện tại xem đoạn tiếp theo. Không distributed/global quota/web executor switch hoặc exactly-once upstream billing.

- [x] S1 scoped: committed replay trước model, same-input in-flight concurrency (attempt counter), changed input conflict, stale revision, lease expiry và crash-after-upstream ambiguity.
- [x] S1 scoped: atomic reservation qua module/service/workflow; native transport recovery và Python429 retry trong original budget; DB failure không trả success/persist giả.
- [x] S1 scoped: safe execution + real HTTP suite sau runner mở rộng, fault injection chỉ local/test service; không hứa exactly-once upstream billing khi crash.
- [x] S2/P04-T2-S1 scoped: public thin Python route, trusted auth before bounded body, safe errors/projection, durable quota + local admission; 19 public HTTP, public native receipt/SIGKILL và consent withdrawal.
- [ ] Full PL06/P04-T2 DoD: API/storage engineering đã có S1/S2; full application combination, deployment abuse/recovery and trust/security acceptance còn gate riêng. QA-02/04/07.

**11/10 PL06-S2 verified scoped engineering:** 444 TS/365 Python, 19 public HTTP, 22 native, 13 memory runtime và hồi quy/package/audits đạt; dev 7 counts 0. [Evidence S2](../../evidence/2026-10-11-PL-06-S2.md), [runbook](../../implementation/python-public-turn-runbook.md), [session18/prompt security](../../implementation/sessions/2026-10-11-18-pl06-s2.md). Process admission 120/min global và 20/min principal không là distributed/IP/customer session-creation limiter. Migration dev và web executor giữ nguyên.

AG04 S1 preflight verified clarify/product/policy/combined/current-input/preferences/auth/expiry/delete trong relevant suites. Các checkbox AG04 full acceptance/live giữ pending; full native+vector+memory combination chưa chạy. S2 public API và PL07-S1 trust/security scoped engineering đã đạt; đợt tiếp P04-T3/PL08-S1 UI/browser E2E, giữ web executor; staged candidate recovery/ops cần design riêng khi chọn triển khai.

## PL-07 — Trust/security acceptance (8 giờ thêm)

**Dependencies:** P04-T2, engineering AG gates. **Files:** Python graph/grounding/provider/ports và `tests/test_security.py`; Medusa session/turn/preferences middleware +`public-security.unit.spec.ts` +public/native/memory HTTP suites. Dev/held-out datasets giữ nguyên.

- [x] Chọn threat cases: retrieved/user injection, forbidden tools, forged IDs/quotes/citations, cross-channel/owner memory và secret in errors.
- [x] Test guardrails deterministic; giữ unknown/no-source/safe errors, bounded repair chỉ nếu policy frozen và budget còn.
- [x] Chạy targeted unit/service/HTTP regressions, inspect sanitized traces. DoD: không bypass quyền/validator; semantic truth còn rubric riêng. QA-01/04/05.

- [ ] Full PL07/QA05 acceptance: model-live robustness/relevance và deployment abuse/telemetry/secret rotation riêng; UI escaping/URL/capability/CSRF scoped assistant đã PL08-S1 engineering; deterministic evidence không chứng minh injection immunity.

**12/10 PL07-S1 verified scoped engineering:** 451 TS/396 Python,23 public/security +19 preferences,31 adversarial graph cases và relevant realPG/HTTP/source-wheel/audits đạt. [Evidence](../../evidence/2026-10-12-PL-07-S1.md), [runbook](../../implementation/python-security-runbook.md), [session19/prompt UI](../../implementation/sessions/2026-10-12-19-pl07-s1.md). Dừng checkpoint19; tiếp P04-T3/PL08-S1; chưa đổi website hoặc migration dev.

## PL-08 — UI contract, memory controls và E2E (8 giờ thêm)

**Dependencies:** P04-T3 implementation, PL-05/07. **Files:** storefront `src/lib/data/ai-chat.ts`, server-only `src/lib/ai-ui/*`, `src/modules/chat/components/*`, assistant page/nav; `e2e/ai-chat.spec.ts`, browser config/runners và `ai:test:e2e`; Medusa presentation workflow/API, env template/[UI runbook](../../implementation/storefront-ai-ui-runbook.md).

- [x] PL08-S1 engineering: session reload/expiry/loading/error/retry/empty, current cards/sources; customer preference opt-in/view/edit/disable/delete/CAS/TTL.
- [x] MVP final response sau validation; secrets ở server, escaped text, raw price/prose không thành authoritative cards. Cookie/context/Origin/DOM/RSC/storage/capability gate đạt scoped assistant.
- [x] Browser automation scripted provider trong freshownedDB/Nextcopy; production build/types/scoped lint/source/resource/privacy evidence và screenshots. Existing legacy lint không ảnh hưởng scoped assistant checks, chưa sửa toàn bộ legacy.
- [ ] User UI walkthrough/feedback và live UI→provider→Medusa khi key/data sẵn sàng; productionTLS/browser/upgrade gate.
- [ ] Full PL08/P04-T3 DoD: user acceptance/live/full runtime configuration +deployment readiness còn riêng; streaming future conditional. QA04/06/08.

**Snapshot checkpoint20 — 13/10 PL08-S1 verified scoped engineering:** 454TS/396Python/8UIunit,7integrationgroups với10browsercases;102 relevant regressions/static/ownedbuild/audits. [Evidence](../../evidence/2026-10-13-PL-08-S1.md), [session20/prompt PL09](../../implementation/sessions/2026-10-13-20-pl08-s1.md). Không đổi website/DB dev; memory/checkpoint defaultoff và BM25. Tại checkpoint20: dừng để userreview, PL09/10/11 chưa thực hiện; trạng thái PL09 mới nhất ở mục kế dưới.

## PL-09 — Langfuse / metrics và failure taxonomy (14 giờ thêm)

**Preflight mới 13/10/2026 15:29:** source/runtime giữ nguyên; host còn 2,61 GiB, Docker info timeout sau 10 giây, cổng 13090 trống. Chưa pull/up hoặc chạy lại tests. Audit read-only của DB dev (7 counts bằng 0), tài nguyên test và metadata đã lưu đã có receipt mới. Dashboard/browser/Docker audit vẫn pending; tiếp PL09 sau khi host còn ít nhất 10 GiB và Docker hoạt động. [Fresh evidence](../../evidence/logs/2026-10-13-pl09-s1/continuation-20261013-082922/)

13/10/2026: **PL09-S1 in_progress**; Python418/backend461/UI8, static/types/guarded lint, telemetry9realDB/HTTP và102regressions, package50files/import/fingerprint/source/privacy/dev audits đã có. [Design](../specs/2026-10-13-pl09-s1-observability-design.md), [tasks](2026-10-13-pl09-s1-observability.md), [session21](../../implementation/sessions/2026-10-13-21-pl09-s1.md), [runbook](../../implementation/observability.md). Real dashboard/REST/browser/views và Docker resource audit pending host≥10GiB/daemon ready; không đóng wholePL09 từ payload receipts. Không tự PL10/11. Giữ một Coordinator+3specialists.

**Dependencies:** PL-06/07; spans có thể chuẩn bị từ PL-01. **Files thực tế:** Python `observability.py` và runtime/graph/API/native instrumentation; Medusa `telemetry/metadata.ts`, `ai-python-turn.ts`, `__tests__/observability.unit.spec.ts`, `integration-tests/ai-pipeline/telemetry.spec.ts`; env templates, owned Langfuse harness/profile và `docs/implementation/observability.md`. Legacy TS telemetry/source được giữ.

- [x] Chốt SDK/API/version, local self-host profile dependencies hoặc endpoint có sẵn; default metadata only, không auto-export transcript ra cloud mới.
- [x] Test trace parent-child correlation, failures/usage/retries/version/cost unknown, redaction và exporter unavailable không phá chat (unit + real DB/HTTP captured payload, chưa dashboard).
- [ ] Verify spans đến dashboard thật (local nếu chưa endpoint), dựng views cho error rate/p95/tokens và cấu hình ngưỡng theo dev pilot.
- [ ] DoD: trace thực tế truy được nguyên nhân lỗi, không log secret/PII; dashboard existence không chứng minh AI quality. QA-05/07.

## PL-10 — Container, staging, readiness, backup/restore (8 giờ thêm)

**Dependencies:** app integration và PL-03/09 deployment decisions. **Files:** `apps/backend/Dockerfile`, `apps/storefront/Dockerfile`, root `.dockerignore`, `compose.yaml`, `compose.observability.yaml` nếu self-host; readiness route `src/api/ai-ready/route.ts` và helper; `docs/implementation/container-runbook.md`, release service tests.

- [ ] Production gateway/private-network/TLS, trusted proxy allowlist, shared Redis atomic admission cho session creation/customer/guest/IP/global +active concurrency; fail-closed/multi-worker/restart/abuse tests. Local Medusa leases cần sticky callback routing hoặc durable authority design trước scale. Xem [PL07 decision](../../implementation/python-security-runbook.md#quyết-định-vận-hành-cho-pl10); chưa deploy/thêm distributed stack.
- [ ] Lock compatible image/runtime versions, env templates/secrets/volumes/network/readiness; backend migration `--skip-scripts`, không auto-seed.
- [ ] Test fresh DB/Qdrant startup, app dependencies readiness, restart/volume persistence, DB/Qdrant backup và restore vào đích riêng.
- [ ] Verify storefront build runtime requirements (region/catalog bootstrap của Medusa) theo source thực tế; fixture demo chỉ DB demo riêng đã xác minh.
- [ ] DoD: clean-environment Compose + real service/readiness/restore + live E2E nếu key có. Không coi local Compose là hosted deployment. QA-03/06/07.

## PL-11 — CI / reproducibility (6 giờ thêm)

**Dependencies:** QA harness và PL-10. **Files:** `.github/workflows/ai-quality.yml`, package scripts nếu cần, safe runners/config, manifest checks, `docs/implementation/ci.md`.

- [ ] Jobs unit/lint/typecheck + isolated integration services; pin package manager/runtime, frozen lockfile, no provider key mặc định.
- [ ] Test safe runner OS/local role assumptions trên CI; không hardcode runner là macOS user hiện tại. Không để CI đọc/reset user DB.
- [ ] Cache tách khỏi DB/index state; include source/model/prompt/retrieval/memory/index versions và sanitized artifacts. Provider-live là manual opt-in có budget/credential riêng.
- [ ] DoD: local workflow checks; CI pass chỉ claim sau actual run nếu repo/remote được yêu cầu. Không tự push để tạo CI evidence. QA-01/03/04/07.

## PL-12 — Expanded evaluation protocol và review feedback (10 giờ thêm)

**Dependencies:** all engineering gates; all AG live acceptance + P04 live E2E trước P05 final freeze. **Files:** `ai-evals/cases/{dev,held-out}.jsonl`, `manifests/`, scripts `run/score/summarize`, `docs/report/evaluation-protocol.md`, `docs/report/results.md`.

- [ ] Rà 120 scenarios/60–60 family split/oracles; memory/retrieval cases thêm phải version hóa và tránh near-duplicate leakage. Không tự tăng held-out vô hạn.
- [ ] Định nghĩa retrieval study và memory study riêng trên dev; model/agent hoặc retrieval/graph giữ cố định để tránh confound.
- [ ] Freeze fair B0/B1/B2, model/prompt/tool/memory/retrieval/index/data/settings/environment/pricing versions; B2 bỏ Advisor riêng, policy branch không đổi.
- [ ] P05 chạy 360 held-out scenario runs tối thiểu, failures trong denominator; human rubric/audit ≥20% judged samples; metrics/uncertainty/cost/limits. DoD: raw/frozen protocol/report match, không dùng offline smoke như chất lượng thật. QA-08.

## Task con chọn lọc sau khi đọc Mastering DA — 06/10/2026

Nguồn và phản biện: [article review](../../research/mastering-da-multi-agent-review.md). Không thêm PL-13 hoặc LLM role mới; các subtask dưới thuộc owner PL hiện có, đã tính vào updated estimate. Tổng PL giờ thêm là 110, tổng core + PL khoảng 324 giờ danh nghĩa (314–354 theo biến động); không là giờ còn lại. Từng subtask implementation vẫn planned dù spec docs đã viết.

| Subtask | Dependency | Files khi thực hiện | Deliverable/QA và DoD |
|---|---|---|---|
| PL-01-S1 | P03 contracts; trước P04-T1 | `docs/implementation/business-semantics.md`, `apps/backend/src/lib/ai/contracts.ts`, prompts/tool schema descriptions | Chốt product/variant, quote basis, currency/availability, strict/inclusive budget và quantity scope; API semantics đồng nhất. QA-01/03/08. |
| PL-01-S2 | PL-01-S1 | `apps/backend/src/lib/ai/semantics.ts`, `apps/backend/src/lib/ai/__tests__/semantics.unit.spec.ts`, `validation.ts`, callers nếu schema bổ sung | Implement/validate invariant hoặc clarify unsupported operator/scope; boundary/quantity/unknown tests và caller regression pass. Không thay field nghĩa ngầm. |
| PL-01-S3 | PL-01-S1/S2 | `docs/implementation/agent-cards.md`, `contracts.ts`, graph/handoff callers và pipeline contract unit suite | Recheck Coordinator core/routing contract trước P04-T1; versioned envelopes sender/recipient/status/evidence, roles/tool allowlist, errors/budgets rõ; facts khác prose, không secret. QA-01/02/05. |
| PL-09-S1 | PL-09 spans và PL-06 failures | `docs/implementation/staging-release.md`, telemetry helpers/unit/integration và dashboard config/runbook | Error taxonomy/role+stage+config attribution, attempts/sample counts/cost unknown; trace→cause→runbook có real dashboard evidence. QA-05/07. |
| PL-10-S1 | PL-10 Compose và relevant AG/P04 gates | `docs/implementation/staging-release.md`, Compose/env templates/readiness helper và container runbook | Staging DB/index/volumes riêng; smoke/fault/live flags có manifest. QA-03/06/07; local staging không claim hosting. |
| PL-10-S2 | PL-10-S1 | container runbook, service integration/release suites, known-good manifests | Real backup/restore/rollback rehearsal trên đích mới; schema/index compatibility và expired/private source không resurrect. QA-07. |
| PL-12-S1 | AG live artifacts để review; schema có thể làm trước key | `docs/implementation/review-feedback.md`, `ai-evals/scripts/review.ts`, review record unit tests trong backend, protocol/scoring joins | Verdict schema/reason taxonomy, no-secret, raw results bất biến, feedback→dev regression→version. QA-05/08; không tuning held-out. |

Cách chạy khi source/tests đã được tạo:

```bash
# Từ apps/backend; sem suite chỉ chạy sau PL-01-S2 tạo file
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/semantics.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/pipeline-contracts.unit.spec.ts
rtk corepack pnpm run lint
rtk corepack pnpm exec tsc --noEmit
# Service suites tương lai: safe runner đã tạo và target/services preflight mới chạy
rtk corepack pnpm run ai:test:pipeline -- telemetry
rtk corepack pnpm run ai:test:pipeline -- release
```

- [ ] PL-01-S1/S2: ghi semantic mapping/gaps từ current schema, viết regression cho unknown/variant/currency/total quantity/strict boundary, chốt schema và tất cả callers trước adapter tests.
- [ ] PL-01-S3: validate envelopes/permissions/error status và no-secret; agent cards có engineering/live evidence links khi từng AG thực hiện.
- [x] PL-09-S1 (scoped engineering14/10; userreview pending): fault→trace→primary cause dashboard walkthrough, export errors không phá chat; latency window ghi số mẫu, không tự suy semantic accuracy.
- [ ] PL-10-S1/S2: dựng staging riêng bằng runbook, verify readiness/fixture scope, rehearsal restore/rollback vào target mới, không reverse/drop user DB.
- [ ] PL-12-S1: validate verdict/missing config/joins/redaction; human annotations tách raw results, dev-only cải tiến; audit frozen sampling policy khi có actual runs.

PL-02 có experiment song song conditional: Product/Support combined chỉ khi independent snapshot, shared budget/cancellation an toàn và deterministic merge; tối đa hai nhánh. Sequential mặc định. QA-02/07 kiểm tra failures/budget race; dev comparison mới quyết định bật, không là yêu cầu multi-agent phải nhanh hơn.

Bài khuyên chờ agent ổn định trước mở rộng; ở lịch đồ án dùng engineering/live gates và representative tests, không áp nguyên thời gian 2–4 tuần cho mỗi agent. Không tự học/tự đổi prompt lúc chạy hoặc thêm Governance/Cleaning/Reporting agents thay code services.

## Hồ sơ và prompt tiếp tục

P06 bổ sung sơ đồ ba pipeline, bốn role acceptance, test strategy, memory/trust/deployment/monitoring và dữ liệu thí nghiệm vào báo cáo; mapping rubric giảng viên khi có. P07 chỉ release sau PL/AG/QA gates áp dụng, backup/restore và fresh setup có evidence. Không rerun benchmark tốn phí nếu không có thay đổi ảnh hưởng kết quả.

```text
Tiếp tục dự án theo docs/README.md và progress hiện tại.
Đọc complete-pipeline.md, testing-strategy.md và master plan 2026-10-06-complete-pipeline.md.
Đọc business-semantics.md, agent-cards.md, review-feedback.md và staging-release.md.
Chọn task kế tiếp chưa đạt engineering gate; trước code viết task plan cụ thể từ source/API version thật.
Giữ 1 Coordinator điều hướng chính +3 chuyên viên; recheck Coordinator core ở PL-01-S3 trước Product.
Ưu tiên hoàn thiện Product → Support → Advisor → Coordinator; AG-04 là final hardening, reuse source/evidence cũ.
Không tự thực hiện tất cả PL hoặc thêm agent mới. Giải thích luồng/tác động trước task.
Mỗi task kiểm tra QA tương ứng, lưu evidence và báo thay đổi/ý nghĩa/mức kiểm chứng/bước tiếp.
Không seed catalog DB dev, không import dataset, không copy backup hoặc lộ secret.
Key thiếu: tiếp tục engineering việc độc lập; live quality/E2E/held-out pending.
Khi có live output báo người dùng xem trace/review, không hỏi duyệt từng thao tác reversible.
Không tự commit/push/publish, tạo chat/subagent hoặc gửi transcript sang dịch vụ ngoài.
```

## PY02 checkpoint — 07/10/2026

Medusa↔Python read-only tools và session response workflow có service/DB engineering acceptance; full handoff guards/parent correlation đã port. PL02 durable checkpoint và PL06 distributed reservation/quota vẫn pending. 127 Python tests, 393 TS unit, 10 two-process tests, 18 session DB/12 HTTP regressions; model scripted, chưa switch web. [Đợt 11](../../implementation/sessions/2026-10-07-11-py02.md), [evidence](../../evidence/2026-10-07-PY-02.md). PY03 tiếp theo chờ xác nhận.

## PY03-S1 checkpoint — 07/10/2026

- [x] Python bounded provider/BM25/snapshot attest/production factory engineering:199Python/398TSunit,8policy service/HTTPproviderdouble +10bridge regression,36lexical dev parity. [Evidence](../../evidence/2026-10-07-PY-03-S1.md).
- [ ] PY03-S2 Python E5/Qdrant lifecycle/service/freshness, live pilot saukey, PY04checkpoint/memory vàfull PL/AG/live gates. [Đợt12/prompt](../../implementation/sessions/2026-10-07-12-py03-s1.md).
