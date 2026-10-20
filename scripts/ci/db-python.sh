#!/usr/bin/env bash
# DB + Python job: pipeline suites that start the real Python (uvicorn) service against a Medusa app and a fresh
# PostgreSQL test database, with loopback provider doubles. No Docker, Qdrant, browser or model download.
# Expects a dedicated Postgres at localhost:5432 (role = OS user, trust auth) and apps/ai-service/.venv (uv sync --frozen).
. "$(dirname "$0")/lib.sh"
enable_pnpm
: "${CI_DB_PYTHON_MODES:=python-bridge python-policy python-memory turn-reservation public-turn python-checkpoint python-memory-runtime turn-reservation-runtime memory-python python-b2 python-b2-native}"
[ -x apps/ai-service/.venv/bin/python ] || { echo "missing apps/ai-service/.venv (run scripts/ci/install.sh python)"; exit 1; }
# The specs only accept evidence directories under a known docs/evidence/logs phase; this one lives in the job workspace only.
export AI_PYTHON_TEST_EVIDENCE_DIR="$PWD/docs/evidence/logs/2026-10-13-pl09-s1/ci"
mkdir -p "$AI_PYTHON_TEST_EVIDENCE_DIR"
rc=0
cd apps/backend
for mode in $CI_DB_PYTHON_MODES; do
  run "db-python-${mode}" pnpm run ai:test:pipeline -- "$mode" || rc=1
done
exit "$rc"
