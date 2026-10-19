#!/usr/bin/env bash
# Docs relative links + credential-shape scan. Pure node, offline.
. "$(dirname "$0")/lib.sh"
rc=0
run docs-links node scripts/ci/check-docs-links.mjs || rc=1
run secret-scan node scripts/ci/scan-secrets.mjs || rc=1
exit "$rc"
