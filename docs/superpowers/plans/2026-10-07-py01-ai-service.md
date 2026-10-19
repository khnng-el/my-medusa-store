# PY-01 Python AI service implementation plan

> Thực hiện inline bằng executing-plans/TDD theo user chấp thuận chuyển riêng AI sang Python. Giữ dirty checkout/evidence; không worktree/subagents/reset/commit/push.

**Goal:** Có FastAPI + LangGraph Python chạy offline bốn nhánh với contracts/grounding parity đã kiểm chứng.
**Architecture:** Một Coordinator → Product/Support → Advisor khi cần → structured render/finalize; dependencies/budget/token nằm runtime context, graph không lưu credential/checkpoint. Medusa ownership/session/commerce giữ TypeScript, bridge ở PY02.
**Tech Stack:** Python3.12.14, uv/uv.lock, FastAPI/Pydantic2/LangGraph1, pytest/httpx/ruff/mypy; pnpm10.11.1 chỉ cho TS golden export/regression.
**Spec:** [Python design](../specs/2026-10-07-python-ai-service-design.md).

## PY01-T1 — contracts và deterministic grounding

Files: `apps/ai-service/pyproject.toml`, `.python-version`, `AGENTS.md`, `src/medusa_ai/{contracts,errors,money,grounding}.py`, `tests/test_grounding.py`, `tests/fixtures/grounding-golden.json`; TypeScript dev-only exporter `apps/backend/src/scripts/ai-python-contract-export.ts`.

- [x] Tạo venv/uv.lock bằng uv trong app; root ignore venv/Python caches, không đổi JS dependency/lock.
- [x] Viết pytest red schema/strict extra, references/unknown/quantity/budget/partial/overflow; exporter gọi TS pure renderer với hand-authored dev cases lưu expected outputs/errorCodes.
- [x] Implement Pydantic models/wire camelCase, UTF16 text bounds, exact timestamp strings, source snapshots và Support/Advisor rendering; Python so golden equality, không model quality.

```python
def test_valid_citation_cannot_support_fabricated_policy(case):
    with pytest.raises(AiError, match="invalid_output"):
        render_support(case["forged"], case["passages"])
```

Verification: `rtk env UV_CACHE_DIR=/private/tmp/medusa-ai-uv-cache UV_PYTHON_INSTALL_DIR=/private/tmp/medusa-ai-python uv run --frozen pytest tests/test_grounding.py -q` từ app. Golden exporter phải dùng Corepack pnpm qua medusa exec, không TS source import vào Python runtime. Evidence giữ red/green.

## PY01-T2 — bốn agents và LangGraph runtime

Files: `src/medusa_ai/{runtime,ports,prompts}.py`, `agents/{coordinator,product,support,advisor}.py`, `graph.py`, `tests/test_graph.py`, `testing.py`, `smoke.py`.

- [x] Tests red4branches: clarify1model/0tools, product4model/2tools, policy3model/1tool, combined4model/3tools; no-source giảmmodel. Test plan merge/filter quantity, currency clarify, invalid tools/args/sources, retry attempt ceiling/deadline, simultaneous context isolation/error termination.
- [x] Implement bounded model/tool helpers, provider protocol, strict tool output validation và trusted scope trước Support. Product tối đa2model rounds; Advisor/Coordinator/finalSupport no tools. Prompt snapshot từ TS giữ source versions; no arbitrary external URL/network implementation.
- [x] Build StateGraph/context_schema/conditional edges, acyclic graph, no checkpointer. Snapshot caller inputs before await. Finalize ChatResult with12turn history, usage unknown/null when absent, sanitized trace/handoff metadata.

```python
@pytest.mark.asyncio
async def test_product_branch_keeps_shared_budget(runtime, request):
    result = await run_chat(request, runtime)
    assert result.usage.model_calls == 4
    assert result.usage.tool_calls == 2
```

Verification: `uv run --frozen pytest tests/test_graph.py -q`; offline smoke explicit scripted/test-double tools ghi JSON raw và versions. LangGraph execution evidence không là LLM/service/checkpoint proof.

## PY01-T3 — internal FastAPI và docs/checkpoint

Files: `src/medusa_ai/api.py`, `tests/test_api.py`, `.env.template`, `README.md`; docs Python runbook/evidence/session10 và progress/master/ROADMAP.

- [x] Tests red auth/malformed/missing-config; app factory with injected runtime factory and service token; `/healthz`, `/readyz`, protected `/internal/v1/chat`; deny extra fields, safe errorCodes/redacted422. Body size bounded; auth trước đọc/parsing body. No CORS/public route.
- [x] Verify pytest toàn app/ruff/mypy/package build, TS375unit +typechecks/lint/golden outputs; uv sync frozen dependency reproducibility. No actual .env/LLM API/held-out/data seed.
- [x] Save command ledger/cwd/versions/source/dependency hashes/raw golden+graph smoke; source preservation/dev catalog audit +docs links/whitespace. Update target Python và checkpoints, giữ historic TS evidence; PY02bridge next/prompt, dừng sau đợt.

```python
def test_unconfigured_runtime_is_not_ready(client):
    assert client.get("/healthz").status_code == 200
    assert client.get("/readyz").status_code == 503
```

DoD PY01: running Python package/real LangGraph +ASGI tests/scoped offline parity/evidence đạt; bridge/provider/Medusa/Qdrant/live/checkpoint/UI/deployment migration giữ pending, không switch Medusa executor mặc định.

PY01 engineering/offline tasks đã kiểm chứng theo [evidence](../../evidence/2026-10-07-PY-01.md). PY02/PY03/PY04, live quality và full migration chưa tick.
