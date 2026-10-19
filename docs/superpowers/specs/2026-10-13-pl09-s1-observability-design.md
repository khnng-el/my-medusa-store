# PL09-S1 — metadata observability design

13/10/2026. Phạm vi được user cho phép: design/tasks và triển khai inline; không subagent/worktree/Git delivery, không live provider/deployment/dev mutation.

## Lựa chọn

Chọn API OpenTelemetry OTLP/HTTP JSON chính thức, qua httpx hiện có (Python) và fetch (Node). Không callback LangChain/Langfuse tự capture prompt/output, không thêm dependency. SDK Langfuse v3/v4 yêu cầu server>=3.63; endpoint OTLP có từ3.22. Profile pin server/worker3.137.0, PostgreSQL17.6-alpine, Redis7.2.10-alpine, ClickHouse25.3.6.56-alpine, Chainguard MinIO digest `dc455cdd4db6e390b1b26514f15ff37681a777bf8dab41aac445a0259f751e56` (official recommended provider; old Docker Hub MinIO unavailable). Đây là profile local engineering v3, không API v4 migration/deployment.

Nguồn chính thức: [OTLP và mapping](https://langfuse.com/docs/opentelemetry/get-started), [SDK compatibility](https://langfuse.com/docs/observability/sdk/overview), [self-host](https://langfuse.com/self-hosting/deployment/docker-compose), [v3.137.0 compose](https://github.com/langfuse/langfuse/blob/v3.137.0/docker-compose.yml), [OTLP JSON](https://opentelemetry.io/docs/specs/otlp/#json-protobuf-encoding). Endpoint `/api/public/otel/v1/traces`, Basic project keys, không header ingestion v4 trên server3.

Alternatives: SDK manual spans thuận tiện nhưng thêm deps/global processor/capture/logging surface; collector thêm stack vận hành. Custom bounded OTLP adapter giữ privacy boundary nhỏ, cần kiểm chứng payload đến server thật.

## Luồng và correlation

Next guarded action → Medusa workflow/root → Python dispatch → Python root → Coordinator/Product/Support/Advisor → model/tool/validation metadata → Medusa validation → atomic commit → background exporter → Langfuse. Không thêm business/model/tool calls. Next không giữ exporter key; traceId trả về từ Medusa đã là correlation boundary, UI không gửi quyền trace nội bộ.

OTLP traceID = SHA256(`ai-trace-v1:`+server-issued traceId)[:32], spanIDs16hex; Medusa root/dispatch IDs derive bằng SHA256(`ai-span-v1:`+traceId+`:turn/dispatch`)[:16]. Python root parent=dispatch; graph node spans parent=Python root, model/tool/handoff/validation events parent=node. Python event duration lấy record hiện có; node/root dùng monotonic wall interval. Không suy duration0 thành latency có thật. Retry tạo model attempt riêng, cùng shared budget; replay ghi Medusa replay event và OTLP link tới original trace, model/tool/retries0, không Python/model/tool lặp. Spans out-of-order được Langfuse ghép theo ID. Graph telemetry ở RunContext, không state/checkpoint/prompt.

## Allowlist

Chỉ fixed stage/role/status/tool/branch/error enums, fixed prompt/runtime/config/model version enums; numeric attempts/retries/modelCalls/toolCalls/inputTokens/outputTokens/durationMs/counts, replay boolean; usageState/costState=unknown khi chưa có authority. Model do provider trả tùy ý không export; chỉ normalized known model IDs. Không export source/task/session/customer/lease/request IDs, text, preferences, exception, URLs, headers hoặc credential. Trace/span IDs là generated/derived identifiers. Payload resource chỉ service.name/service.version, không hostname/process/env.

Error taxonomy input/auth/data/tool/model/runtime/exporter dựa stage+safe code; auth input được reject trước parse. Raw exception không gắn status/events. Pricing không authoritative: chỉ costState unknown, không model price inference từ generation; model label để metadata trên span thường, không generation/model.name nhằm tránh Langfuse auto-price thành claim.

## Failure isolation và metrics

Default off, only explicit metadata mode + loopback endpoint+keys. Invalid telemetry config disables exporter without disabling chat. Per-process bounded queue32, max96spans/run, body<=128KiB; POST một lần, timeout<=1s kể cả streaming response, no redirects/proxy/environment, no retries; overflow/drop/exporter error counter. Never await network in request/commit/finally close. Shutdown drain<=2s, cancel pending. No disk telemetry queue/transcript. Report process-local rolling window<=300s/256completedflows, sampleCount/windowStart/windowEnd/p50/p95/errorRate; Python latency and Medusa latency separate, not added. Export failures separate from business errors. No alerts/threshold claims without pilot.

## Owned dashboard

Unique project `medusa-pl09-s1-*`, labels ownership, only loopback web port13090. Private containers network; volumes only namespace. Preflight host>=10GiB trước pull, exact containers/network/volumes/port and daemon/RAM>=6GiB; injected ephemeral test credentials, no .env. Health all deps then `/api/public/health`; initialize testorg/project/user. Validate trace API and browser trace tree, no mock substitutes. Record image IDs/digests, timings, normalized IDs/counts; clean exact project volumes/containers/network, retain screenshots/sanitized receipts. Never touch existing Qdrant/dev resources. If unavailable document pending genuine dashboard gate.

## Acceptance

Unit RED/GREEN for filtering, parent IDs, taxonomy, window/count, off/config, exporter timeout/reject/overflow; real graph4branches and retries; real Medusa fixture DB/HTTP provider double success/replay/stale/authfault; payload sent to real Langfuse plus browser walkthrough trace→safe cause→runbook. Relevant static/unit/public/native/memory/reservation/UI contracts regressions. Fresh baseline compare explicit allowlist, locks/models/migrations/env/SQL preserved; dev seven counts0/read-only; owned resources absence. Self-review only. Stop session21, no PL10/11/live.


## Runtime compatibility verified14/10

ClickHousehealth dùng127.0.0.1 để không phụ thuộc IPv6localhost trên localDocker. Versions/digests giữ theo profile; truncatedcache được tải lại đúngdigest sau proof không sharedcontainerreference. Langfuse3.137.0 khôngpersist nativeOTLPlinks qua traceAPI. Medusa giữ native links và thêm2fixed generatedhex fields `replayOfTraceId`/`replayOfSpanId` vào rootmetadata, chỉ từ privatefirstlink/hashderivation; caller metadata không thể thêm/override. Không rawsession/request/identity hoặc arbitrarystrings; no additionaldispatch. RealAPI/browser verifies original trace/span vàzeroPython/model/tool. Genericplatform cost0 không authoritative: customcostStateunknown vàcumulativeusageunknown khi thiếuattemptusage.
