#!/usr/bin/env bash
# Smoke test of the review CLI on a committed offline run with SYNTHETIC annotations in a temp dir.
# Nothing is written under ai-evals/. Checks exit codes and that raw run files are unchanged.
. "$(dirname "$0")/lib.sh"
enable_pnpm
run_id="p03-b0-offline-20261006040632529"
raw="ai-evals/runs/$run_id"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
before="$(cat "$raw/records.jsonl" "$raw/manifest.json" | node -e "process.stdin.pipe(require('crypto').createHash('sha256').setEncoding('hex')).on('data',d=>console.log(d))")"
node -e "
const fs=require('fs'),c=require('crypto');
const m=require('./$raw/manifest.json');const rawText=fs.readFileSync('$raw/records.jsonl','utf8');
const base={schemaVersion:'review-record-v1',reviewId:'syn-001',runId:m.runId,caseId:'dev-001',configurationId:m.configurationId,
versions:{promptVersion:m.promptVersion,retrievalVersion:m.retrieval.version,model:m.model},
rawRecordsSha256:c.createHash('sha256').update(rawText).digest('hex'),caseSetSha256:m.hashes.dev,verdict:'reject',reasons:['advice-helpfulness'],
expectedBehavior:'SYNTHETIC annotation',observedBehavior:'SYNTHETIC annotation, not a real review',reviewerRole:'human',reviewerId:'synthetic-tester',reviewedAt:'2026-10-20T09:00:00.000Z'};
fs.writeFileSync('$tmp/good.jsonl',JSON.stringify(base)+'\n');
fs.writeFileSync('$tmp/bad.jsonl',JSON.stringify({...base,verdict:'maybe'})+'\n');"
cd apps/backend
cli() { node_modules/.bin/ts-node --project tsconfig.json --transpile-only ../../ai-evals/scripts/review.ts "$@"; }
rc=0
cli validate "$run_id" --reviews-file "$tmp/good.jsonl" >/dev/null || { echo "FAIL good validate"; rc=1; }
cli join "$run_id" --reviews-file "$tmp/good.jsonl" >/dev/null || { echo "FAIL good join"; rc=1; }
cli audit-sample "$run_id" --seed ci-smoke >/dev/null || { echo "FAIL audit-sample"; rc=1; }
if cli validate "$run_id" --reviews-file "$tmp/bad.jsonl" >/dev/null 2>&1; then echo "FAIL bad review not blocked"; rc=1; else echo "bad review blocked (ok)"; fi
# Evaluation protocol: the protocol is frozen (22/10/2026); check must pass and re-freezing must be refused without changing the file.
cli_protocol() { node_modules/.bin/ts-node --project tsconfig.json --transpile-only ../../ai-evals/scripts/protocol.ts "$@"; }
cli_protocol check >/dev/null || { echo "FAIL protocol check"; rc=1; }
frozen_file=../../ai-evals/manifests/protocol/evaluation-protocol-v1.frozen.json
[ -e "$frozen_file" ] || { echo "FAIL frozen file missing"; rc=1; }
file_sha() { node -e "process.stdout.write(require('crypto').createHash('sha256').update(require('fs').readFileSync(process.argv[1])).digest('hex'))" "$1"; }
frozen_before="$(file_sha "$frozen_file")"
if cli_protocol freeze --write >/dev/null 2>&1; then echo "FAIL re-freeze not refused"; rc=1; else echo "re-freeze refused (ok)"; fi
[ "$frozen_before" = "$(file_sha "$frozen_file")" ] || { echo "FAIL frozen file changed"; rc=1; }
cli_memory() { node_modules/.bin/ts-node --project tsconfig.json --transpile-only ../../ai-evals/scripts/memory-cases.ts "$@"; }
cli_memory >/dev/null || { echo "FAIL memory cases validation"; rc=1; }
node_modules/.bin/ts-node --project tsconfig.json --transpile-only ../../ai-evals/scripts/pilot-summary.ts -- --latest 5 >/dev/null || { echo "FAIL pilot summary"; rc=1; }
cd ../..
after="$(cat "$raw/records.jsonl" "$raw/manifest.json" | node -e "process.stdin.pipe(require('crypto').createHash('sha256').setEncoding('hex')).on('data',d=>console.log(d))")"
[ "$before" = "$after" ] && echo "raw run files unchanged (ok)" || { echo "FAIL raw run files changed"; rc=1; }
exit "$rc"
