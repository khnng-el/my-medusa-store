# PL06-S2 public Python turn implementation plan

> **For agentic workers:** Use superpowers:executing-plans inline, task-by-task. Session17 prohibits subagents/worktree/Git delivery; no routine approval needed.

**Goal:** Client gửi lượt chat qua authenticated bounded Medusa route tới Python workflow đã có.

**Architecture:** Transport helpers kiểm tra schema/auth-before-body/admission, thin route gọi workflow S1. Safe error mapper và public result projection tách khỏi authority/DB logic.

**Tech Stack:** Medusa2.19/TypeScript/zod, Python3.12/FastAPI/LangGraph, PostgreSQL17 local test, pnpm10.11.1 Corepack; không dependencies mới.

**Spec:** [design](../specs/2026-10-11-pl06-s2-public-turn-design.md).

## Global constraints

Giữ dirty `feat/p00-foundation`, HEAD b08e6d9d3a8b75de2902e8a0cf4f9f179237b40c. Không actual.env/key/provider-live/held-out/seed/import/reset/devmigration/deploy/webswitch/worktree/subagents/commit/push. Medusa route thin/business logic workflow; no disabled lint rules. Mọi command rtk; fresh DB runner/no-dotenv/config/evidence directories; audit dev read-only.

## S2.1 Transport contract và admission

Files: create `apps/backend/src/lib/ai/public-turn/{contracts,admission,body}.ts`, `src/lib/ai/__tests__/public-turn.unit.spec.ts`.

Interfaces: `PublicTurnBodySchema.safeParse`, `publicTurnError(error)->{status,body,retryAfter?}`, `publicTurnResult(PersistedTurn)`, `TurnAdmission.admit(principal):boolean`, `readTurnBody(req):Promise<unknown>`.

- [x] Capture baseline/hash/command ledger; write unit tests rejecting spoofed fields, invalid UTF-8/oversize/timeout/compression; serialize safe allowlisted errors; rate global/principal/map/reset behavior.
- [x] Run RED `rtk proxy corepack pnpm run test:unit -- src/lib/ai/__tests__/public-turn.unit.spec.ts` in backend; implement minimal helpers; same command GREEN.
- [x] DoD: schemas trim/limit body, no raw echo/nextState/receipt, map bounded and quota errors nonretry; record evidence before proceeding.

## S2.2 Public Medusa HTTP boundary

Files: create `src/api/store/ai/turn-http.ts`, `src/api/store/ai/sessions/[id]/turns/route.ts`, `integration-tests/ai-pipeline/public-turn.spec.ts`; modify `src/api/middlewares.ts`, runner safety and runner unit test.

Interfaces: `turnTransport`, `authorizeTurn`, `validateTurnBody` middleware; `respondPublicTurnError`; route forwards trusted context +capability +validated body to `pythonAiTurnWorkflow`. Export final error handler delegates other routes to framework error handler.

- [x] Register selector test `expect(selectPipelineSuite(["public-turn"])).toBe("integration-tests/ai-pipeline/public-turn.spec.ts")`; run RED then add allowlisted mode.
- [x] Real HTTP RED absent route: guest/customer/cookie/channel/invalid JWT/auth before malformed body; no input echo; valid turn200 projection+replay no new model; query/unknown/oversize/compression/UTF-8.
- [x] Implement middleware ordering/bodyParserfalse/safe error handler/thin route; run fresh DB `rtk proxy env XDG_CONFIG_HOME=/private/tmp/medusa-pl06-s2-config AI_PYTHON_TEST_EVIDENCE_DIR=.../2026-10-11-pl06-s2 corepack pnpm run ai:test:pipeline -- public-turn` GREEN.
- [x] DoD: real publishable/customer/session authority observed, admission before upstream, persisted workflow executions0; no receipt/credential/internal response exposure.

## S2.3 Public reliability/security faults

Files: extend public-turn suite, test-only Uvicorn fault server reuse `tests/reservation_test_server.py`; add exact S2 evidence roots to native/memory regression suite allowlists.

- [x] Add RED HTTP assertions for in-flight409/sameID drift409/revision409, stateless response-loss502→terminal409, successful DB commit/ACK-loss500→replay200, durablequota429 before model, expiry/deletion/disabled channel/auth before replay, original deadline/context drift/memory withdrawal no commit, process admission429.
- [x] Implement only uncovered behavior; run public suite GREEN. Fault spies call real PG method then throw, preserve rollback/commit effects; no production test toggles.
- [x] DoD: counters one model/delivery/charge for duplicates/faults, raw exception/input not returned; original S1/native budget/deadline/receipt unchanged. Distinguish public stateless tests from native workflow regressions.

## S2.4 Release audit/checkpoint

- [x] Run all TS units/types/Medusa lint and Python pytest/ruff/mypy; relevant S1 DB/runtime, PY02/provider-policy, native/memory API/runtime, storage source/wheel; build offline wheel/sdist and verify49sourcefiles/fingerprints/protected hashes.
- [x] Exact resource audit plus read-only dev7counts; self-review transport parsing/race/privacy/retry/limits and link/whitespace docs QA.
- [x] Save `docs/evidence/2026-10-11-PL-06-S2.md`, session18, public API runbook; update README/progress/ROADMAP/master/S1 runbook. Provide next UI/security batch prompt and stop for user review.

Execution examples body:

```json
{"requestId":"request_001","expectedRevision":0,"message":"Tìm áo size M"}
```

Error expectations are literals, e.g. HTTP409 `{"code":"TURN_IN_FLIGHT","retryable":true}`; success replay `revision:1,replayed:true`, model counter remains1. Never derive expected outputs from production mapper. Verification logs, not planned counts, determine completion.

## Kết quả thực thi

S2.1–S2.4 verified scoped engineering. [Session18](../../implementation/sessions/2026-10-11-18-pl06-s2.md), [evidence](../../evidence/2026-10-11-PL-06-S2.md). Raw RED/helper/type/alias/docs-generation failures giữ nguyên; final gates có log đạt. Dừng trước PL07/UI; no Git delivery/subagents/worktree/deploy/dev migration.
