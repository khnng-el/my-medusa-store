# Medusa Python AI service

Python3.12.14/FastAPI/Pydantic2/LangGraph Python. Medusa/storefront vẫn TypeScript. [Runbook](../../docs/implementation/python-ai-runbook.md), [PY01 plan](../../docs/superpowers/plans/2026-10-07-py01-ai-service.md), [progress](../../docs/implementation/progress.md).

**11/10/2026: PL06-S1 durable Medusa reservation đạt engineering cục bộ**; PY04-T3 preferences và native resume giữ nguyên. Memory/checkpoint mặc định `off`, BM25. Đợt tiếp **PL06-S2/P04-T2-S1 public Python turn API**, chưa đổi website; full native+vector+memory/UI/model-live/operations còn riêng. [Runbook](../../docs/implementation/python-turn-reservation-runbook.md), [session17](../../docs/implementation/sessions/2026-10-11-17-pl06-s1.md), [evidence](../../docs/evidence/2026-10-11-PL-06-S1.md). 365Python/421TS unit,15reservationDB/10faultHTTP và native/memory regressions đạt; Python production source không đổi ở S1.

Một Coordinator điều hướng `clarify/product/policy/combined`; Product đọc catalog/quote, Support retrieval/policy, Advisor chọn structured evidence rồi server render. Có graph thật và async ports; HTTP Medusa/provider/Qdrant adapters chưa nối ở PY01. Fixture models/tools chỉ được dùng explicit trong tests/smoke.

Từ thư mục này:

```bash
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv sync --frozen
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen pytest -q
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen ruff check .
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen mypy
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen python -m medusa_ai.smoke --output /private/tmp/medusa-python-smoke-new.json
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen uvicorn medusa_ai.api:app --host 127.0.0.1 --port 9100
```

Nếu Python chưa được chuẩn bị, dùng `uv python install 3.12.14` với cùng UV_PYTHON_INSTALL_DIR/UV_CACHE_DIR trước sync. Có thể dùng cache path của bạn; không thay HOME/CODEX_HOME. `uv.lock` được uv tạo; không hand-edit. Python không thuộc pnpm/Turbo task graph trong PY01.

`/healthz` chứng minh process alive. `api:app` `/readyz` chỉ kiểm tra token/runtime factory; explicit production factory ở PY03-S1 kiểm tra thêm policy snapshot/Medusa health, không probe provider key/quota. Mặc định runtime chưa nối, ready503/chat503 là đúng. Đặt AI_SERVICE_TOKEN riêng cho giao tiếp Medusa↔Python khi PY02 kết nối; không phải LLM key và không gửi vào chat/model. App không tự đọc .env file, không CORS/public chat, không tự seed/load provider hoặc DB.

`create_app(service_token=..., runtime_factory=...)` hỗ trợ integration bằng dependencies do server cấp. `/internal/v1/chat` yêu cầu Bearer service token≥32ASCII non-whitespace chars; body version `python-chat-v1` gồm message/traceId/sales/state. Medusa phải xác thực owner, kiểm tra session/sales và gọi internal service; không cấp token cho browser. Graph stateless/no checkpointer ở PY01, request có budget riêng4model/6tool/1retry/20s. LangSmith auto-export bị tắt trong graph dù environment bật; metadata trace lưu local.

Python source snake_case/4spaces, JSON camelCase. Giá decimal strings dùng integer arithmetic; schemas/guards giữ unknown/zero/quantity/whole-policy qualifiers và UTF16 bounds. 32golden cases đối chiếu pure TS renderer là scoped software evidence; không chứng minh toàn bộ contracts hoặc chất lượng model. Python strict integers từ chối JSON1.0; bridge sẽ gửi integer đúng.

PY02/PY03 tool/provider/retrieval và PY04-T1/T2/T3 storage/native resume/preferences đã có engineering theo phạm vi từng đợt. Memory values chỉ gợi ý xếp hạng offer đã hợp lệ, không đổi current conditions hoặc vào checkpoint/Qdrant/trace. Medusa web executor giữ hiện trạng; provider-live, reliability PL06, UI/Docker/Langfuse/CI còn gates riêng.

## PY02 Medusa bridge

Python MedusaTools dùng httpx gọi fixed authenticated Medusa workflow endpoint. Product truyền trusted query riêng cho ID-only reads để giữ quantity; không cho model chọn sales/owner/URL. FastAPI create_app nhận bridge_runtime_factory cho /internal/v1/medusa-chat; default app chưa cấu hình provider/knowledge nên vẫn not ready. Không chạy tests/bridge_test_server.py như production runtime.

PY02 acceptance: 127 Python tests và 10 real two-process Medusa/PGtest/Uvicorn tests với scripted LLM. Server-only Medusa pythonAiTurnWorkflow đã có commit/replay; web executor chưa đổi. [Runbook](../../docs/implementation/python-ai-runbook.md), [evidence](../../docs/evidence/2026-10-07-PY-02.md), [prompt PY03](../../docs/implementation/sessions/2026-10-07-11-py02.md).

## PY03-S1 provider/Support — snapshot lịch sử

[Runbook cấu hình và snapshot schema](../../docs/implementation/python-provider-policy-runbook.md), [evidence](../../docs/evidence/2026-10-07-PY-03-S1.md), [session12/prompt E5-Qdrant S2](../../docs/implementation/sessions/2026-10-07-12-py03-s1.md).199Python/398TSunit và8policy service tests với provider HTTP double +10bridge regression đạt. Factory `medusa_ai.production:create_production_app --factory` cần process-env provider key/two distinct tokens/fixed Medusa URL/policy file; không tự load.env hoặc implicit fixtures. BM25 default, Medusa attest citation/freshness trước commit. Model-live, checkpoint/memory/UI/Docker deployment/Langfuse/CI còn gates riêng. Test server policy_test_server chỉ loopback harness, không dùng như production.

## PY03-S2 E5/Qdrant — snapshot lịch sử

255Python/406TSunit;10real E5/Qdrant/Medusa tests +8S1/10PY02regression,36dev queries. [Vector runbook/CLI/env/locks](../../docs/implementation/python-vector-runbook.md), [evidence](../../docs/evidence/2026-10-09-PY-03-S2.md), [session13/prompt PY04](../../docs/implementation/sessions/2026-10-09-13-py03-s2.md). Python index/history/owned namespace và shared E5 lifespan đã có. BM25default, vector.84dev candidate chưa switch; HTTP provider double chưa model-live. Tại checkpoint S2 graph còn stateless; PY04-T2 hiện có native resume. Cache/runtime đặt ignored app.cache thay thư mục tạm; sdist explicitly excludes caches/venv/env.

## PY04-T1 checkpoint storage — snapshot lịch sử

Safe progress enum + signed server authority + dedicated PostgreSQL store/usage ledger/CAS/TTL/delete/restart foundation. [Checkpoint runbook](../../docs/implementation/python-checkpoint-runbook.md), [design](../../docs/superpowers/specs/2026-10-09-py04-t1-checkpoint-design.md). Psycopg/binary3.2.10 pinned by uv. `scripts/checkpoint_integration.py` tạo DB test mới riêng rồi cleanup; tests offline giữ network guard. Không persistence credentials/history/commerce/full GraphState; tại T1 graph còn stateless, Medusa adapter + LangGraph resume đã tiếp nối ở T2. Original20s deadline/caps không reset khi read/restart; retained payload≤24h không mở quyền pause dài hạn. Opt-in user memory là task sau.

## PY04-T2 native resume

T2 nối quyền phiên Medusa với safe LangGraph cursor và budget ledger. `AI_PYTHON_CHECKPOINT_MODE=off` giữ đường stateless mặc định; `postgres` bắt buộc own DB/schema2, authority key riêng và runtime fingerprint khớp. Không fallback khi mode on thiếu cấu hình. [Runbook hiện tại](../../docs/implementation/python-checkpoint-runbook.md), [evidence T2](../../docs/evidence/2026-10-09-PY-04-T2.md), [session15/prompt T3](../../docs/implementation/sessions/2026-10-09-15-py04-t2.md).

Fingerprint CLI chạy sau khi cấu hình model/retrieval mode/threshold: `rtk proxy env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen python -m medusa_ai.checkpoints.cli fingerprint`. Pin output vào process-env của cả hai services. Migration explicit `python -m medusa_ai.checkpoints.cli migrate`; ASGI startup không migrate. Key/token/password chỉ process-env, không print hoặc commit.

Cursor chỉ version/next_step/branch và control versions; plan/answer/handoff/evidence giữ transient. Resume policy cold đọc lại nguồn và dùng cùng original20s/4model/6tool/1retry; branches khác có thể phải re-coordinate/refetch và từ chối khi thiếu budget. Receipt ký cumulative usage + attempt delta. DELETE session xác thực/khóa phiên tại Medusa trước khi gọi Python cleanup; pending cleanup vẫn không mở quyền resume. Full exactly-once/commit recovery/distributed quota, memory preferences T3, UI/model-live/deployment/monitoring/CI còn gates riêng. Không chạy policy_test_server như production.
