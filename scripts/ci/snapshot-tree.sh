#!/usr/bin/env bash
# Usage: scripts/ci/snapshot-tree.sh <out-dir>
# Copies tracked + untracked-not-ignored files (the tree a commit would contain) into <out-dir>,
# excluding dotenv files, caches and state, and writes <out-dir>.manifest (sha256 per file + tree hash).
set -euo pipefail
out="${1:?out dir}"
root="$(git rev-parse --show-toplevel)"
cd "$root"
[ ! -e "$out" ] || { echo "refusing existing $out" >&2; exit 1; }
mkdir -p "$out"
list="$(mktemp)"
git ls-files -co --exclude-standard -z \
  | tr '\0' '\n' \
  | grep -Ev '(^|/)\.env(\.[^/]*)?$|\.env\.template$|(^|/)(node_modules|\.next|\.medusa|\.venv|\.cache|\.ci-out|\.turbo|__pycache__)/' \
  > "$list" || true
# .env.template files are wanted: re-add them explicitly
git ls-files -co --exclude-standard | grep -E '\.env(\.[^/]*)?\.template$' >> "$list" || true
sort -u "$list" | while IFS= read -r f; do [ -f "$f" ] && printf '%s\n' "$f"; done > "$list.final"
tar -cf - -T "$list.final" | tar -xf - -C "$out"
( cd "$out" && xargs -I{} shasum -a 256 "{}" < "$list.final" | LC_ALL=C sort -k2 ) > "$out.manifest"
tree_hash="$(shasum -a 256 < "$out.manifest" | cut -d' ' -f1)"
echo "files=$(wc -l < "$list.final" | tr -d ' ') tree_sha256=$tree_hash"
rm -f "$list" "$list.final"
