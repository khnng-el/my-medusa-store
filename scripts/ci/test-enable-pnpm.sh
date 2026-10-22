#!/usr/bin/env bash
# Tests the retry logic of enable_pnpm with a stub corepack (no network, no real pnpm install).
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/bin"
cat > "$tmp/bin/corepack" <<'STUB'
#!/usr/bin/env bash
# `corepack enable` always works; `corepack prepare` fails the first $STUB_FAILS times, counting in $STUB_COUNT.
if [ "$1" = "prepare" ]; then
  n=$(( $(cat "$STUB_COUNT" 2>/dev/null || echo 0) + 1 )); echo "$n" > "$STUB_COUNT"
  [ "$n" -le "$STUB_FAILS" ] && { echo "Internal Error: Server answered with HTTP 503" >&2; exit 1; }
fi
exit 0
STUB
chmod +x "$tmp/bin/corepack"
export PATH="$tmp/bin:$PATH" CI_RETRY_SLEEP_UNIT=0 STUB_COUNT="$tmp/count"
rc=0
check() { # label expected_exit expected_attempts fails
  rm -f "$STUB_COUNT"; export STUB_FAILS="$4"
  ( . "$here/lib.sh"; enable_pnpm ) >/dev/null 2>&1; code=$?
  got=$(cat "$STUB_COUNT" 2>/dev/null || echo 0)
  if [ "$code" = "$2" ] && [ "$got" = "$3" ]; then echo "ok   $1 (exit=$code attempts=$got)"; else echo "FAIL $1 (exit=$code attempts=$got, expected exit=$2 attempts=$3)"; rc=1; fi
}
check "succeeds first time" 0 1 0
check "recovers after two 503s" 0 3 2
check "recovers on the last attempt" 0 5 4
check "gives up after five attempts" 1 5 99
exit "$rc"
