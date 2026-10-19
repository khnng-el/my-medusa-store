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

enable_pnpm() {
  corepack enable
  corepack prepare "pnpm@${PNPM_VERSION}" --activate
}
