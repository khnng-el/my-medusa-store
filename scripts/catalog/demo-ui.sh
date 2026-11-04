#!/usr/bin/env bash
# Chat UI over the real catalog: Python AI service (gateway, B2) + Medusa (demo database, RAG catalog) + storefront.
#   scripts/catalog/demo-ui.sh up | down | status       (needs scripts/catalog/setup.sh first)
# State (fresh tokens, cookie key, policy file, logs, pids) lives in data/catalog/demo-ui/ (git-ignored). Model calls happen
# only when someone chats, and each one is counted in the shared ledger against the cap in apps/backend/.env.gateway.
# AI_TELEMETRY_MODE=metadata with AI_LANGFUSE_URL/PUBLIC_KEY/SECRET_KEY in the environment (see apps/ai-service/scripts/langfuse_local.py
# run) sends sanitised span metadata to a local Langfuse; unset, telemetry stays off.
# CATALOG_NO_MODEL=1 caps the service at the calls already in the ledger, so it runs rules-only: any turn that needs the
# model fails instead of spending a call (a fast-path check or a rehearsal). It never raises the cap.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STATE="$ROOT/data/catalog/demo-ui"
cmd="${1:-status}"

# nohup/npx/uv start children that hold the ports, so stop each whole process tree, then any listener still on our ports
# whose command line belongs to this repository.
kill_tree() { local c; for c in $(pgrep -P "$1" 2>/dev/null); do kill_tree "$c"; done; kill "$1" 2>/dev/null || true; }
stop() {
  if [ -f "$STATE/pids" ]; then while read -r pid; do kill_tree "$pid"; done < "$STATE/pids"; rm -f "$STATE/pids"; fi
  local port pid
  for port in 9100 9000 8000; do
    for pid in $(lsof -t -nP -iTCP:"$port" -sTCP:LISTEN 2>/dev/null); do
      case "$(ps -o command= -p "$pid")" in *"$ROOT"*|next-server*) kill "$pid" 2>/dev/null || true ;; esac
    done
  done
}
# Dev servers left from earlier runs whose parent was lost (medusa develop restarts its server after a code change and
# takes the port back with stale tokens). Everything this script starts carries CATALOG_DEMO_UI=<repo>; Medusa servers on
# the demo database are matched too (also from runs before the tag). The owner's own dev servers match neither.
stray() {
  local pid top parent
  for pid in $(pgrep -f "node|python|npm|uv" 2>/dev/null); do
    ps eww -p "$pid" 2>/dev/null | grep -qF -e "CATALOG_DEMO_UI=$ROOT" -e "@127.0.0.1:55432/medusa_catalog_demo" || continue
    top=$pid
    while parent=$(ps -o ppid= -p "$top" 2>/dev/null | tr -d ' ') && [ -n "$parent" ] && [ "$parent" != 1 ] &&
      ps -o command= -p "$parent" | grep -qE "npm exec|medusa|next|uv run|uvicorn"; do top=$parent; done
    kill_tree "$top"
  done
}
if [ "$cmd" = "down" ]; then stop; stray; echo "stopped"; exit 0; fi
if [ "$cmd" = "status" ]; then
  for u in http://127.0.0.1:9100/readyz http://127.0.0.1:9000/health http://127.0.0.1:8000/us/assistant; do
    printf '%-40s %s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$u" || echo down)"
  done; exit 0
fi
[ "$cmd" = "up" ] || { echo "usage: demo-ui.sh up|down|status"; exit 2; }
[ -f "$ROOT/data/catalog/ids.json" ] || { echo "run scripts/catalog/setup.sh first"; exit 1; }
stop; stray; mkdir -p "$STATE/logs"; chmod 700 "$STATE"

# Fresh secrets for this run only; never printed.
python3 -I - "$STATE" "$ROOT" <<'PY'
import json, secrets, sys
from pathlib import Path
state, root = Path(sys.argv[1]), Path(sys.argv[2])
ids = json.loads((root / "data/catalog/ids.json").read_text())
passages = json.loads((root / "apps/backend/src/lib/ai/fixtures/policies.json").read_text())["passages"]
policy = {"version": "policy-snapshot-v1", "scopes": [{"salesChannelId": ids["salesChannelId"], "locale": "vi", "documents": [
    {"sourceId": p["sourceId"], "documentId": p["passageId"], "version": p["version"], "text": p["text"], "demo": True} for p in passages]}]}
(state / "policy.json").write_text(json.dumps(policy, ensure_ascii=False))
env = {"SERVICE": secrets.token_hex(32), "TOOL": secrets.token_hex(32), "COOKIE": secrets.token_hex(32),
       "CHANNEL": ids["salesChannelId"], "KEY": ids["publishableKey"]}
(state / "secrets.env").write_text("".join(f"DEMO_{k}={v}\n" for k, v in env.items()))
for f in ("policy.json", "secrets.env"):
    (state / f).chmod(0o600)
PY
set -a; . "$STATE/secrets.env"; . "$ROOT/apps/backend/.env.gateway"; set +a
if [ "${CATALOG_NO_MODEL:-0}" = "1" ]; then
  AI_GATEWAY_MAX_MODEL_CALLS="$(grep -c . "$ROOT/ai-evals/budget/gateway-ledger.jsonl" || true)"
  echo "CATALOG_NO_MODEL=1: model calls capped at the ledger ($AI_GATEWAY_MAX_MODEL_CALLS), rules-only"
fi
POLICY="$STATE/policy.json"
if [ "${CATALOG_DATASET:-fpi}" = "fpi" ]; then DATA_DIR="$ROOT/data/catalog/fpi"; SUBSET="$DATA_DIR/subset.jsonl"
else DATA_DIR="$ROOT/data/catalog"; SUBSET="$DATA_DIR/amazon-fashion-subset.jsonl"; fi
DB="postgres://postgres:${CATALOG_PG_PASSWORD:-catalogdemo-local}@127.0.0.1:55432/medusa_catalog_demo?sslmode=disable"

echo "[1/3] Python AI service on 127.0.0.1:9100 (gateway, B2, server tool selection: 1 model call per product turn)"
( cd "$ROOT/apps/ai-service" && env -i PATH="$PATH" HOME="$HOME" CATALOG_DEMO_UI="$ROOT" \
    AI_SERVICE_TOKEN="$DEMO_SERVICE" AI_MEDUSA_TOOL_TOKEN="$DEMO_TOOL" AI_MEDUSA_TOOL_URL=http://127.0.0.1:9000 \
    AI_PROVIDER=openai-compatible AI_GATEWAY_BASE_URL="$AI_GATEWAY_BASE_URL" AI_GATEWAY_API_KEY="$AI_GATEWAY_API_KEY" AI_MODEL="$AI_MODEL" \
    AI_GATEWAY_MAX_MODEL_CALLS="$AI_GATEWAY_MAX_MODEL_CALLS" AI_GATEWAY_LEDGER="$ROOT/ai-evals/budget/gateway-ledger.jsonl" \
    AI_PYTHON_RETRIEVAL_MODE=bm25 AI_POLICY_DOCUMENTS="$POLICY" AI_PYTHON_CONFIGURATION=B2 AI_PYTHON_TOOL_SELECTION=server \
    AI_TELEMETRY_MODE="${AI_TELEMETRY_MODE:-off}" AI_LANGFUSE_URL="${AI_LANGFUSE_URL:-}" \
    AI_LANGFUSE_PUBLIC_KEY="${AI_LANGFUSE_PUBLIC_KEY:-}" AI_LANGFUSE_SECRET_KEY="${AI_LANGFUSE_SECRET_KEY:-}" \
    nohup uv run --frozen uvicorn medusa_ai.production:create_production_app --factory --host 127.0.0.1 --port 9100 --no-access-log \
    > "$STATE/logs/python.log" 2>&1 & echo $! >> "$STATE/pids" )

echo "[2/3] Medusa on 127.0.0.1:9000 (demo database, RAG catalog)"
( cd "$ROOT/apps/backend" && env CATALOG_DEMO_UI="$ROOT" DATABASE_URL="$DB" MEDUSA_DISABLE_TELEMETRY=true \
    STORE_CORS=http://localhost:8000 AUTH_CORS=http://localhost:8000,http://localhost:9000 ADMIN_CORS=http://localhost:9000 \
    AI_PYTHON_URL=http://127.0.0.1:9100 AI_SERVICE_TOKEN="$DEMO_SERVICE" AI_MEDUSA_TOOL_TOKEN="$DEMO_TOOL" \
    AI_POLICY_DOCUMENTS="$POLICY" AI_PYTHON_RETRIEVAL_MODE=bm25 AI_PYTHON_CHECKPOINT_MODE=off AI_PYTHON_MEMORY_MODE=off \
    AI_TELEMETRY_MODE="${AI_TELEMETRY_MODE:-off}" AI_LANGFUSE_URL="${AI_LANGFUSE_URL:-}" \
    AI_LANGFUSE_PUBLIC_KEY="${AI_LANGFUSE_PUBLIC_KEY:-}" AI_LANGFUSE_SECRET_KEY="${AI_LANGFUSE_SECRET_KEY:-}" \
    AI_RUNTIME_CONFIGURATION=B2 AI_CATALOG_RAG=on AI_CATALOG_FILE="$SUBSET" \
    AI_CATALOG_TRANSLATIONS="$DATA_DIR/translations-vi.jsonl" AI_CATALOG_QDRANT_URL=http://127.0.0.1:56333 \
    AI_GATEWAY_API_KEY= DEEPSEEK_API_KEY= \
    nohup npx medusa develop > "$STATE/logs/medusa.log" 2>&1 & echo $! >> "$STATE/pids" )

echo "[3/3] Storefront on http://localhost:8000/us/assistant"
# The storefront keeps Medusa responses in Next's fetch cache across restarts (force-cache, no revalidation). The catalog
# scripts change data between runs (checkout setup, traits), so a stale entry such as "no payment providers" would
# outlive the fix; start from an empty cache.
rm -rf "$ROOT/apps/storefront/.next/cache/fetch-cache"
( cd "$ROOT/apps/storefront" && env CATALOG_DEMO_UI="$ROOT" NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY="$DEMO_KEY" NEXT_PUBLIC_MEDUSA_BACKEND_URL=http://localhost:9000 \
    NEXT_PUBLIC_DEFAULT_REGION=us NEXT_PUBLIC_BASE_URL=http://localhost:8000 AI_UI_ORIGIN=http://localhost:8000 \
    AI_UI_BACKEND_URL=http://localhost:9000 AI_UI_SALES_CHANNEL_ID="$DEMO_CHANNEL" AI_UI_COOKIE_KEY="$DEMO_COOKIE" \
    nohup npx next dev -p 8000 > "$STATE/logs/storefront.log" 2>&1 & echo $! >> "$STATE/pids" )
echo "started; check with: scripts/catalog/demo-ui.sh status (Medusa and Next need about a minute); logs in data/catalog/demo-ui/logs"
