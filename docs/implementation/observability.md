# PL09-S1 — metadata observability / Langfuse

**Hiện trạng14/10/2026: PL09-S1 verified scoped engineering, chờ userreview checkpoint.** Langfuse readiness/REST/browser/fault/replay/views và ownedcleanup đã có; backend462tests, finaltelemetry10/10; không model-live/production/PL10/11. Các kết quả13/10 và preflight trước restart dưới đây là lịch sử.


13/10/2026: metadata Python/Medusa đã có **418 Python / 461 backend / 8 UI unit**, static/types/lint, 9 telemetry DB/HTTP cases và 102 relevant regressions. Package 50 files/import/fingerprint parity và captured metadata/privacy/dev audits đã có. **Dashboard thật/browser và final Docker resource audit còn pending**; xem [session21](sessions/2026-10-13-21-pl09-s1.md), [evidence](../evidence/2026-10-13-PL-09-S1.md), [design](../superpowers/specs/2026-10-13-pl09-s1-observability-design.md), [tasks](../superpowers/plans/2026-10-13-pl09-s1-observability.md).

## Luồng và IDs

Next guarded server action → Medusa root/dispatch → Python root/agent nodes → model/tool/handoff/validation → Medusa validation/atomic commit → background OTLP exporter → Langfuse. Trace là luồng của một lượt; span là một bước. Python validation không chứng minh DB commit; commit span thuộc Medusa. Next không giữ exporter key và không có span riêng trong PL09: UI dùng traceId từ public Medusa response, internal fields được bỏ khỏi projection.

OTLP traceID = SHA256(`ai-trace-v1:` + server-issued traceId)[:32]. Medusa turn/dispatch spanIDs = SHA256(`ai-span-v1:` + traceId + `:turn/dispatch`)[:16]. Python root parent=dispatch; graph children parent=Python root; model/tool/handoff events parent=node. Auth/input denial trước bridge dùng anonymous parent-less Python trace, không gắn identity/client traceparent.

Replay có Medusa trace/event riêng và **OTLP link sang original trace**, model/tool/retries0, không gọi lại Python. Trace gốc có thể không còn trong retention; link không buộc redispatch. Native graph telemetry nằm trong RunContext, không state/checkpoint. Bốn vai trò giữ nguyên một Coordinator + Product/Support/Advisor.

## Privacy và exporter

Default `AI_TELEMETRY_MODE=off`; LANGFUSE/LANGSMITH ambient không tự bật exporter. Mode metadata chỉ chấp nhận `http://127.0.0.1:<port>` không credential/path/query; config sai disables export, chat vẫn chạy. Credentials chỉ injected vào process test; actual env không đọc/in/copy/sửa.

Allowlist ở Python `observability.py` và TS `telemetry/metadata.ts`: fixed stage/role/config/prompt/runtime/model/error enums và numeric counts/duration/tokens. Arbitrary model/version/code/string/object bị drop; AiError.code không hợp lệ thành `configuration`. Không transcript/passages/catalog thô/identity/preferences/JWT/capability/cookie/key/raw exception. Không auto LangChain/Langfuse callback capture. Model label nằm trên span metadata, tránh generation auto-pricing thành claim không có căn cứ.

Queue≤32, Python≤96 spans/run, Medusa≤33 spans, payload≤128KiB, POST một lần timeout≤1s, không retry/redirect; Python HTTP client không ambient proxy. Telemetry chạy nền, không await network trong business turn/commit. Shutdown Python≤2s; exporter reject/unavailable/timeout/overflow counters riêng khỏi lỗi chat. TS drain phục vụ harness, chưa nghiệm thu production shutdown. Idle-worker close/settling race đã được RED/GREEN ở cả hai service.

## Metrics, versions và cost

Process-local rolling300s/max256 completed flows có sampleCount/windowStart/windowEnd/p50/p95/errorRate; nearest-rank percentiles, 0 mẫu trả null. Python và Medusa scopes riêng, không cộng latency. Error rate có thể gồm auth/input reject của Python; không phải semantic accuracy. Snapshot exporter counters dùng để chẩn đoán transport, không chạy lại lượt đã commit.

Usage known khi input/output tokens có authority đầy đủ; failed attempt thiếu usage khiến cumulative usage unknown. CostState luôn unknown trong scope này, không ghi cost0. ConfigurationId=B1; prompt versions và model IDs theo fixed allowlist. RuntimeVersion là label protocol release, full runtime fingerprint nằm trong package/evidence manifest; không export path/source/env. Final 50 source/wheel/sdist files khớp và packaged import đúng, chưa là packaged native DB acceptance.

## Kiểm chứng exporter mất kết nối

Chạy từ repository root, cần PostgreSQL test reachable, Python env/dependencies đã cài. Test tạo DB fixture riêng; không catalog dev/actual env/provider thật. Tạo thư mục evidence mới trước khi chạy và thay label/folder khi chạy lại để giữ receipts cũ.

```bash
rtk proxy mkdir -p docs/evidence/logs/2026-10-13-pl09-s1/telemetry-unavailable-next
rtk proxy python3 docs/evidence/logs/2026-10-13-pl09-s1/check.py telemetry-unavailable-next apps/backend env AI_TELEMETRY_MODE=metadata AI_LANGFUSE_URL=http://127.0.0.1:1 AI_LANGFUSE_PUBLIC_KEY=owned-scripted-public AI_LANGFUSE_SECRET_KEY=owned-scripted-secret AI_TEST_DASHBOARD=0 AI_PYTHON_CHECKPOINT_MODE=off AI_PYTHON_RETRIEVAL_MODE=bm25 XDG_CONFIG_HOME=/private/tmp/medusa-pl09-s1-config MEDUSA_DISABLE_TELEMETRY=true AI_PYTHON_TEST_EVIDENCE_DIR=/Users/ngockhanh/Documents/my-medusa-store/docs/evidence/logs/2026-10-13-pl09-s1/telemetry-unavailable-next corepack pnpm exec node integration-tests/ai-pipeline-runner.cjs telemetry
```

Final receipt `telemetry-unavailable-release2/unavailable-correlation-proof.json`: 9 pass/1 dashboard skipped, Python86/Medusa27 spans; exporter_unavailable9/8. Payload được kiểm schema riêng bởi `privacy_audit.py`; chưa có server dashboard nhận các spans này. 6 nhóm regressions/102cases chạy trước final allowlist-only privacy fix; full Python và telemetry9 chạy sau fix.

## Chạy Langfuse thật khi đủ môi trường

Điều kiện: **host≥10GiB trống**, Docker≥6GiB RAM, daemon ready, loopback13090free và namespace không trùng. Hiện host khoảng2,6GiB, Docker audit timeout; chưa readiness/composeup. Profile pin web/worker3.137.0, PG17.6, Redis7.2.10, ClickHouse25.3.6.56, Chainguard MinIO digest; nguồn chính thức trong design. Dependencies chỉ private network, web chỉ loopback. Đây là local test profile, không staging/production deployment.

```bash
export UV_CACHE_DIR=/Users/ngockhanh/Documents/my-medusa-store/apps/ai-service/.cache/uv
export UV_PYTHON_INSTALL_DIR=/Users/ngockhanh/Documents/my-medusa-store/apps/ai-service/.cache/python
rtk proxy uv run --project apps/ai-service --frozen --offline python apps/ai-service/scripts/langfuse_local.py start
rtk proxy uv run --project apps/ai-service --frozen --offline python apps/ai-service/scripts/langfuse_local.py status
rtk proxy mkdir -p docs/evidence/logs/2026-10-13-pl09-s1/telemetry-live-next
rtk proxy uv run --project apps/ai-service --frozen --offline python apps/ai-service/scripts/langfuse_local.py run -- python3 docs/evidence/logs/2026-10-13-pl09-s1/check.py telemetry-live-next apps/backend env AI_TEST_DASHBOARD=1 AI_PYTHON_CHECKPOINT_MODE=off AI_PYTHON_RETRIEVAL_MODE=bm25 XDG_CONFIG_HOME=/private/tmp/medusa-pl09-s1-config MEDUSA_DISABLE_TELEMETRY=true AI_PYTHON_TEST_EVIDENCE_DIR=/Users/ngockhanh/Documents/my-medusa-store/docs/evidence/logs/2026-10-13-pl09-s1/telemetry-live-next corepack pnpm exec node integration-tests/ai-pipeline-runner.cjs telemetry
# Chụp/xem trace trước cleanup. Stop sau walkthrough, kể cả khi test thất bại.
rtk proxy uv run --project apps/ai-service --frozen --offline python apps/ai-service/scripts/langfuse_local.py stop
```

Private generated state directory0700/file0600 chỉ credentials test, evidence pointer chỉ path; không log/screenshot credentials. Start/readiness/traceAPI do harness; run injects keys. Không dùng actual `.env`. Stop xác minh ownership labels trước down/owned volumes, audit absence; giữ Qdrant/dev/shared resources. Khi daemon unavailable trước composeup, audit owned pull/process/state; Docker/image-cache absence để pending. Không `docker system prune` hoặc xóa shared Docker.raw. Image cache download có thể còn, không tự xóa user images.

## Dashboard walkthrough và trace tới nguyên nhân

**Pending**: chưa có readiness/REST/dashboard-correlation/browser screenshot. Sau harness start, dùng owned test login qua local browser, không đưa password vào evidence. Project PL09Metadata → Traces → traceId từ `telemetry-live-next/dashboard-correlation.json`. Xem Medusa→dispatch→Python→agent/model/tool→validation→commit. Span model có attempt/retries và usage known/unknown; replay liên kết original trace, không có model/tool mới.

Final unavailable payload đã có ví dụ trace `dd03b013bcbb1134f0f8562716c9261f`: coordinator model attempt1 `rate_limit` rồi recovery cùng budget. Trace `d3444e5af4bcc3ca24bcd4dfa15f2cde`: model `auth`, không commit. Trace `d50e3553caa23b3d77d696bd74c02cc4`: Medusa validation/data/invalid_response do policy stale. Đây là **payload receipts**, không traces đang mở được trên dashboard.

| Metadata/counter | Cách truy nguyên nhân và xử lý |
|---|---|
| input / invalid_input | Kiểm request contract; không redispatch model cho input bị từ chối |
| auth | Phân biệt request auth với model auth bằng stage; kiểm token/scope/provider config tại process, không log key |
| data / invalid_output / invalid_response | Kiểm grounding, policy generation/citation và quote freshness; không ép commit dữ liệu stale |
| tool | Kiểm Medusa tool readiness/authorization; giữ shared budget và allowlist |
| model / rate_limit, timeout, upstream | Kiểm provider status và attempt/retry budget; không tăng call chỉ để tạo span |
| runtime / configuration | Kiểm runtime config, deadline, package fingerprint/compatibility |
| exporter_unavailable/timeout/rejected/dropped | Kiểm Langfuse local health, generated project keys và bounded queue; giữ kết quả business, không chạy lại lượt committed |

Dashboard views dự kiến: filter configurationId/runtimeVersion/role/stage/code; latency/error rate với cùng scope/window/sample count; attempts/tokens hoặc unknown. Snapshot metrics hiện có chưa phải saved views/dashboard pilot. Chưa đặt alert threshold vì chưa có dev pilot. Dashboard không tự chứng minh AI answer quality.

## Checkpoint

Còn real Langfuse readiness → spans REST → browser fault/trace/views → exact Docker cleanup/resource audit → refresh source/privacy/dev/docs → người dùng xem và xác nhận. Prompt trong session21 tiếp tục đúng phần này; không chạy lại checks đã đạt nếu source không đổi, không tự chuyển PL10/11/provider-live/deployment.

## Tiếp tục PL09-S1 — preflight 13/10/2026 15:29 (Asia/Ho_Chi_Minh)

**Dashboard vẫn pending:** host còn 2,61 GiB, dưới ngưỡng 10 GiB; Docker `info` timeout sau 10 giây nên chưa xác minh được RAM và tài nguyên Docker. Cổng loopback 13090 trống. Chưa pull/up, không tạo container, volume, credentials, database test hoặc model call mới. Source trước khi cập nhật tài liệu khớp manifest đã kiểm chứng; giữ kết quả 418 Python / 461 backend / 8 UI và 9 telemetry / 102 regression cases, không chạy lại tests hoặc gọi đó là dashboard acceptance mới.

Audit mới: 7 bảng catalog của DB dev đều có 0 dòng, kiểm tra bằng SELECT với role `ngockhanh:on`. Không còn database trong hai namespace test; 15 Python PIDs và các pull PIDs đã ghi nhận không hoạt động. State credentials, gói tạm và fixture của lần kiểm thử lỗi vẫn được dọn. Kiểm tra schema của metadata đã lưu đạt 335 spans và 72 provider metadata records; không gửi spans mới tới Langfuse. Audit Docker/image cache còn pending vì daemon chưa hoạt động; không prune tài nguyên Docker/Qdrant/dev dùng chung. Runtime vẫn Python 3.12.14 / Node 24.19.0 / pnpm 10.11.1 / uv 0.12.5.

Script audit mới ban đầu ghép `psql` stderr warning vào JSON stdout gây parser failure; đã tách hai luồng và lưu `audit-red.log`, `audit-green.log`, `audit-parser-diagnostic.log`, `pg-query-*.log`. Warning `password file "/dev/null" is not a plain file` được giữ trong raw receipts; SELECT không thất bại và không ghi DB dev. Source ứng dụng, dependencies và lockfiles không sửa.

Bước tiếp: người dùng giải phóng dung lượng để host còn ít nhất 10 GiB và khởi động được Docker Desktop. Sau đó tiếp tục cùng PL09 theo prompt/runbook, preflight lại trước harness, kiểm chứng REST/browser/views, cleanup và audit rồi dừng checkpoint. Chưa có dashboard để yêu cầu nghiệm thu; không chuyển PL10/PL11.
Fresh receipts: [continuation 13/10/2026 15:29](../evidence/logs/2026-10-13-pl09-s1/continuation-20261013-082922/) — `baseline-preflight.json`, `langfuse-preflight.json`, `resource-audit.json`, `privacy-audit.json`, `runtime-versions.json`, `source-docs-audit.json`.

## Tiếp tục PL09-S1 — 14/10/2026: disk đạt, Docker engine còn blocker

**PL09-S1 vẫn `in_progress`.** Preflight host mới còn **17,42 GiB**, vượt ngưỡng 10 GiB; loopback 13090 trống. `docker info` và `docker desktop status` đều timeout sau 15 giây trên host ngoài sandbox. Lần đầu trong sandbox bị chặn Docker socket/bind, được giữ riêng và không dùng làm kết luận daemon. Docker Desktop đã được mở bằng `open -a Docker`; process/backend và socket tồn tại nhưng engine chưa trả lời. Lượt xem app qua computer-use bị người dùng ngắt; không có screenshot/dashboard receipt.

Phân loại tail log host chỉ ghi tên lớp lỗi/timestamp, không copy raw log: log cũ ngày13/10 có `disk-full` và `engine-connectivity`. Đây là dấu vết lịch sử, chưa xác minh nguyên nhân hiện tại hoặc hỏng dữ liệu Docker. Không pull/up khi daemon prerequisite chưa đạt; chưa xác minh RAM Docker≥6GiB hoặc inventory containers/network/volumes/images.

| Task nhỏ | Kết quả / ý nghĩa | Mức kiểm chứng và gap |
|---|---|---|
| Preflight/source | Source khớp manifest trước; disk và port đạt | Host check thật; không chạy lại app tests; Docker readiness/RAM pending |
| Dev/resource audit | SELECT/read-only `ngockhanh:on`; 7 catalog counts0; hai ngày namespace test không còn DB; 15 owned Python PIDs không residual | Fresh DB/process receipts; Docker inventory/absence chưa kiểm tra được |
| Privacy/runtime | 335 captured spans/72 provider metadata rows đúng schema; Python3.12.14, pnpm10.11.1 qua Corepack, uv0.12.5 | Re-audit artifacts cũ, không spans mới hoặc model-live; không chứng minh dashboard |
| Preservation/docs | Giữ dirty checkout, source/dependencies/locks/templates và raw receipts cũ; không tạo test DB/process/container/credentials mới | Cập nhật tiến độ theo blocker; không đánh verified gate Langfuse |

Bước tiếp: phục hồi Docker Desktop để engine trả lời, rồi preflight lại RAM/namespace trước harness đã pin → real Langfuse REST/correlation/retry/replay/fault → browser success/failure/views → exact owned cleanup/audits → user review PL09. Restart Docker Desktop có thể gián đoạn Qdrant/dev/shared containers, nên chưa tự restart theo ràng buộc không tác động Qdrant/dev resources. Không reset Docker data, prune shared, xóa Docker.raw, sửa actual env, seed/import/reset/migrate dev hoặc sang PL10/PL11.

Evidence mới: [receipts 14/10](../evidence/logs/2026-10-13-pl09-s1/continuation-20261014-104303/) gồm `baseline-preflight.json`, `langfuse-preflight-host.json`, `docker-diagnostic.json`, `docker-error-classification.json`, `resource-audit.json`, `privacy-audit.json`, `runtime-versions.json`, `git-preservation.json`, raw timeout/PG logs. Lượt trước bị gián đoạn giữ ở `continuation-20261014-094522/`.

Audit source/docs cuối đợt: 814 files; chỉ7docs thay đổi, dependencies/locks/templates/models/migrations/SQL/Next source giữ nguyên. 11docs/352local links không broken;17artifactfiles scan không credential/JWT-shape. Audit RED ban đầu do metadata macOS `apps/.DS_Store` mới, đã giữ file và exclude rõ khỏi source scope; GREEN sau sửa helper, raw RED/diagnostic/GREEN nằm trong receipts. Không sửa application source hoặc chạy lại app tests.


## Kết quả cuối 14/10/2026 — PL09-S1 verified scoped engineering, chờ user review

Luồng đã kiểm chứng: chat/turn Medusa → Python Coordinator/Product/Support/Advisor/model/tools → validation → Medusa commit/no-commit → background metadata exporter → Langfuse thật → browser tìm stage/role/code và runbook. Scope là real PostgreSQL/Medusa/Python/Chrome + scripted HTTP provider, không phải model-live, held-out, hosting hoặc chất lượng trả lời AI.

| Task nhỏ | Đã làm / ý nghĩa | Evidence và giới hạn |
|---|---|---|
| Docker recovery | User cho phép restart. CLI graceful stop timeout35s; TERM đúng Docker app processes, KILL đúng1backend còn kẹt; mở lại thành công. Engine29.3.1, RAM7,65GiB | Restart receipts ở `restart-20261014-111110/`; giữ data/volumes, không reset Docker.raw |
| Runtime/profile repair | ClickHouse cached binary499122176bytes, ELFsection offset550276488 vượtEOF. Chỉ image pinned không còn container tham chiếu được remove/re-pull cùng digest; binary sau550279048bytes. IPv4 ping OK nhưng localhost/IPv6 fail; sửa duy nhất health URL thành127.0.0.1 | Raw startup failures giữ ở hai đợt trước; versions/ownership/credentials/network/volumes không đổi; không prune shared |
| Langfuse readiness | 6ownedcontainers,4volumes,1network; all dependency health, HTTPhealth200/authenticatedtraceAPI200 và imageID/digests | `langfuse-readiness.json`; namespace/credentials test mới, loopback13090 |
| Pipeline acceptance | Initial10/10 và final10/10 trên hai fresh owned test DB. Python105+Medusa31 =136storedspans/final11traces. Parent-child và4roles/model/tool/validation/commit đúng | `telemetry-live-final/`, `dashboard-acceptance.json`; source captures so với full stored metadata, không HTTP200-only closure |
| Replay compatibility | Langfuse3.137.0 bỏ native OTLP links. Giữ native link, thêm `replayOfTraceId`/`replayOfSpanId` từ private hashed link vào root attributes; không nhận hai fields từ caller metadata | RealAPI RED trước fix; unitRED2failed/6pass→GREEN8pass; finalstored link đúng originaltrace/span, replay2spans/zeroPython/model/tool/retry |
| Fault/retry/browser | Success cócommit; modelauth và stalepolicy/validation no-commit; HTTP429 sharedbudget4model/1tool/1retry vàusageunknown. Browser đã chọn model/validation spans, trace→primarycause→runbook; replay→original | Screenshots success/failure-model/failure-validation/retry/replay/original; `browser-walkthrough-final.json` |
| Metrics/views | Native latency/usage dashboards, Past1day:22traces/272observations gồm2runs. Metadata view tách batch cuối11traces/136spans, Pythonrootn10/Medusarootn9 với window riêng. 24modelattempts,22known/2unknown, known-only66input/110output | `metadata-pilot.html`, `pilot-metrics.md`, `browser-metric-views.json`; cumulativetokens/costunknown, platformgenericcost0 không là chi phí đã xác minh; không productionbenchmark hoặc semanticquality |
| Relevant checks/privacy | Backend462tests/38suites gồm8observability; types/guardedMedusalint đạt. Python418/UI8/package50 và102historicalregressions giữ theo source không đổi của chúng | FinalTS change chỉ metadata +unit, profile health; chạy lại relatedTS/static/telemetry10. Python/UI/package không rerun; không claim102 là fresh rerun. CLIbootstrap/PGteardown/JestforceExit warnings còn raw |
| Cleanup/dev/audit | 3namespace của đợt này đều không còn containers/network/volumes/state.17recordedPythonPIDs không hoạt động; freshDB namespaces14/10 và13/10 empty;13090trống; Chrome test signatures không còn. DevSELECT/read-only7catalogcounts0 | `langfuse-cleanup.json`, `resource-audit.json`, `docker-final-audit.json`. Sharedcontainer/network/volume names khớp baseline; không chứng minh toàn bộ nội dung shareddata. Pinned image cache giữ lại; SSD cuối12,28GiB |
| Privacy/docs |607capturedspans/116provider metadata rows đúng strictschema; final136storedspans metadata/input/output/identity được audit qua REST.164textartifacts không currentgeneratedcredential/key/JWTshape | `privacy-audit.json`, `credential-artifact-audit.json`; không universal secret detector. Credentialsstate đã xóa, screenshot/receipts giữ để review |

Fresh evidence: [Langfuse thật / final receipts](../evidence/logs/2026-10-13-pl09-s1/langfuse-20261014-112301/). Previous runtime failures: [restart và binary repair](../evidence/logs/2026-10-13-pl09-s1/restart-20261014-111110/), [IPv6 health RED/fix](../evidence/logs/2026-10-13-pl09-s1/langfuse-20261014-112000/). Backend/app dataflow không đổi, không thêm agent hoặc dependency. Source allowlist mới: `infra/observability/compose.json`, `apps/backend/src/lib/ai/telemetry/metadata.ts`, `apps/backend/src/lib/ai/__tests__/observability.unit.spec.ts`, các docs PL09. Actual env/lockfiles/SQL/models/migrations/Next/Python source giữ nguyên.

Dashboard test đã cleanup theo plan nên URL13090 không còn phục vụ sau đợt. Review bằng screenshots, JSON và metadata snapshot đã lưu; muốn mở dashboard lại phải chạy fresh owned harness/fixture, không phục hồi credentialstate hoặc làm lại mọi tests. Script snapshot không thay thế genuine Langfuse gate: readiness/API và136storedspans đã có evidence độc lập.

Audit helper RED do Langfuse stringify double trong rawOTLPattributes; sửa helper để check numeric literal finite/equal với tolerance1e-12, direct metadata vẫn check exact allowlist. RED/diagnostic/GREEN/final logs giữ. Hai invocation wrappers gọi sai path/cwd không chạy test, tool outputs ở chat và receipt `invocation-issues.json`; không dựng rawstdout giả. Không PL10/PL11, model-live/held-out/devseed/import/reset/migrate, executor switch/deploy/subagents/worktree/commit/push. DỪNG checkpointPL09 để userreview.

Final source/docs QA14/10:814files,12allowedchanges (3source/profile+9docs), khôngsource mới/xóa; dependencies/locks/templates/SQL/models/migrations/Python/Next giữ nguyên.11docs/365local links khôngbroken; current104textartifacts không key/JWTshape. Source manifest và exactcheck receipts có trong `source-docs-audit.json`. Đây là scopedself-review; không third-partyreview hoặc hostedacceptance.
