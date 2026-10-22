# P04-T1-S1 — safe Medusa integration runner

> **For agentic workers:** Use superpowers:executing-plans và test-driven-development trong chat hiện tại. Không subagent, commit/push hoặc tự chuyển S2.

**Goal:** Cấp DB test mới và chạy được một Medusa integration suite có guard trước mọi reset/migration.

**Architecture:** Runner chọn suite từ allowlist, tạo tên DB random server-side, override toàn bộ DB context sang local test và preflight cả DB/template chưa tồn tại. Suite gọi cùng guard trước Medusa test runner; fixture test qua module services, không data migration scripts/seed. Nền này được tái sử dụng khi implement adapters ở S2.

**Tech Stack:** Node24.19, pnpm10.11.1/Corepack, Medusa/test-utils2.19, PostgreSQL localhost:5432, Jest/SWC; không thêm dependencies.

**Spec:** [P04](../../implementation/phases/04-integration.md), [master plan](2026-10-06-complete-pipeline.md), [sessions](../../implementation/sessions/2026-10-07-01-p04-t1-s1.md).

## Constraints

- Dev DB medusa_ai_dev_20261005_clean không seed/catalog/AI writes; fixtures chỉ test DB mới.
- Tên DB `medusa_ai_test_p04_<UTC14digits>_<8hex>`; tên template là DB+-template, giới hạn PostgreSQL63chars. Không nhận DB/host/role/path từ CLI.
- Chỉ allowlist mode `foundation` (default); `adapters` chỉ thêm khi suite/implementation S2 có thật. Không cho flags/Jest globs hay mode knowledge chưa tồn tại.
- Guard checks NODE_ENV=test, TEST_TYPE=integration:pipeline, username=userInfo(), host/port và DB_URL/database_name exact; reject inherited production/different targets.
- psql preflight chỉ SELECT pg_database, -X, timeout5s; lỗi/DB có sẵn dừng trước Jest. Không raw error body/secrets.
- Suite bootstrap/migrate core/modules qua official test-utils đã đọc source; không invoke starter migration scripts. Medusa can drop/recreate generated test/template DBs; tuyệt đối không target dev.
- Dừng sau S1, ghi roadmap/results/next prompt để user xác nhận S2 theo yêu cầu07/10.

## Files và interfaces

Create `apps/backend/integration-tests/ai-pipeline-safety.cjs`:
`selectPipelineSuite(args:string[]):string`, `createPipelineEnvironment(database,username,inherited):env`, `assertPipelineEnvironment(env,username):string`, `assertFreshDatabase(result):void`.

Create `apps/backend/integration-tests/ai-pipeline-runner.cjs`: main CLI gọi helpers, psql→Jest selected path; error safe exit1. Import không chạy main.

Create `apps/backend/integration-tests/ai-pipeline/foundation.spec.ts`: guard before registration, Medusa module/query/context checks; không provider hoặc commerce fixture.

Create unit `apps/backend/src/lib/ai/__tests__/pipeline-runner.unit.spec.ts`; modify jest.config.js mode match và backend package script `ai:test:pipeline`.

## Steps / DoD

- [x] RED unit actual safety functions/CLI: reject wrong modes, extra args, dev/foreign DB contexts, preflight collisions/missing/error. Example `expect(() => selectPipelineSuite(["foundation","--runTestsByPath"])) .toThrow("AI_TEST_MODE_INVALID")`; script invalid input exits1 before psql/Jest.
- [x] Implement smallest safe helpers/main; env overwrite DATABASE_URL/DB_HOST/PORT/USERNAME/PASSWORD/TEMP_NAME/DB_DATABASE and test mode; pass node --check + focused units.
- [x] Add integration config/suite. Before framework runner, `assertPipelineEnvironment(process.env,userInfo().username)`. Tests resolve config.databaseUrl→expected DB, core catalogs/regions/inventory empty; create/get minimal region via service then query.graph validates same service persistence. No catalog seed or publishable key.
- [x] Run `rtk corepack pnpm run ai:test:pipeline -- foundation` on fresh local test DB; save log/DB name/suite result. Invalid CLI/preflight paths must exit1 without unsafe reset. Read-only dev counts0 separately.
- [x] Full unit/lint/tsc + helper syntax, no build needed for test-only runner. Save evidence source hashes/logs; update session roadmap/progress/README/checkpoint rule; report and wait for user before S2.

## Next batch — awaits human continuation

P04-T1-S2: tra official2.19 pricing/catalog/inventory API source/docs; plan MedusaCatalog/Commerce filters/query/quotes, exact unit conversion based on actual2.19 behavior; fixtures minimal3–5products in dedicated test DB, allowed `adapters` suite only after available. Tests published/channel/region/currency/multiple variants/null price/inventory/quantity/budget. No live key, UI or dev seed required. AG-01 engineering/live tracked separately; S1 harness alone does not complete Product.

## Kết quả đợt S1

07/10/2026:203unit +4Medusa/PostgreSQL foundation tests pass; lint/typecheck/syntax pass, dev7counts0, DB test/template đã dọn. [Evidence](../../evidence/2026-10-07-P04-T1-S1.md), [nhật ký và prompt tiếp](../../implementation/sessions/2026-10-07-01-p04-t1-s1.md). S2 chờ xác nhận theo yêu cầu người dùng; không tick toàn P04-T1 hoặc AG-01 từ S1.
