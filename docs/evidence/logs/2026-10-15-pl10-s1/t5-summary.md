# PL10-S1 T5 receipt (15/10/2026)

Namespace pl10s1t41017 (stack kept running). New dependency: ioredis 5.11.1 (backend only; lockfile changed as a side effect).

- Code: lib/ai/public-turn/{shared-admission,client-ip,admission-gate}.ts; turn-http.ts (admitTurn + lease release on response close); session-http.ts + middlewares.ts (admitSessionCreation before body parsing). Env: AI_ADMISSION_MODE=local|redis (default local = unchanged dev behaviour), AI_ADMISSION_REDIS_URL, AI_TRUSTED_PROXIES. Compose: redis mode, internal network pinned to 10.250.10.0/24, gateway fixed at .250 (RED: .2 collided, "Address already in use").
- Limits (initial, not load-tested): turn 20/min per principal + 120/min global (same as local), active turns 2 per principal + 16 global, lease TTL 120 s; session creation 10/min per customer, 20/min per IP, 60/min global. Fixed-window, so bursts across a window edge are possible (known).
- Unit RED->GREEN: 13 cases (fail closed, opaque errors, ready-guard, IP trust, gate); backend 478 tests/40 suites, tsc, lint clean.
- Runtime RED: first suite run failed because enableOfflineQueue=false rejected commands issued before connect (shared-redis-suite-RED-offline-queue.txt); fixed with ReadyGuardedClient (bounded 500 ms wait, never queues).
- Runtime GREEN against staging Redis (shared-redis-suite.txt): two worker processes, 30 admits vs limit 20 -> exactly 20; all-or-nothing across rules; 10 acquires vs 4 slots across 2 processes -> exactly 4; lease frees by release and by TTL.
- Fail closed (fail-closed-probe.txt): Redis stopped -> AdmissionUnavailable in ~0.5 s; recovers after start. In the gate this maps to AiError configuration (HTTP 503) for turns and session creation.
- Gaps: HTTP-level admission (429/503 through the gateway) is not exercised because there is no publishable key/sales channel yet (fixture is T7); verified at module/gate level only. Reused TURN_RATE_LIMIT for quota and busy and configuration for unavailable to avoid changing the storefront code allowlist. Python-side active concurrency not added. Provider-level per-call limits unchanged.
