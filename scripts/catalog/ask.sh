#!/usr/bin/env bash
# Ask the agent about the real catalog: scripts/catalog/ask.sh "<question>" [B0|B1|B2]. Needs scripts/catalog/setup.sh first.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export CATALOG_OWNER="${CATALOG_OWNER:-catalogdemo1}" MEDUSA_DISABLE_TELEMETRY=true
export DATABASE_URL="postgres://postgres:${CATALOG_PG_PASSWORD:-catalogdemo-local}@127.0.0.1:55432/medusa_catalog_demo?sslmode=disable"
if [ "${CATALOG_DATASET:-fpi}" = "fpi" ]; then export CATALOG_FILE="$ROOT/data/catalog/fpi/subset.jsonl" CATALOG_TRANSLATIONS="$ROOT/data/catalog/fpi/translations-vi.jsonl"
else export CATALOG_FILE="$ROOT/data/catalog/amazon-fashion-subset.jsonl" CATALOG_TRANSLATIONS="$ROOT/data/catalog/translations-vi.jsonl"; fi
cd "$ROOT/apps/backend"
npx medusa exec ./src/scripts/catalog-ask.ts "$@" 2>&1 | grep -v -E "^\s*$|info|warn" || true
