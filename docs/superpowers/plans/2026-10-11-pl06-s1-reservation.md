# PL06-S1 Durable Reservation Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline task-by-task under session16 confirmed no-subagents/no-worktree/no-commit scope. Track checkboxes.

**Goal:** Reserve Medusa Python turns durably before dispatch and atomically commit execution/history without resetting Python budgets.

**Architecture:** Conversation service locks session then execution, owns quota/fence/deadline; main Python workflow pins context and attaches claim to callbacks. Native transport recovery reuses original durable run; stateless ambiguity denies rerun; committed ACK-loss recovery reads history.

**Tech Stack:** Medusa2.19/TypeScript/MikroORM/PostgreSQL; existing Python3.12/FastAPI/LangGraph/uv; Corepack pnpm10.11.1. No dependencies/lock changes.

**Spec:** [S1 design](../specs/2026-10-11-pl06-s1-reservation-design.md), [session16 prompt](../../implementation/sessions/2026-10-09-16-py04-t3.md).

## Global Constraints

Defaults memory/checkpoint off/BM25. No actual.env/key/held-out/provider-live/seed/import/dev migration/reset/deploy/webswitch/worktree/subagent/commit/push. Prefix shell rtk. Fresh allowlisted owned DBs/configs and dotenv preload; preserve dirty source/old evidence/migrations/SQL001002/deps/locks/pytest network guard. Report each task, stop session17.

## S1.1 — context/lease/state contracts

**Create:** `apps/backend/src/lib/ai/execution/contracts.ts`, `src/lib/ai/__tests__/turn-reservation.unit.spec.ts`. **Modify:** `src/lib/ai/python-bridge/lease.ts`. **Interfaces:** `turnContextDigest(value): string`; `turnId(sessionId,requestId): string`; `TurnClaim={id,fence,traceId,startedAt,deadlineAt}`; `TurnReserveSchema`, `TurnFenceSchema`, `TurnError`. LeaseRegistry.issue extra optional deadline cap.

- [x] Capture baseline/command ledger, read scoped existing regressions.
- [x] Write RED cases: context drift changes hash, closed schemas reject injected authority, lease cap cannot renew20s or extend session expiry.
- [x] Run focused Jest via `rtk proxy corepack pnpm --dir apps/backend run test:unit -- src/lib/ai/__tests__/turn-reservation.unit.spec.ts`; record RED.
- [x] Implement validated hash/schema/window, run GREEN. Example contract test:

```ts
expect(turnContextDigest({ ...context, memory: changedMemory }))
  .not.toBe(turnContextDigest(context))
expect(registry.issue(session, credentials, "trace", null, undefined, undefined,
  Date.now() + 1000).expiresAt).toBeLessThanOrEqual(Date.now() + 1000)
```

DoD: current context and mode bound, no plaintext context storage, deadline cap reuses original window; signatures compatible for existing callers.

## S1.2 — durable module transactions/migration

**Create:** `models/turn-execution.ts`, `turn-execution-service.ts`, `integration-tests/ai-pipeline/turn-reservation.spec.ts`, generated migration. **Modify:** conversation `service.ts`/`contracts.ts`, safety allowlist/runner unit cases. **Interfaces:** `reservePythonTurn(input):Promise<TurnClaim>`; `dispatchPythonTurn(input & {reservation:TurnClaim}):Promise<void>`; `assertPythonTurn(input):Promise<void>`; `failPythonTurn(input & {code}):Promise<void>`; CommitTurnSchema optional reservation fence. Public methods parse, protected transaction locks session→execution.

- [x] Write real DB RED: reserve one writer, in-flight/input conflict/context/fence/expiry, quota before upstream, native bounded recovery/start/deadline/charge, atomic commit/replay/rollback and delete cleanup.
- [x] Add `turn-reservation` runner mode; execute fresh DB RED with dotenv preload using `ai:test:pipeline -- turn-reservation`.
- [x] Implement new model/strict state helper and service transactions; CLI generation in copied temp project/owned DB, inspect only new table/indexes and unchanged old models/migrations.
- [x] Run GREEN and types/lint. Fault assertion:

```ts
const outcomes = await Promise.allSettled([service.reservePythonTurn(input), service.reservePythonTurn(input)])
expect(outcomes.filter((x) => x.status === "fulfilled")).toHaveLength(1)
expect(await service.listAiTurnExecutions({ conversation_id: input.sessionId })).toHaveLength(1)
```

DoD: durable local quota60distinct/session, cap3native deliveries, session/execution commit atomic, safe failures/deletion, old migrations untouched.

Reserve input bổ sung required `sessionDigest` và nullable `memoryDigest`; bảng thêm `session_digest`/`memory_digest` để module tự đối chiếu fresh snapshot dưới transaction. Separate module process reload đã xác nhận dispatched ledger survives/rejects duplicate; full static/lint release gate ở S1.4.

## S1.3 — workflow/callbacks/faults/AG04 preflight

**Modify:** `workflows/ai-python-turn.ts`, `ai-python-{tools,authority}.ts`, `ai-memory-authority.ts`, ToolLease optional reservation. **Create:** `integration-tests/ai-pipeline/turn-reservation-runtime.spec.ts` and test-only Python HTTP controls if needed. **Consume:** S1.2 claim methods and existing native receipt/control authority.

- [x] Write RED concurrency/provider-attempt assertions, stateless lost-response no-rerun, DB rollback after response, ACK-loss committed replay and native transport resume original counters.
- [x] Main workflow reserve before lease/HTTP, mark dispatched durably, attach claim, all callbacks check claim; commit same fence. Catch failure record safe code, preserve original error, revoke lease in finally.
- [x] Run real Medusa/PG/Uvicorn model-double GREEN, AG04 four branches/multi-turn/current input and ownership/expiry/deletion; no model-live gate claim.
- [x] Run PY02/PY03S1/T2/T3 service regressions and inspect native SIGKILL/recovery/cumulative receipts.

DoD: observed duplicate request prevention, recovery by history/current authority, original time/charge/budget preserved; ambiguity recorded rather than assumed success.

## S1.4 — release audit/docs/checkpoint

- [x] All TS/Python units, ruff/mypy/types/Medusa lint, source/wheel storage regressions, offline package/hash/runtime audit (Python implementation unchanged unless tests expose needed fix).
- [x] Recorded owned DB/PID cleanup + known signatures/same-day namespace scan and read-only dev7counts; no broad resource deletion; keep RED/warnings. Missing child PID/failed bootstrap DBname reporting gaps explicitly recorded.
- [x] Scoped self-review/design coverage, update evidence/runbook/progress/README/ROADMAP/master/session17 and prompt S2; docs links/counts check.
- [x] Report each task/evidence level/limits and stop after S1 checkpoint, no commit/push/deploy.

DoD: engineering evidence with truthful release/defaults/remaining gates; no source/model/UI/deployed acceptance inferred from file existence or scripted tests.
