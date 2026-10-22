# Python AI — hiện trạng và lộ trình chuyển đổi

**13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](sessions/2026-10-13-20-pl08-s1.md) [UI evidence](../evidence/2026-10-13-PL-08-S1.md) [UI runbook](storefront-ai-ui-runbook.md).

**11/10/2026: PL06-S1 durable Medusa reservation đạt engineering cục bộ**; PY04-T3 preferences và native resume giữ nguyên. Memory/checkpoint mặc định `off`, BM25. Đợt tiếp **PL06-S2/P04-T2-S1 public Python turn API**, chưa đổi website; full native+vector+memory/UI/model-live/operations còn riêng. [Reservation runbook](python-turn-reservation-runbook.md), [session17/prompt S2](sessions/2026-10-11-17-pl06-s1.md), [evidence S1](../evidence/2026-10-11-PL-06-S1.md). PY01–T3 bên dưới là snapshot lịch sử.

07/10/2026. User chấp thuận chuyển riêng AI sang Python; Medusa/Next.js giữ TypeScript. [Design](../superpowers/specs/2026-10-07-python-ai-service-design.md), [plan](../superpowers/plans/2026-10-07-py01-ai-service.md), [evidence](../evidence/2026-10-07-PY-01.md), [đợt10/prompt PY02](sessions/2026-10-07-10-py01.md).

## Đã có và ranh giới hiện tại

[apps/ai-service](../../apps/ai-service/README.md) dùng Python3.12.14, FastAPI0.142.2/Pydantic2.13.5/LangGraph1.2.14, uv/uv.lock. Một Coordinator và ba specialists Python đã có graph4branches, strict contracts, condition merge, tools permissions và structured Support/Advisor render. Shared budget4model/6tool/1retry/20s, cancellation/deadline, history12turns, context snapshot và no-context-reuse. Prompts sao chép nội dung/versions từ TS, cần live acceptance riêng.

Graph **thật**. PY01 smoke dùng test doubles; PY02 có Python HTTP catalog/commerce ports gọi Medusa workflows thật và session commit/replay qua client server-only. PY03-S1 có DeepSeek HTTP port/BM25/snapshot attest/production factory, kiểm chứng qua HTTP provider double, chưa LLM-live. Medusa PostgreSQL giữ quyền phiên. PY04-T2 bổ sung `BaseCheckpointSaver[int]` và graph chỉ lưu tiến độ, native `ainvoke(None)` tiếp tục với context mới trong chế độ `postgres`; chế độ `off` vẫn chạy stateless. Ngân sách/thời hạn tích lũy không được đặt lại sau restart. Handoff có envelope/guards/parentTaskId; facts, giá, stock, passage và answer phải lấy/kiểm tra mới, không lưu vào checkpoint. [Evidence T2](../evidence/2026-10-09-PY-04-T2.md), [PY02 evidence](../evidence/2026-10-07-PY-02.md). Web executor giữ hiện trạng.

## Luồng

```mermaid
flowchart TD
  M[Medusa: owner/session/sales] -->|PY02 authenticated lease| F[FastAPI internal auth]
  F --> C[Coordinator Python]
  C -->|clarify| V[Finalize validated response]
  C -->|product/combined| P[Product Python]
  C -->|policy| S[Support Python]
  P -->|product| A[Advisor Python]
  P -->|combined| S
  S -->|policy| V
  S -->|combined retrieval-only| A
  A --> V
  V -->|PY02 validated commit| M
```

LangGraph chạy nhánh, không điều hướng bằng LLM thứ hai. Product tối đa2model rounds với exact catalog query/known variant quote; Support chỉ knowledge tool, policy final no tools; combined retrieval-only tiết kiệm model call. Advisor chỉ chọn refs/coverage, server viết dữ kiện. Public ChatResult camelCase giữ schema TypeScript.

| Nhánh fixture hiện tại | Model attempts | Tools |
|---|---|---|
| clarify |1|0|
| product |4|2|
| policy có nguồn |3|1|
| policy không nguồn |2|1|
| combined |4|3|

Các counts thuộc kịch bản smoke, không phải mọi request/model-live. Retry dùng ceiling chung, có thể budget_exceeded; không thêm quyền, vòng lặp hoặc ngân sách mới. Graph acyclic/recursion limit8, mỗi context dùng một lần. Traces chỉ metadata allowlist; request/facts/policy và provider credentials không export. LangSmith dependency có qua LangGraph, khai báo trực tiếp để tắt tracing_context(enabled=False,parent=False); không vận hành LangSmith như stack observability thứ hai. Langfuse planned.

## Kiểm tra nguồn và thương mại

Pydantic extra=forbid/strict; fields wire camelCase, Python snake_case. Snapshot inputs trước await. Exact fact/quote refs (raw observedAt/source/version/demo), source consistency/duplicates/product-variant/currency/quantity/limit/requested IDs; attributes mismatch reject, null/missing/blank hiển thị thiếu đối chiếu. No-match không được báo khi có eligible quote. Amount giữ decimal string/ASCII, integer scaling4decimal places; unit/total/lt/lte không dùng float. Zero/null/unknown/unavailable giữ nghĩa, compare mỗi offer riêng chưa cart/checkout total.

Policy claims phải bằng toàn bộ passage/source/version/citation, supported/partial/insufficient; combined coverage độc lập product status, Coordinator không ép citation giả. Reply≤4000UTF16 code units, overflow reject, không cắt qualifiers. Strict bool Product done; JSON deny duplicate/reserved keys/nonfinite. Python integer parsing nghiêm hơn JS với1.0; timestamp UTC minute/seconds/fraction raw giữ nguyên.32golden fixtures chỉ là các probes đã chọn, chưa chứng minh mọi trường hợp cross-language parity.

## Chạy và xem kết quả

Theo commands trong [app README](../../apps/ai-service/README.md). Python offline tests tự chặn TCP/DNS. PY02 integration chạy Medusa/PGtest/Uvicorn qua loopback với scripted LLM; không LLM/Qdrant network. Smoke dùng explicit fake tools/model, mỗi output file mới, không overwrite. `uv run --frozen python -m medusa_ai.smoke --output <new-path>` chạy bốn branches và lưu request/reply/trace/usage/source hashes/prompt versions.

- [90Python tests log](../evidence/logs/2026-10-07-py01/python-tests-final-90.log):31grounding/35graph/24ASGI, gồm32TSgolden probes trong một pytest test.
- [Final four-branch smoke](../evidence/logs/2026-10-07-py01/python-smoke-release.json), [TypeScript public-schema validation cuối](../evidence/logs/2026-10-07-py01/ts-schema-corrected.log):4responses khớp ChatResultSchema.
- [Loopback Uvicorn HTTP evidence](../evidence/logs/2026-10-07-py01/http-runtime.json):health200/ready503/chat503, process đã dừng; đây là startup/fail-closed proof, chưa chat E2E với real dependencies.
- [Command ledger](../evidence/logs/2026-10-07-py01/check-results.json), [TS baseline hashes](../evidence/logs/2026-10-07-py01/typescript-baseline-hashes.json), [prompt source hashes](../evidence/logs/2026-10-07-py01/prompt-source-hashes.json).

HTTP default app không cấu hình runtime nên chưa chat được. Internal endpoint cần service credential riêng, không dùng LLM key hoặc browser token. Auth trước parse/body errors, body≤128KiB/5seconds; malformed/oversize/unknown authority fields trả safe errorCode. Default api:app ready chỉ config; factory production và snapshot/Medusa health readiness đã có PY03-S1, không probe provider. Token không sinh/cài trong PY01 và không đọc actual .env. Không mở service persistent, cấu hìnhDocker hay public web trong đợt này.

## Lộ trình và cổng nghiệm thu

| Task | Phạm vi | Evidence cần có |
|---|---|---|
| PY01 | foundation/contracts/grounding/stateless LangGraph/internal API | hiện đạt software/ASGI/startup/offline parity |
| PY02 | Medusa↔Python service auth/read-only tools, HTTP adapters, ChatResult workflow/client | verified engineering: 10 two-process tests, 127 Python /393 TS unit, 18 session DB/12 HTTP regression; model scripted, web chưa switch |
| PY03 | Python provider/BM25/E5/Qdrant ingestion/freshness | S1/S2verified engineering/dev;10–20live dev pilot khi key có |
| PY04 | durable checkpoints/memory/Coordinator authority | T1/T2 engineering verified;341Python/410TS/26DBgroups/20native service cases; T3preferences pending |
| PL06–12/P04–P07 | reliability/API/UI/security/monitoring/Docker/CI/fair studies/report | giữ gates/QA ban đầu trên target Python |

PY01 stateless graph và PY04-T1/T2 native persistence/resume là engineering evidence theo phạm vi từng đợt; PL05/AG04/AGlive và whole pipeline chưa nghiệm thu. Không tăng role/cắt evaluation/report; migration thêm effort và cần đo remaining theo source hiện tại. BM25 default giữ; benchmark lịch sử TS/E5 không là Python retrieval evidence. Trước P05 B0/B1/B2 phải chạy cùng Python guardrails/data/tools/retrieval/memory/budgets, version/freeze và user review.

Grounding/source equality không chứng minh semantic truth/helpfulness/coverage; malicious source content vẫn có thể được trích, full PL07 safety/UI escaping chưa đạt. Snapshot không stock reservation hoặc policy đổi trong generation/commit. Data thật/API key thu thập sau, dev catalog chưa seed. Giữ source/evidence TS đến khi đủ parity và switch được xác nhận.

## PY02 transport và scope vận hành

Server-only pythonAiTurnWorkflow kiểm tra owner/session/channel/revision/60-turn limit trước model, replay committed requests và tạo lease 20 giây. Registry thuộc AiConversationModuleService, single-process, tối đa 1000 active leases/6 tools; cùng session chỉ một lease. Python endpoint /internal/v1/medusa-chat dùng replay cache riêng và request-bound HTTP ports. Callback /internal/ai/v1/tools xác thực trước bounded JSON body; caller không gửi sales/owner/URL. ID-only callback mang trusted query từ Product runtime để giữ quantity. Response kiểm tra trace/query/tool count/product-quote evidence trước commit; history persist xây lại ở Medusa. Citation commit chưa có ở PY02; PY03-S1 đã bổ sung pinned snapshot/attest/freshness validation.

Service token/capability không trong prompts/state/response; ephemeral test tokens chỉ server memory. AI_PYTHON_URL và AI_MEDUSA_TOOL_URL là fixed origins HTTP loopback hoặc HTTPS; hai tokens phải khác nhau khi cấu hình. Default api:app không tự tạo provider/knowledge runtime; ready503 cho đến wiring PY03. Không triển khai nhiều replicas từ lease cache process-local; PL06 xử lý routing/shared reservation/quota. Source-change during generation và live quality còn gates riêng.

[PY02 results](../evidence/logs/2026-10-07-py02/two-process-results.json), [trace metadata](../evidence/logs/2026-10-07-py02/python-handoff-traces.jsonl), [command ledger](../evidence/logs/2026-10-07-py02/check-results.json), [DB audit](../evidence/logs/2026-10-07-py02/db-audit.json). PY03-S1/S2 đã thực hiện engineering; prompt S2 lịch sử ở [session12](sessions/2026-10-07-12-py03-s1.md).

## Checkpoint PY03-S1 lịch sử

[Provider/policy runbook](python-provider-policy-runbook.md) là hướng dẫn cấu hình hiện tại; [evidence](../evidence/2026-10-07-PY-03-S1.md). Explicit production factory có request-bound DeepSeek/Medusa/BM25 ports, snapshot authority và cleanup.199Python/398TSunit,8policy service tests với HTTP provider double +10bridge regression,36BM25 devparity đạt. Production ready kiểm tra snapshot+Medusa health và ghi providerValidation=not_probed; api:app vẫn unconfigured. Web chưa switch/key chưa cài/catalog dev rỗng. PY03 còn in_progress; E5/Qdrant/S2 rồi PY04checkpoint/memory.

## PY04-T3 — trạng thái mới nhất

Medusa giữ `ai_preference` trong conversation module, consent/CAS revision/TTL/authenticated customer-channel API; Python `memory.py` nhận snapshot theo lượt, chỉ Advisor được allowlist hint. Current conditions/history vẫn Coordinator authoritative input, không merge preference để thay yêu cầu. Native/stateless fresh callbacks và locked commit từ chối stale/withdrawn/expired context; SIGKILL không reset budget, checkpoint không lưu preference payload. [Memory runbook](python-memory-runbook.md) có schema/lifecycle/API/modes và commands.

365Python/418TS,18API+13memory runtime,20T2+10PY02+8PY03-S1 regressions, source/wheel storage/static/package/audits đạt; engineering dùng model HTTP double, chưa quality. Durable Medusa turn reservation/quota/commit recovery còn PL06-S1; committed replay/native fencing hiện có không thay full reliability gate. [Session16/prompt S1](sessions/2026-10-09-16-py04-t3.md) là đầu vào batch kế; không tự bật website hoặc chạy model-live từ runbook.
