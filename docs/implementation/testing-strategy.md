# Chiến lược kiểm thử phần mềm và đánh giá AI

**Snapshot checkpoint20 — 13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](sessions/2026-10-13-20-pl08-s1.md) [UI evidence](../evidence/2026-10-13-PL-08-S1.md) [UI runbook](storefront-ai-ui-runbook.md).

Cập nhật target07/10: AI Python/Pydantic/LangGraph, uv/pytest/ruff/mypy; MedusaTS dùngpnpm/Jest vàbridge integration. Acceptance lịch sửTS/Qdrant giữ làm baseline; Python gates riêng bên dưới và [runbook](python-ai-runbook.md). Không cộngscripted/PythonASGI thành live/Medusa/Qdrant evidence.

Ngày 06/10/2026. Phạm vi: [complete pipeline](complete-pipeline.md). QA-01…QA-08 là các nhóm kiểm chứng xuyên task; không là tám bộ implementation trùng với PL/P04/P05. Task feature phải ghi QA nào đã chạy và gate nào còn pending.

## 1. Hiện trạng và cách đọc evidence

Evidence [P03-T3](../evidence/2026-10-06-P03-T3.md) ghi 124 AI unit + 17 DB/process + 12 HTTP tests. Đây là snapshot đã kiểm chứng trong task trước, không phải lần chạy mới khi viết tài liệu này. 153 software tests khác 120 scenarios AI evaluation. Chưa có provider-live, chat UI E2E, vector integration hoặc container acceptance.

`unit/scripted` chứng minh contracts và logic trên output được kiểm soát. `DB/service integration` chứng minh giao tiếp và persistence với dịch vụ thật. `provider-live` chứng minh model thật trên các cases được chạy. `E2E` chứng minh luồng UI/API/AI/tools/persistence trong môi trường mô tả. Không thay bằng chứng tầng cao bằng test tầng thấp; software correctness cũng không chứng minh model semantic quality.

## 2. Ma trận QA chính thức

| ID | Tầng / feature owners | Kiểm tra bắt buộc | Artifact / gate |
|---|---|---|---|
| QA-01 | Contracts/unit; PL-01, mọi AG | Invalid schema, fabricated IDs, decimal money, budget/currency/quantity, conditions update/reset, unknown values, citations | Jest unit results + changed behavior; lint/typecheck khi source thay đổi. |
| QA-02 | Graph/handoff; PL-02, AG-04 | Một Coordinator routing authority; clarify/product/policy/combined, invalid plan không dispatch, specialists không bypass; typed provenance, branch failures, budget/deadline, finite termination, checkpoint identity/expiry | Graph unit + integration traces; model-live routing rubric riêng. |
| QA-03 | DB/Qdrant/Medusa; P04-T1, PL-03/04/05 | Scope/channel/region, real quotes, upsert/reindex/delete, embedding dimension, owner opt-in/edit/delete/expiry, restart persistence | Isolated DB/collection integration; verify returned records, không chỉ exit 0. |
| QA-04 | HTTP/concurrency; P04-T2, PL-06 | Invalid capability/body/scope, quota, same/different request input, stale revision, two simultaneous calls, reservation expiry | HTTP + real DB; instrument provider attempts để chứng minh không gọi trùng committed/in-flight request. |
| QA-05 | Security/trust; PL-07 và mọi AG | User/document injection, unauthorized tools, cross-user memory, stale/deleted source, raw auth/PII in telemetry | Negative-case outputs và sanitized trace audit; failure phải bị chặn tại code layer. |
| QA-06 | Browser E2E; P04-T3, PL-08 | Search → follow-up → compare → policy; reload, guest/customer state, empty/error/retry, expiry, cards/citations verified | Browser automation + screenshot/trace không secret; scripted provider và live provider ghi riêng. |
| QA-07 | Fault/ops; PL-06/09/10/11, P07 | 429/timeout, tool/DB/Qdrant unavailable, interrupted process, export failure, Docker restart, volumes, backup/restore | Fault logs + readiness/degraded behavior, restored records/checksums và clean-environment walkthrough. |
| QA-08 | Model evaluation; AG live gates, PL-12, P05 | B0/B1/B2 fair comparison, retrieval recall/MRR, memory consistency/isolation, grounding/helpfulness, cost/latency | Frozen manifests, raw runs gồm failures, scoring/rubric/human audit và confidence/variation. |

Hard blockers cho release: truy cập chéo owner/scope, ID/quote ngoài evidence, secret leakage, request commit trùng, graph vô hạn, restore hỏng. Mục tiêu quality (85% task success/90% citation/p95 ≤12s) chỉ báo đạt nếu đã đo; nếu chưa đạt ghi kết quả, nguyên nhân và kế hoạch khắc phục, không đổi nhãn cases.

## 3. Fixtures, isolation và fault injection

- Unit dùng fixture in-memory có `demo:true`; không ghi catalog vào DB dev.
- Medusa integration tạo fixture nhỏ qua workflows/module services trong DB test mới do runner cấp. Runner kiểm tra đích local/test namespace chưa tồn tại trước bất kỳ schema reset nào. Không dùng DB dev `_clean`, DB cũ hoặc tùy chọn reset trên DB người dùng.
- Qdrant integration dùng collection test namespace ngẫu nhiên, endpoint local/test allowlist. Cleanup chỉ collection của run; không clear service hoặc xóa production collection. Cài Docker/container là task riêng, không tự chạy từ lệnh QA khi chưa có môi trường được xác minh.
- Fault injection dùng provider/tool stub có counter, controllable timeouts hoặc dừng container do task tạo. Không ngắt DB/process ngoài task hoặc dịch vụ người dùng.
- Provider-live dùng dữ liệu demo/public và quota có manifest; key chỉ backend `.env` local. Không ghi secret vào CLI, screenshot hoặc report.
- Fixtures cho E2E catalog thuộc DB test/demo riêng; DB dev sạch tiếp tục rỗng đến khi người dùng yêu cầu cụ thể ghi fixture/data vào đó. Test counts không là sản phẩm/record trong DB dev.

## 4. Kiểm chứng từng agent

Mỗi AG-01…04 có checklist: contracts → tool permission → representative happy/negative paths → integration thích hợp → sanitized trace → live rubric → user review. Xem [agent gates](complete-pipeline.md#4-hoàn-thiện-từng-agent).

Tối thiểu pilot live 10–20 dev cases cho mỗi vai trò, chọn đủ branch/error/multi-turn áp dụng. Các cases có thể tái sử dụng từ dev corpus để hạn chế chi phí; không bắt buộc tạo thêm 80 cases mới. Không dùng held-out để nghiệm thu từng agent hoặc chỉnh prompt. Key chưa có: engineering gate có thể đạt và tiếp tục task độc lập; live gate vẫn pending.

Memory study chạy sequence có xác nhận preference → phiên mới cùng owner → đổi preference → xóa/opt-out → owner khác. Giữ graph/retrieval/model cố định, reset DB memory giữa cases. Không lưu profile xuyên evaluation scenarios làm rò oracle.

Retrieval study cùng corpus/chunks/scope, so BM25/vector trên dev query set có oracle passage IDs. Đo Recall@k/MRR, no-answer và updated/deleted source behavior trước semantic answer rubric. Hybrid/rerank chỉ là configuration thử trên dev, không tự đưa thành điều kiện thắng baseline.

## 5. Commands và automation

Các lệnh **đã có** sau đây chạy từ `apps/backend`; ghi lệnh thực tế của lần chạy trong evidence:

```bash
rtk corepack pnpm run test:unit
rtk corepack pnpm run ai:test:modules
rtk corepack pnpm run ai:test:http
rtk corepack pnpm run lint
rtk corepack pnpm exec tsc --noEmit
rtk corepack pnpm run build
```

Hai runner `ai:test:modules` / `ai:test:http` hiện chỉ chọn suite session/module đã có, không tự phủ mọi integration suite mới. Safe ai:test:pipeline có foundation/adapters/product (fresh PostgreSQL) và knowledge/knowledge-semantic/retrieval (owned Qdrant container, không PostgreSQL). S3 Product23DB tests; S2 knowledge19storage/lifecycle tests với test double và semantic mode có real E5/CLI/fault/restart records. Các feature gates còn lại giữ riêng. Không chạy script integration chung với env DB tùy ý để thay runner an toàn.

Lệnh pipeline đã có (một mode/run): `foundation`, `adapters`, `product`, `advisor`, `knowledge`, `knowledge-semantic`, `retrieval`, `support`, `python-bridge`, `python-policy`, `python-checkpoint`, `python-memory`, `python-memory-runtime`, gọi qua `ai:test:pipeline -- <mode>`. Memory modes xem [runbook T3](python-memory-runbook.md); PY03-S2 vector runner riêng xem vector runbook. Execution/telemetry/release và ai:test:e2e vẫn planned, chỉ dùng khi owner tạo/allowlist harness/isolation; CI thuộc PL-11, không coi scripts hiện có là CI đã triển khai.

Khi sửa docs-only, kiểm tra links/task mappings/content consistency; không cần gọi provider hoặc chạy toàn bộ DB tests. Khi sửa agent chạy unit liên quan; khi sửa model/prompt chạy dev quality regression; khi sửa persistence/permissions chạy DB/HTTP tương ứng. Không lặp full benchmark tốn phí nếu source/config không thay đổi.

## 6. Cổng pipeline và hồ sơ evidence

| Khi nào | Gate | Người dùng xem |
|---|---|---|
| Sau mỗi feature task | QA áp dụng, lint/typecheck nếu cần, evidence/progress | Báo task và hành vi; không bắt người dùng audit mọi unit test. |
| Agent engineering gate đạt | QA-01/02/03/05 tùy vai trò | Chỉ báo mức evidence đã đạt. |
| Agent live pilot có output | QA-08 dev + trace | Link review.md, các cases đại diện và lỗi, hướng dẫn xem. |
| Pipeline/UI tích hợp | QA-04/06 + live provider/Medusa | Walkthrough search/compare/policy/multi-turn/failure. |
| Trước freeze | All applicable software gates + manifest/split checks | Cases/rubric và sampling policy, không tuning theo held-out. |
| Sau evaluation | QA-08 held-out | Human audit tối thiểu 20% judged samples nếu dùng LLM judge, conclusions/limits. |
| Release | QA-07 + regression phù hợp + fresh setup | Docker/demo/restore/runbook và report. |

Mỗi evidence dùng [mẫu](../evidence/README.md), thêm bảng `Task → QA → command → result → gate`. Lưu sanitized failures và observed attempt counters; không chỉ screenshot thành công. Run metadata có git/source patch hash, model/prompt/tool/retrieval/memory/index/container versions, environment và pricing đã xác minh hoặc unknown. Freeze B0/B1/B2 cùng settings/permissions/memory/retrieval policy; hai repeats ×60 held-out ×3 configs tối thiểu 360 scenario runs, không phải 360 model calls.

## 7. Prompt kiểm thử một task

```text
Đọc docs/README.md, docs/implementation/progress.md,
docs/implementation/complete-pipeline.md và docs/implementation/testing-strategy.md.
Chọn task đang được yêu cầu, xác định QA áp dụng và evidence trước đó.
Giải thích hành vi/negative paths cần chứng minh, kiểm tra safe test environment.
Chỉ chạy tests phù hợp thay đổi; không seed catalog vào DB dev, không dùng DB cũ.
Các script/suite chưa có phải được tạo trong feature task và kiểm chứng isolation trước chạy.
Không coi scripted provider là live; key thiếu thì ghi live gate pending và tiếp tục việc độc lập.
Lưu commands/results/failures/counters/limits không secret, cập nhật progress.
Báo sau từng task: đã làm gì, ý nghĩa, mức evidence, phần chưa đạt và bước tiếp theo.
Không tự chạy held-out hoặc mở rộng scope từ yêu cầu kiểm thử.
```

## 8. Cases bổ sung sau bài Mastering DA

Theo [article review](../research/mastering-da-multi-agent-review.md), các tests sau thuộc QA matrix hiện có, không lập QA-09 hoặc thêm agent:

| Owner | Cases cần chứng minh | QA |
|---|---|---|
| PL-01-S1/S2 | Price null/stock null; variant khác giá; total quantity vs unit budget; strict/inclusive boundary; currency mismatch; new-turn quote freshness; preference conflict | QA-01/03/08 |
| PL-01-S3 | Wrong role/status/schema/provenance; forbidden recipient/tool; prose không thành facts; secret không serialize | QA-01/02/05 |
| PL-02 / PL-06 | Combined branch failure; dependent role failure; parallel option shared budget race/deadline/cancellation/merge nếu bật | QA-02/04/07 |
| PL-09-S1 | Data/tool/model/runtime errors attributed đúng, sample count/unknown cost, exporter down không phá chat | QA-05/07 |
| PL-10-S1/S2 | Separate staging resources, schema compatibility rollback, restore/deleted private source không resurrect, recorded fallback có nhãn | QA-03/06/07 |
| PL-12-S1 | Invalid verdict/missing config, review joins không sửa raw data, sampling policy và dev-only feedback | QA-05/08 |

PL-01 đã có budget operator/budgetScope v2 theo business-semantics; acceptance các feature mới phải giữ đúng schema/clarification policy trước claim hỗ trợ. Không coi khoảnh khắc một agent pass đồng nghĩa pipeline failover đã pass. Semantic scores theo human rubric, runtime metrics theo observed counters/traces; không trộn hai loại.

## PL-03-S2 acceptance — 07/10/2026

[Evidence](../evidence/2026-10-07-PL-03-S2.md), [session/prompt PL-04](sessions/2026-10-07-06-pl03-s2.md).315unit/19real-Qdrant test-double lifecycle cases,23Product/21adapter/4foundation DB regression; types/lint/backend+Admin build đạt. Knowledge modes không allocate PostgreSQL. Model5artifacts SHA/size và actual CPU vectors/token overflow/norm được kiểm chứng riêng; test doubles không đóng vai quality evidence.

`ai:test:pipeline -- knowledge-semantic` chạy real CLI/index E5 trên10policy demo, Vietnamese paraphrase top1 và scope guard, stopped-service error, cùng owned container/bind storage restart/new process readback; default preview no writes/model calls. Runner cuối đợt dọn owned containers/storage/lock; dev7counts0. Unit fake runtime chỉ preprocessing/output/error boundary; semantic actual records tách khỏi19storage tests.

GC test backdates chỉ payload test retiredAt để đo physical deletion/active/recent/foreign retention; old stagedAt trước activation không được lấy thay retirement grace. Writer owner tamper/stall timeout/lost activation ack/partial write orphan được kiểm tra. Orphan/legacy thiếu retiredAt retained và stale locks manual audit; distributed CAS/process-crash cleanup/backup/restore/deployment không được claim. Threshold=-1 trong semantic top1 pilot chưa calibration; PL-04 cần dev oracle/metrics/no-answer/fallback và same corpus/chunks/version/scope. Không rerun held-out/LLM API trong S2.

## AG-02-S1 acceptance — 07/10/2026

[Evidence](../evidence/2026-10-07-AG-02-S1.md), [session08](sessions/2026-10-07-08-ag02-s1.md), [runbook](support-runbook.md).342unit/26suites,14Support real-Qdrant tests/15records (double vectors),16real E5/scripted contract cases,19knowledge/11retrieval regression và3devpolicy smoke đạt; backend/eval types/lint/backend+Admin build đạt.7catalog tables0, noPG allocation/owned test resources/locks, source/run/dependency hashes audited.

QA-01: forged claims with valid citations, truncated qualifiers/negation, strict statuses/fields/source/version/demo/schema, scope permissions và Coordinator abstention. QA-03/05/07: currentv2/oldcite/delete/no-source, immutable scope, query503 fallback active snapshot/stale/outage/corruption, combined correlated handoff/error stopsAdvisor. Injection coverage ở tool/schema permission boundary; source content filtering/full audit PL-07 chưa đạt. Source-change during generation/commit chưa nghiệm thu.

QA-08 subset: real CPU embeddings/Qdrant plumbing,10topic cases **oracle lựa chọn trong actual retrieved top3** và6boundary cases, không live reasoning/relevance/coverage acceptance. First15/16run preserved; repaired selection harness16/16 does not erase wrong top1 source. Retrieval48devcases rerun unchanged BM25.8611 vs E5.86 .8333, no-answer12/12; BM25 default. Whole-passage equality không thay semantic/human audit, cross-chunk qualifier design hoặc data provenance. B0/Advisor guardrail parity/final freeze pending; provisional manifests stale, không ai:eval/held-out reads ở engineering batch.

## PL-04 acceptance — 07/10/2026

[Evidence](../evidence/2026-10-07-PL-04.md), [đợt07/prompt AG-02](sessions/2026-10-07-07-pl04.md), [runbook/raw/error analysis](retrieval-runbook.md).322unit/25suites,11retrieval test-double Qdrant integration và19knowledge lifecycle đạt; backend/eval types/lint/build. Final E5/Qdrant thật48devqueries cùng10policy/chunks/scope/versions: BM25 Recall.8611/MRR.8472 vs E5.86 Recall.8333/MRR.875, no-answer12/12 cả hai. Guard500passages, exact document→chunk oracle, failures giữ denominator, startup fail giữ scheduled/attempted. No held-out/LLM/API/key/catalog seed.

Mode retrieval fail-closed target/cleanup guards, query503 injection và active reads thật; fallback only deep-equivalent fresh manifests dưới shared writer lock. Update/delete/v2/corruption/scope mutation/lock collision/reread failure/total transport outage covered. Source safety không phải answerability;4paraphrase+4partial-multi-source misses giữ error analysis. Giữ BM25 current default, vector threshold opt-in dev-only.11thresholds là replay của actual unfiltered top3, latency không threshold-specific. QA-08 subset dev, không final B0/B1/B2/held-out/LLM quality. QA-05/07 giới hạn source/fault scope, không full security/deployment audit.

## AG-03-S1 acceptance — 07/10/2026

[Evidence](../evidence/2026-10-07-AG-03-S1.md), [session09](sessions/2026-10-07-09-ag03-s1.md), [runbook](advisor-runbook.md).375unit/27suites,15Advisor Medusa PG tests/16records và23Product/21adapter/4foundation regressions đạt.16Support Qdrant tests/17records +16real E5-scripted contracts và19knowledge regression đạt; backend/eval typecheck/lint/backend+Admin build,3policy smoke hard constraints đạt. Dev7catalog tables0, testPG/container/writerlocks0;source/run hashes audited.

QA-01/02:33Advisor acceptance cases gồm forged prose dù valid IDs/citations, exact fact/quote refs/observedAt, quantity/unit-total/lt-lte/currency, duplicate/status/limit, missing/null attributes, zero/null prices, honest no-match, snapshot mutation, partial/insufficient combined và sanitized telemetry. QA-03/05:Medusa monetary/stock/attributes semantics, handoff/latest conditions, permission boundaries và source deletion/currentv2-oldv1citation combined. Overflow reply fail-closed, không cắt qualifiers.

QA-08 vẫn pending model quality:16E5 cases scripted/oracle, Medusa tests scripted, source grounding không thay relevance/helpfulness/coverage review. PG teardown warnings/Jest force-exit retained, không production readiness. Retrieval48devqueries không rerun trong AG03 vì production adapter/ranking unchanged; BM25 default, PL04 metrics là lịch sử. Source-change during generation/commit, malicious source content/UI escaping, B0 guardrail parity/final freeze, LangGraph/memory/HTTP/UI/deployment còn gates riêng. No key/API/.env/held-out/seed; provisional manifests stale.

## PY01 — Python AI migration acceptance, 07/10/2026

[Evidence](../evidence/2026-10-07-PY-01.md), [runbook](python-ai-runbook.md), [session10](sessions/2026-10-07-10-py01.md).90Python pytest tests:31grounding (32pureTSgolden probes trong1test),35real-LangGraph/scripted-model graph tests và24ASGI tests. Full network guard (TCP/DNS) trong tests;langsmith export explicitly disabled. UTF16/decimalASCII/filtertrim/exacttimestamp/booldone/type/extra/ref/source/policy/unknown/overflow/routing/budget/retry/timeout/context isolation covered. Ruff/strictmypy/packagebuild/frozen sync và375TSunit/types/lint;4branchsmoke TSChatResult validation đạt.

Owned Uvicorn startupHTTP health200/ready503/chat503 chứng minh fail-closed default khi chưa token/runtime;process đã dừng, chưa dependency readiness hoặcchatE2E. QA01/02/05 subsets đạt;QA03Medusa/PythonQdrant service gates/PY02–03bridge,checkpoint memory/PY04,QA06UI/QA07deployment/QA08livequality giữ pending. NoLLMAPI/actual.env/heldout/seed/devDBwrites;TS117baseline/deps/lock unchanged,32goldens là scoped probeskhôngfullmigration equivalence. LangSmith tracing-red attempted network đã DNSfail vàđược sửa trướcfinal tests.

## PY04-T3 acceptance — 09/10/2026

[Evidence](../evidence/2026-10-09-PY-04-T3.md), [session16/prompt PL06-S1](sessions/2026-10-09-16-py04-t3.md), [memory runbook](python-memory-runbook.md). 365Python/418TS unit,18real Medusa/PG/HTTP API cases và13memory service cases với real PG/Medusa/Uvicorn +HTTP model double đạt. Regression20T2+10PY02+8PY03-S1; source/wheel mỗi loại21storage+5native groups/static/package/source/resource audits đạt. 49packagedfiles khớp,7devcatalogcounts0,26testDBnames/18possibletemplates/44PIDs audited không residual. No model-live/held-out/seed/dev migration/UI switch.

QA-01/02: strict allowlist/consent/CAS/config/Advisor-only hints, current sizeM ưu tiên preferenceL, no raw memory checkpoint/trace, original deadline/budget sau SIGKILL. QA-03/04/05: auth/customer/channel/guest, GET no renew, disable/delete/expiry/cleanup/reload, stale snapshot/native/stateless fresh controls, commit row-lock race quan sát Lock/0messages, generic invalid-input400/config503. QA-07: kill-resume/withdrawal denial/cleanup pending và source-wheel persistence regression. API lifecycle và operational scheduler/backup retention là hai cổng riêng.

First RED có SDK dotenv attempt trước isolation preload; archived và không dùng làm isolated acceptance. Subsequent guards30tests/config tạm explicit; không chủ động mở/in/copy key. Test harness fixes và serialized error mapping giữ RED/GREEN, PG teardown/Jest forceExit/build warnings giữ raw. Full native+vector+memory application/E2E, AG04 complete routing/live, B0 parity, security và backup/deployment/CI vẫn pending. QA-08 personalization/memory quality chưa chạy; structured hint mechanics không thay human/model-live study. PL06-S1 cần kiểm chứng durable Medusa turn reservation/recovery/quota, không suy idempotency upstream từ preference CAS hoặc native fencing.

## PL07-S1 acceptance — 12/10/2026

[Evidence](../evidence/2026-10-12-PL-07-S1.md), [session19](sessions/2026-10-12-19-pl07-s1.md), [threat/production runbook](python-security-runbook.md).451 TS/36 suites, 396 Python (31 adversarial mới), 23 public/security +19 preferences API,22 native/13 memory/15 reservation/10 fault/10 bridge/8 policy đạt;static/source-wheel/storage/audits đạt,dev 7 counts 0.

QA-01/04/05: actual RED→GREEN invalid bearer guest downgrade/parser ordering/safe error gaps; permission/write/privileged tools và forged evidence/no commit/no rerun. Source text equality không là semantic safety; authorized malicious text có thể render; clarification/query interpretation còn model-controlled. QA-03/07: native receipt/SIGKILL/original budget/deadline/quota, consent withdrawal/scope/CAS và persisted source-wheel regressions.31 graph cases scripted, HTTP provider double, không live-model injection robustness.

Whole PL07/QA05 còn UI escaping/URL/CSRF/capability, production gateway/shared limiter/proxy/lease routing/concurrency/session-create/rotation và live rubric. P04-T3/PL08-S1 là checkpoint kế; không actual.env/key/held-out/seed/dev migration/web switch. SDK teardown/cache/formatter/config/harness failures giữ raw và giới hạn audit child PID được ghi rõ.

## PL08-S1 / QA06 — browser engineering checkpoint20

13/10: [evidence](../evidence/2026-10-13-PL-08-S1.md), [UI runbook](storefront-ai-ui-runbook.md). Real Next/Chrome/Medusa/PG/Python +scripted provider; freshfixtureDB/ownedNextcopy, noactual.env/networktraces/video. Production build dùng backendfixture, fulltypes/scopedlint riêng.10browsercases +6directHTTP groups và browserintegration group đạt.

Privacy regression9categories gồm actual fixtureJWT, encrypted cookie, capability giải mã trong Nodeprocess, cookiekey/controltoken/memory subject/Bearer/private schema marker. Raw RED giữ boolean/redacteddiagnostic, latestGREEN không có credential DOM/RSC/storage. Next15.5.21 synccompat+taint có frameworkcoupling; mọi nâng cấp cần rerun gate, chưa productionTLSbrowser. SSRload không export thành action; mọi browseraction có exactOrigin.

Persisted reset/preferences replacement và currentprice/stock/source reads kiểm tra realPG, reload/rollback/CAS/withdrawal ở relevant102regressions.Không dùng tổng gộp thay phạm vi:454backendTS,396Python,8UIunit; provider quality/full vector-native-memory/user walkthrough/deployment còn separate. Full legacy frontendlint10errors/3warnings giữ baseline, không tắt rule; CLI/PG/framework warnings/raw harness failures giữ ledger.

## PL09-S1 — engineering đã có, dashboard pending (13/10/2026)

[Observability runbook](observability.md), [evidence](../evidence/2026-10-13-PL-09-S1.md), [session21](sessions/2026-10-13-21-pl09-s1.md). Final **418 Python tests** gồm22 observability unit, **461 backend/38suites** gồm7 observability unit; Ruff/mypy47files, backend/UItypes, guarded Medusa lint và8UIunit đạt. Idle-worker race và malformed error-code allowlist có RED/GREEN; replay có original-trace OTLP link.

**9 telemetry integration cases** đạt trên fresh PostgreSQL/Medusa/Uvicorn/scripted HTTP provider; exporter TCP connection refused không phá commit/replay. 86Python/27Medusa spans có correlation/parent-child; dashboard case **skipped**. 6 nhóm regression **102 cases** (native22/public23/memory13/preferences19/reservation15/fault10) đạt trước bản sửa cuối chỉ chuẩn hóa telemetry error code; final Python/static/package/telemetry9 chạy sau fix. Không provider-live/held-out.

Wheel/sdist50files, packaged import và fingerprint parity đạt; không coi là packaged native DB acceptance. Captured payload schema/privacy335spans; source/dependency/dev read-only audits và owned test DB/process/state cleanup đã có. Docker read-only audit timeout, image cache có thể còn; host≈2,6GiB cần≥10GiB trước dashboard. QA05/07 và wholePL09 chưa đóng vì thiếu spans trên Langfuse/browser walkthrough/views/cleanup thật.

Raw failures/warnings giữ trong evidence: ENOSPC đầu đợt, missing-output-directory ENOENT rồi rerun đạt, PG query/teardown, JestforceExit, NodeMODULE_TYPELESS, CLIbootstrap. Không thay rawfailure bằng counts dự kiến. Các kết quả cũ416/417Python và460TS là historical checks, final counts dùng bảng evidence.
