#!/usr/bin/env bash
# One-command real-catalog demo: prepare data, start Postgres + Qdrant (Docker), migrate, import, index.
# Usage: scripts/catalog/setup.sh [--limit 600]    Teardown: scripts/catalog/setup.sh --down   (deletes the demo volumes)
# Uses the owned throwaway namespace "catalogdemo1" only; never touches the dev database. No LLM calls.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export CATALOG_OWNER="${CATALOG_OWNER:-catalogdemo1}"
export CATALOG_PG_PASSWORD="${CATALOG_PG_PASSWORD:-catalogdemo-local}"
COMPOSE=(docker compose -f "$ROOT/infra/catalog/compose.yaml")
if [ "${1:-}" = "--down" ]; then "${COMPOSE[@]}" down -v; exit 0; fi
# Dataset: fpi (Fashion Product Images, default: model-worn adult apparel, source taxonomy, real sizes) or amazon (Amazon Fashion 2023).
DATASET="${CATALOG_DATASET:-fpi}"
if [ "$DATASET" = "fpi" ]; then
  DATA_DIR="$ROOT/data/catalog/fpi"; SUBSET="$DATA_DIR/subset.jsonl"; LIMIT=240  # informational: per-type quotas decide the size
  PREPARE=(python3 -I "$ROOT/scripts/catalog/prepare_fashion_product_images.py")
else
  DATA_DIR="$ROOT/data/catalog"; SUBSET="$DATA_DIR/amazon-fashion-subset.jsonl"; LIMIT=600
  PREPARE=(python3 -I "$ROOT/scripts/catalog/prepare_amazon_fashion.py")
fi
[ "${1:-}" = "--limit" ] && LIMIT="${2:?limit}"

echo "[1/5] prepare catalog data"
"${PREPARE[@]}" --limit "$LIMIT" > /dev/null
echo "[2/5] start Postgres and Qdrant"
"${COMPOSE[@]}" up -d
until [ "$(docker inspect -f '{{.State.Health.Status}}' "$CATALOG_OWNER-postgres-1")" = healthy ]; do sleep 2; done
docker exec "$CATALOG_OWNER-postgres-1" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q -c "COMMENT ON DATABASE medusa_catalog_demo IS 'catalog-demo:$CATALOG_OWNER'"
cd "$ROOT/apps/backend"
export DATABASE_URL="postgres://postgres:$CATALOG_PG_PASSWORD@127.0.0.1:55432/medusa_catalog_demo?sslmode=disable" MEDUSA_DISABLE_TELEMETRY=true
export CATALOG_FILE="$SUBSET"
# Vietnamese text is used when scripts translate it first (pnpm run catalog:translate); otherwise English.
export CATALOG_TRANSLATIONS="$DATA_DIR/translations-vi.jsonl"
echo "[3/5] migrate"
npx medusa db:migrate > "$ROOT/data/catalog/migrate.log" 2>&1
echo "[4/5] import into Medusa"
npx medusa exec ./src/scripts/catalog-import.ts > "$ROOT/data/catalog/import.log" 2>&1
# The ids (including the publishable key) stay in a private file under the ignored data directory.
grep '^{"salesChannelId"' "$ROOT/data/catalog/import.log" > "$ROOT/data/catalog/ids.json"; chmod 600 "$ROOT/data/catalog/ids.json"
echo "[5/5] index into Qdrant (local E5 model)"
pnpm run -s catalog:rag -- index --file "$CATALOG_FILE" --translations "$CATALOG_TRANSLATIONS"
echo "done: ids in data/catalog/ids.json (private); try: pnpm run catalog:rag -- search \"wallet small leather\" --category túi"
