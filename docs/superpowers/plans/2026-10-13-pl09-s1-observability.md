# PL09-S1 Implementation Plan

> Agentic worker: use superpowers:executing-plans inline. User explicitly forbids subagents/worktrees/commit/push and authorizes routine inline work.

**Goal:** Metadata spans of actual Python/Medusa processing, safely exported to owned Langfuse.
**Architecture:** Explicit OTLP allowlist builders, graph stage context, bounded background exporters, real local dashboard profile.
**Tech Stack:** Python3.12/FastAPI/LangGraph/httpx; Medusa2.19/Node/TypeScript/fetch; pnpm10.11.1 via Corepack; pinned local Langfuse3.137.0.
**Spec:** [design](../specs/2026-10-13-pl09-s1-observability-design.md).

## Global constraints

One Coordinator+Product/Support/Advisor; default off/BM25/native+memory off dev. No actual.env, provider-live/held-out, devseed/import/reset/migrate, executor switch, newagent, deploy, Gitdelivery, worktree, subagent. Preserve dirty checkout and preexisting evidence; every command rtk. Source hashes baseline in evidence. No new dependency/lock modifications expected.

## Tasks

- [x] S1.1 Python metadata boundary/runtime instrumentation. Files: `apps/ai-service/src/medusa_ai/observability.py`, `runtime.py`, `graph.py`, `api.py`, `production.py`; tests `tests/test_observability.py`. Dependency baseline/design. RED: missing-export default/filter/parent/error/window behaviors; GREEN with `rtk proxy env UV_CACHE_DIR=$PWD/.cache/uv UV_PYTHON_INSTALL_DIR=$PWD/.cache/python uv run --frozen --offline pytest -q tests/test_observability.py`. DoD actual4branches, retry duration per attempt, safe unknown usage/cost, no business calls added, bounded exporter queue/timeout/reject/drop/shutdown; add config envtemplate.
- [x] S1.2 Medusa correlation/validation/commit/replay. Files: `src/lib/ai/telemetry/metadata.ts`, `src/workflows/ai-python-turn.ts`, `src/lib/ai/__tests__/observability.unit.spec.ts`, backend envtemplate. Depends S1.1 IDs. RED/GREEN direct guarded Jest TEST_TYPE=unit; no .env. DoD deterministic matching IDs, no await export after commit, replay no dispatch, error group cause, bounded fetch body/cancel and no global untrusted context; UI unchanged contracts.
- [x] S1.3 Owned Langfuse profile/harness and pipeline acceptance. Files: `apps/ai-service/scripts/langfuse_local.py`, profile `infra/observability/compose.json`, new telemetry integration/testserver and pipeline mode. Depends S1.1/2. Preflight/start/readiness real; run fresh PostgreSQLfixture/providerHTTPdouble policy/product/combined/retry/fault/replay/unavailable exporter; assert persisted business state and actual trace query API; browser screenshot of spans/fault and runbook. DoD real dashboard proof or specific runtime unavailable gate pending, never mock closure; exact cleanup receipts.
- [x] S1.4 Relevant regressions/static/package/source/resource/privacy audits. Depends S1.1–3. Pythonfullpytest/ruff/mypy; backendunits/types/Medusalint; UIunit/types/scopedlint in ownedcopy; public/native/memory/reservation/regressions under new exactphase. Pythonwheel/sdist in ownedtmp and hash manifest. DoD preserve rawfailures/warnings, explicit evidence levels, devseven0 and no residual resources, no lock/SQL/migrations/protectedoutput changes.
- [x] S1.5 Docs/checkpoint. Files session21/evidence/observabilityrunbook/README/progress/ROADMAP/master/testing/staging; link QA. Depends actual checks; DoD docs agree source/results, reproduce commands/views/samplewindow, next prompt PL10 gated user authorization; stop PL09.

## Evidence and reporting

All fresh logs: `docs/evidence/logs/2026-10-13-pl09-s1/`, command ledger `check.py`, baseline manifest, source/resource/image/artifact receipts. Report after each smalltask: change→purpose→level/evidence→gap→next. Not wholephase verified until all scoped checks and genuine dashboard gate pass; external model quality/production remain pending.

## Trạng thái sau kiểm chứng 13/10/2026

S1.1/2 source+unit đạt: Python418 gồm22observability, TS461 gồm7observability; correlation/replay link và exporter unavailable kiểm bằng9realDB/HTTP cases. S1.3 integration phần độc lập đạt; real Langfuse REST/browser/views pending host≥10GiB/Docker daemon. S1.4 unit/static/UI/package50files/102regressions/source/privacy/dev/ownedtestresources đã có, final Docker/image-cache audit còn pending nên checkbox tổng chưa đóng. S1.5 docs/prompt cập nhật và local links QA có receipt; không đồng nghĩa wholePL09 acceptance. Xem session21/evidence để phân biệt historical/final source và rawwarnings.


14/10 final: S1.3/S1.4 scopedDoD đã đạt qua realLangfuse11traces/136spans/final10pipeline, browser/model+validationfault/retry/replay/views và3namespacecleanup/audits. TS462/38suites/types/guardedlint; Python418/UI8/package50 source unchanged, historical102regressions không rerun. Replay nativeOTLP links chưa được Langfuse3.137.0persist; fixed generated-hash metadata fallback được realAPI/browserverify. Xem session21/evidence; dừng usercheckpoint, không livequality/hosting/PL10/11.
