# Shared by scripts/ci/*.sh. Source from the repo root; never reads .env files.
set -euo pipefail
export CI=1
export NEXT_TELEMETRY_DISABLED=1
export PNPM_VERSION="10.11.1"
export UV_VERSION="0.12.5"
unset DATABASE_URL REDIS_URL QDRANT_URL ANTHROPIC_API_KEY OPENAI_API_KEY || true

run() {
  local name="$1"; shift
  local start; start=$(date +%s)
  echo "::group::${name}"
  set +e
  "$@"
  local code=$?
  set -e
  echo "::endgroup::"
  echo "STEP name=${name} exit=${code} secs=$(( $(date +%s) - start ))"
  return "$code"
}

# corepack downloads pnpm from registry.npmjs.org, which returned transient HTTP 503 on hosted runners (22/10/2026).
# Retry with a linear backoff (15s, 30s, 45s, 60s by default) before failing; the delay unit is overridable for tests.
enable_pnpm() {
  corepack enable
  local attempt max=5
  for attempt in $(seq 1 "$max"); do
    if corepack prepare "pnpm@${PNPM_VERSION}" --activate; then return 0; fi
    [ "$attempt" = "$max" ] && break
    echo "corepack prepare failed (attempt ${attempt}/${max}); retrying" >&2
    sleep $(( attempt * ${CI_RETRY_SLEEP_UNIT:-15} ))
  done
  echo "corepack prepare failed after ${max} attempts" >&2
  return 1
}
