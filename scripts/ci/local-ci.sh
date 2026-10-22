#!/usr/bin/env bash
# Local-CI reproduction: runs the same scripts/ci/*.sh the workflow runs, inside clean containers,
# from a snapshot tree. Usage: scripts/ci/local-ci.sh <snapshot-dir> <log-dir> <job...>
# Jobs: node (install + static + unit + docs, tests offline), python (install + checks offline), db.
# Every container carries label ci.owner=pl11-s1 and a run id so cleanup is exact.
set -uo pipefail
snap="${1:?snapshot dir}"; logs="${2:?log dir}"; shift 2
NODE_IMAGE="${NODE_IMAGE:-node:22-bookworm-slim@sha256:c3de60bf2f9dd0ac6370e6117950ff62d6e339527e7472301c9c78a017978392}"
PY_IMAGE="${PY_IMAGE:-python:3.12.14-slim-bookworm@sha256:392307d22300de8b5986851a12d9176dfc0fc073e65bf6523ebd7dcbeb23564e}"
PG_IMAGE="${PG_IMAGE:-postgres:17.6-alpine@sha256:ef257d85f76e48da1c64832459b59fcaba1a4dac97bf5d7450c77753542eee94}"
run_id="${CI_RUN_ID:-r$(date +%H%M%S)}"
mkdir -p "$logs"
overall=0

start() { # name image [extra docker args...]
  local name="pl11-${run_id}-$1" image="$2"; shift 2
  docker run -d --label ci.owner=pl11-s1 --label "ci.run=$run_id" --name "$name" -w /work "$@" "$image" sleep infinity >/dev/null
  docker cp "$snap/." "$name:/work"
  echo "$name"
}
sh_in() { docker exec -w /work "$1" bash -c "$2"; }
offline() { docker network disconnect bridge "$1"; }

record() { # label cmd...
  local label="$1"; shift
  "$@" > "$logs/$label.log" 2>&1
  local code=$?
  echo "JOB $label exit=$code" | tee -a "$logs/summary.txt"
  [ "$code" = 0 ] || overall=1
  return 0
}

job_node() {
  local c; c="$(start node "$NODE_IMAGE")"
  record node-install sh_in "$c" "scripts/ci/install.sh node"
  offline "$c"
  record node-offline-probe sh_in "$c" "! node -e \"require('node:dns').lookup('registry.npmjs.org',e=>process.exit(e?1:0))\" && echo no-network-confirmed"
  record node-static sh_in "$c" "scripts/ci/static.sh"
  record node-unit sh_in "$c" "scripts/ci/unit.sh"
  record node-docs sh_in "$c" "scripts/ci/docs.sh"
  docker exec -w /work "$c" bash -c 'node -v; corepack pnpm -v; shasum -a 256 pnpm-lock.yaml 2>/dev/null || sha256sum pnpm-lock.yaml' > "$logs/node-versions.txt" 2>&1
}

job_python() {
  local c; c="$(start python "$PY_IMAGE")"
  record python-install sh_in "$c" "scripts/ci/install.sh python"
  offline "$c"
  record python-offline-probe sh_in "$c" "! python3 -c \"import socket,sys; socket.create_connection(('pypi.org',443),3)\" 2>/dev/null && echo no-network-confirmed"
  record python-checks sh_in "$c" "scripts/ci/python.sh"
  docker exec -w /work "$c" bash -c 'python3 --version; sha256sum apps/ai-service/uv.lock' > "$logs/python-versions.txt" 2>&1
}

job_db() {
  local user="root"
  local pg="pl11-${run_id}-pg"
  docker run -d --label ci.owner=pl11-s1 --label "ci.run=$run_id" --name "$pg" \
    -e POSTGRES_USER="$user" -e POSTGRES_HOST_AUTH_METHOD=trust "$PG_IMAGE" >/dev/null
  for _ in $(seq 1 30); do docker exec "$pg" pg_isready -U "$user" >/dev/null 2>&1 && break; sleep 1; done
  local c; c="$(start db "$NODE_IMAGE" --network "container:$pg")"
  record db-tools sh_in "$c" "apt-get update -qq && apt-get install -y -qq postgresql-client >/dev/null && psql --version"
  record db-install sh_in "$c" "scripts/ci/install.sh node"
  record db-run sh_in "$c" "scripts/ci/db.sh"
  docker exec "$pg" psql -U "$user" -d postgres -At -c "SELECT count(*) FROM pg_database WHERE datname LIKE 'medusa_ai_test_p04_%'" > "$logs/db-leftover.txt" 2>&1
}

for j in "$@"; do "job_$j"; done
echo "OVERALL exit=$overall" | tee -a "$logs/summary.txt"
exit "$overall"
