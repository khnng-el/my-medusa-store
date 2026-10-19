# PL10-S1 T0-T2 receipt (15/10/2026)

- T0: baseline preflight in t0/preflight.txt. Disk 12 GiB at start (gate >= 10 GiB marginal), no containers running, 8 GB RAM.
- T1: apps/ai-service/Dockerfile, image pl10s1/ai-service:t1 (138 MB, uid 10001, no .env, /healthz 200, /readyz 503 without config = fail closed).
- T2: apps/backend/Dockerfile + root .dockerignore, image pl10s1/backend:t2 (292 MB, uid 10002, no .env, framework loads). RED: first build failed because .dockerignore excluded apps/storefront/package.json (build-red-storefront-ignore.log).
- Gaps: pnpm skipped build scripts (onnxruntime-node, sharp, esbuild) in prod install; backend src does not import them directly, so runtime impact unverified. Medusa telemetry banner: set MEDUSA_DISABLE_TELEMETRY=true in compose. Backend runtime start with a real DB not yet tested (T3/T4).
- Disk after builds: 4.6 GiB free (Docker build cache 7.5 GB). Below the 10 GiB gate: need cleanup approval before T3 runtime.
- Owned resources created: images pl10s1/ai-service:t1, pl10s1/backend:t2, plus pulled bases python:3.12.14-slim-bookworm and node:22-bookworm-slim, build cache.
