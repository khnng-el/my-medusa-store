#!/usr/bin/env bash
# Ask the agent about the real catalog: scripts/catalog/ask.sh "<question>" [B0|B1|B2]. Needs scripts/catalog/setup.sh first.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export CATALOG_OWNER="${CATALOG_OWNER:-catalogdemo1}" MEDUSA_DISABLE_TELEMETRY=true
export DATABASE_URL="postgres://postgres:${CATALOG_PG_PASSWORD:-catalogdemo-local}@127.0.0.1:55432/medusa_catalog_demo?sslmode=disable"
cd "$ROOT/apps/backend"
npx medusa exec ./src/scripts/catalog-ask.ts "$@" 2>&1 | grep -v -E "^\s*$|info|warn" || true
