#!/usr/bin/env bash
# Python pytest (TCP/DNS blocked by the suite) + ruff + mypy.
. "$(dirname "$0")/lib.sh"
mkdir -p .ci-out
cd apps/ai-service
rc=0
run pytest uv run --frozen pytest -q 2>&1 | tee ../../.ci-out/pytest.log || rc=1
[ "${PIPESTATUS[0]}" = 0 ] || rc=1
run ruff uv run --frozen ruff check . || rc=1
run mypy uv run --frozen mypy || rc=1
cd ../..
min=$(python3 -c "import json;print(json.load(open('scripts/ci/ledger.json'))['minimums']['pytest'])")
got=$(grep -Eo '[0-9]+ passed' .ci-out/pytest.log | tail -1 | cut -d' ' -f1)
if [ "${got:-0}" -ge "$min" ]; then echo "COUNT pytest passed: $got (min $min) ok"; else echo "COUNT pytest passed: ${got:-none} (min $min) FAIL"; rc=1; fi
exit "$rc"
