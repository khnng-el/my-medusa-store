#!/usr/bin/env bash
# Unit tests without DB/network/provider. Asserts minimum test counts from ledger.json.
. "$(dirname "$0")/lib.sh"
enable_pnpm
mkdir -p .ci-out
rc=0
( cd apps/backend && run backend-unit pnpm run test:unit 2>&1 | tee ../../.ci-out/backend-unit.log; exit "${PIPESTATUS[0]}" ) || rc=1
( cd apps/storefront && run storefront-unit pnpm run ai:test:unit 2>&1 | tee ../../.ci-out/storefront-unit.log; exit "${PIPESTATUS[0]}" ) || rc=1
node scripts/ci/assert-counts.mjs unit .ci-out || rc=1
run review-smoke scripts/ci/review-smoke.sh || rc=1
run enable-pnpm-retry scripts/ci/test-enable-pnpm.sh || rc=1
exit "$rc"
