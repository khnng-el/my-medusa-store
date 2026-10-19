#!/usr/bin/env bash
# Negative checks: each gate must block. Works only on copies of a snapshot, never the real repo.
# Usage: scripts/ci/negative-checks.sh <snapshot-dir> <work-dir>
set -uo pipefail
snap="${1:?snapshot}"; work="${2:?work dir}"
NODE_IMAGE="${NODE_IMAGE:-node:22-bookworm-slim@sha256:c3de60bf2f9dd0ac6370e6117950ff62d6e339527e7472301c9c78a017978392}"
fail=0
expect_block() { # label cmd...
  local label="$1"; shift
  if "$@" >"$work/$label.log" 2>&1; then echo "NEG $label: NOT BLOCKED (FAIL)"; fail=1; else echo "NEG $label: blocked (ok)"; fi
}
mkdir -p "$work"

# 1. fake secrets (assembled at runtime so no literal lives in the repo)
rm -rf "$work/s1"; cp -R "$snap" "$work/s1"
printf '%s%s\n' "sk-ant-" "$(printf 'A%.0s' $(seq 1 40))" > "$work/s1/docs/fake-secret.txt"
expect_block fake-secret-shape bash -c "cd '$work/s1' && node scripts/ci/scan-secrets.mjs"
rm -rf "$work/s1"; cp -R "$snap" "$work/s1"
echo "ANTHROPIC_API_KEY=placeholder" > "$work/s1/apps/backend/.env"
expect_block dotenv-in-tree bash -c "cd '$work/s1' && node scripts/ci/scan-secrets.mjs"
rm -rf "$work/s1"; cp -R "$snap" "$work/s1"
echo "[broken](./does-not-exist.md)" >> "$work/s1/docs/README.md"
expect_block broken-docs-link bash -c "cd '$work/s1' && node scripts/ci/check-docs-links.mjs"
rm -rf "$work/s1"

# 2. lockfile drift: add a dependency to package.json without updating pnpm-lock.yaml
rm -rf "$work/s2"; cp -R "$snap" "$work/s2"
( cd "$work/s2" && node -e "
const fs=require('fs');const p='apps/backend/package.json';const j=JSON.parse(fs.readFileSync(p));
j.dependencies['left-pad']='1.3.0';fs.writeFileSync(p,JSON.stringify(j,null,2))" )
c="pl11-neg-lock-$$"
docker run -d --label ci.owner=pl11-s1 --name "$c" -w /work "$NODE_IMAGE" sleep infinity >/dev/null
docker cp "$work/s2/." "$c:/work"
expect_block lockfile-drift docker exec -w /work "$c" bash -c "scripts/ci/install.sh node"
# 3. probe sanity: with the network attached the DNS probe must succeed, so the offline probe is meaningful
if docker exec "$c" node -e "require('node:dns').lookup('registry.npmjs.org',e=>process.exit(e?1:0))"; then echo "NEG probe-sanity(network on): lookup works (ok)"; else echo "NEG probe-sanity: lookup failed with network on (FAIL)"; fail=1; fi
docker network disconnect bridge "$c"
expect_block lookup-when-offline docker exec "$c" node -e "require('node:dns').lookup('registry.npmjs.org',e=>process.exit(e?1:0));setTimeout(()=>process.exit(0),8000)"
docker rm -f "$c" >/dev/null; rm -rf "$work/s2"

# 4. safe runner rejects foreign/unsafe DB targets
cd "$snap/apps/backend"
expect_block runner-rejects-dev-db node -e "
const s=require('./integration-tests/ai-pipeline-safety.cjs');const u='root';
const env=s.createPipelineEnvironment('medusa_ai_test_p04_20261019000000_abcdef12',u,{});
env.DB_DATABASE='medusa-store';env.DB_NAME='medusa-store';env.DATABASE_URL='postgres://root@localhost:5432/medusa-store';
s.assertPipelineEnvironment(env,u)"
expect_block runner-rejects-remote-host node -e "
const s=require('./integration-tests/ai-pipeline-safety.cjs');const u='root';
const env=s.createPipelineEnvironment('medusa_ai_test_p04_20261019000000_abcdef12',u,{});
env.DB_HOST='db.example.internal';s.assertPipelineEnvironment(env,u)"
expect_block runner-rejects-existing-db node -e "
const s=require('./integration-tests/ai-pipeline-safety.cjs');s.assertFreshDatabase({status:0,stdout:'1\n'})"
expect_block runner-rejects-unknown-mode node -e "
const s=require('./integration-tests/ai-pipeline-safety.cjs');s.selectPipelineSuite(['--','drop-everything'])"
echo "NEGATIVE OVERALL fail=$fail"
exit "$fail"
