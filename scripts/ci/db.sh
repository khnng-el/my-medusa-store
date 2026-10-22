#!/usr/bin/env bash
# DB job: Postgres-only pipeline modes (foundation, adapters, product, advisor, memory-cases) through the existing safe runner.
# Expects a dedicated Postgres at localhost:5432 whose role equals the OS user (trust auth, no password).
# Never touches a dev database: the runner creates and drops medusa_ai_test_p04_* itself.
. "$(dirname "$0")/lib.sh"
enable_pnpm
: "${CI_DB_MODES:=foundation adapters product advisor memory-cases}"
rc=0
cd apps/backend
for mode in $CI_DB_MODES; do
  run "db-${mode}" pnpm run ai:test:pipeline -- "$mode" || rc=1
done
exit "$rc"
