#!/bin/sh
# Usage: apply-fixture.sh <compose-project> <env-file> <output-json>. Runs the guarded demo fixture inside the backend image.
P="$1"; ENVF="$2"; OUT="$3"
[ -n "$P" ] && [ -f "$ENVF" ] && [ -n "$OUT" ] || { echo "usage: apply-fixture.sh <project> <env-file> <output-json>"; exit 2; }
HERE=$(cd "$(dirname "$0")" && pwd)
docker compose -p "$P" --env-file "$ENVF" -f "$HERE/compose.yaml" run --rm --no-deps backend \
  node_modules/.bin/medusa exec ./src/scripts/staging-fixture.js > "$OUT.raw" 2>"$OUT.err" || { echo "fixture failed (see $OUT.err)"; tail -5 "$OUT.err"; grep -o "\"message\":\"Error running script[^\"]*\"" "$OUT.raw"; exit 1; }
grep '^{"salesChannelId"' "$OUT.raw" > "$OUT" && chmod 600 "$OUT" && rm -f "$OUT.raw"
echo "fixture applied; details (including publishable key) in $OUT"
