# PY03-S1 Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline theo checkpoint người dùng đã chốt. Không subagents/commit/worktree.

**Goal:** Python provider/BM25 chạy qua bridge và Medusa lưu citation có authority.

**Architecture:** Python thực thi model/retrieval; Medusa pin và kiểm chứng policy snapshot. Shared budgets và authority PY02 giữ nguyên.

**Tech Stack:** Python3.12/uv/httpx/FastAPI/LangGraph, Medusa2.19/TypeScript/Corepack pnpm10.11.1.

**Spec:** [design](../specs/2026-10-07-py03-s1-provider-policy-design.md).

## Global constraints

Không actual .env/key/held-out/LLM network/seed dev DB. Provider fixed endpoint, BM25 default. Giữ dirty source/evidence; E5/Qdrant là PY03-S2. Offline pytest chặn TCP/DNS toàn bộ.

## PY03-S1-T1 — DeepSeek HTTP provider

Files: create apps/ai-service/src/medusa_ai/provider.py; tests/test_provider.py.
Interface: DeepSeekProvider(api_key, model, transport=None).complete(ModelRequest) → ModelResponse.wire(); aclose(). RunContext quản lý retry.

- [x] Test byte/UTF16 bounds, duplicate keys/IDs, unknown tool, bad finish/usage, status auth/rate-limit/upstream, safe exceptions và fixed endpoint. RED: `uv run --frozen pytest tests/test_provider.py -q` trước provider implementation.
- [x] Implement bounded httpx stream, no redirect/proxy/automatic retry; convert tool message aliases, allowlist models/tools và strict parse. GREEN cùng command; ruff/mypy.

## PY03-S1-T2 — BM25/snapshot authority

Files: create Python retrieval.py/policy_snapshot.py, tests/test_retrieval.py/test_policy_snapshot.py; TS python-bridge/policy-snapshot.ts và __tests__/python-policy.unit.spec.ts.
Interfaces: Bm25Index(passages).rank(query)/retrieve(query,limit); PolicyRegistry.from_file(path).snapshot(channel) → generation/passages; TS loadPolicySnapshot(path,channel) tương ứng.

- [x] RED ranking literal1.133159435/1.047096693, negative query, isolation, provenance, hash golden, scope missing/tamper/version/file bounds.
- [x] Implement NFKD/stopwords/bigram gate BM25; deterministic snapshot. GREEN offline Python + targeted TS unit. Evidence snapshot parity cross-language, không benchmark model chất lượng.

## PY03-S1-T3 — attest/commit/runtime

Files: modify TS contracts/lease/client/ai-python-tools/ai-python-turn; Python medusa_tools.py; create production.py; tests/test_production.py; templates.
Interfaces: MedusaTools.attest(generation,passage_ids) → authoritative PolicyPassage[]; BridgeKnowledge.scope/retrieve; production.create_production_app(env) → FastAPI.

- [x] RED unknown/unattested/stale citation và same-token/config/upstream readiness cases.
- [x] Pin snapshot trước lease, callback IDs/generation guard, client validation và fresh check trước commit. Runtime request-bound provider/tools/knowledge; auth trước body; async readiness chỉ kiểm tra snapshot+Medusa health, không probe provider. GREEN tests/lint/types.

## PY03-S1-T4 — service evidence/checkpoint

Files: Python tests/policy_test_server.py, TS integration-tests/ai-pipeline/python-policy.spec.ts, runner allowlist; docs/evidence/session/progress/runbook/ROADMAP.

- [x] Run owned PGtest+Medusa+Python+provider HTTP double: policy, combined, no-source, stale generation, forgery, replay và scoped access. Stop all owned processes, runner cleanup test DB, read-only dev7counts0.
- [x] Fresh full Python/TS unit, ruff/mypy/build wheel+sdist, TS lint/types và PY02 bridge regression; docs links/whitespace/hash audit. Log failures giữ nguyên; không claim provider-live/UI/PY03 whole complete.
- [x] Báo từng task và ghi session12/prompt PY03-S2 E5/Qdrant; dừng checkpoint.

Kết quả07/10: [evidence](../../evidence/2026-10-07-PY-03-S1.md), [session12](../../implementation/sessions/2026-10-07-12-py03-s1.md). S1đạt engineering; PY03S2/live pending.
