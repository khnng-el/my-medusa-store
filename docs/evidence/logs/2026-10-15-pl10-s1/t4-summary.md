# PL10-S1 T4 receipt (15/10/2026)

Project namespace: pl10s1t41017 (compose project, labels ai.owner). State (env, policy file) outside repo in session scratchpad pl10s1-state, chmod 600/700.

- RED/GREEN: Python test_production readiness path (/internal/ai/v1/ready) and backend readiness.unit.spec (3 cases). Python 418 pass, ruff/mypy clean; backend 465 tests/39 suites, tsc clean, medusa lint "No lint issues" (an ERR_INVALID_ARG_TYPE stack prints before it; see lint.txt).
- New: apps/backend/src/lib/ai/readiness.ts, src/api/internal/ai/v1/ready/route.ts (DB probe, 2 s bound, no error leakage), Python readiness now probes it; infra/staging/ready.sh.
- Runtime: migrate --skip-scripts exit 0 after RED (DATABASE_URL needs ?sslmode=disable under NODE_ENV=production; two timeout logs kept). 146 tables, product count 0, no seed.
- Fault (readiness-fault.txt): Postgres down -> backend 503 and Python 503 (medusaHealth false), recovers on restart. Redis/Qdrant down -> container health unhealthy, app readiness unchanged.
- Gateway: /store routes proxied (401 unauth), /internal, /app, /admin 404, plain HTTP rejected 400.
- Gaps: Redis is unused by Medusa/Python until T5 (REDIS_URL ignored: Medusa reads redisUrl; "fake redis" log) and Qdrant only matters in vector mode, so their readiness is compose-healthcheck level only. Gateway /health is Medusa liveness (200 with DB down). Policy file is a placeholder scope. Python ready returns providerValidation not_probed. Medusa telemetry banner still printed.
- Disk: ~11 GiB free; build cache pruned again (cache created by this task only). Removed owned tags :t1/:t2.
- Stack left running for T5.
