#!/usr/bin/env bash
# Reproducible install: frozen lockfiles only. Needs network; run before the offline test steps.
. "$(dirname "$0")/lib.sh"
case "${1:-node}" in
  node)
    enable_pnpm
    run pnpm-install pnpm install --frozen-lockfile
    node -v; pnpm -v
    ;;
  python)
    run uv-install python3 -m pip install --no-cache-dir "uv==${UV_VERSION}"
    cd apps/ai-service
    run uv-sync uv sync --frozen
    python3 --version; uv --version
    ;;
  *) echo "usage: install.sh node|python" >&2; exit 2 ;;
esac
