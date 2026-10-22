#!/bin/sh
# Usage: build-candidate.sh <additive|breaking> <image-tag> <tmp-dir>
# Rehearsal only: builds the backend from a TEMPORARY COPY of the working tree plus one synthetic migration. Nothing is written
# to the repository. The synthetic migrations are labelled and are not product changes.
VARIANT="$1"; TAG="$2"; TMP="$3"
[ -n "$VARIANT" ] && [ -n "$TAG" ] && [ -n "$TMP" ] || { echo "usage: build-candidate.sh <additive|breaking> <tag> <tmp-dir>"; exit 2; }
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
rm -rf "$TMP"; mkdir -p "$TMP/apps/storefront" "$TMP/apps"
cp "$ROOT/package.json" "$ROOT/pnpm-lock.yaml" "$ROOT/pnpm-workspace.yaml" "$ROOT/.npmrc" "$ROOT/.dockerignore" "$TMP/"
cp "$ROOT/apps/storefront/package.json" "$TMP/apps/storefront/"
rsync -a --exclude node_modules --exclude .medusa --exclude .cache --exclude .env --exclude '.env.*' "$ROOT/apps/backend" "$TMP/apps/"
DIR="$TMP/apps/backend/src/modules/ai-conversation/migrations"
case "$VARIANT" in
  additive) NAME=Migration20261020000001; SQL='alter table if exists "ai_conversation" add column if not exists "rehearsal_note" text null;'; DOWN='alter table if exists "ai_conversation" drop column if exists "rehearsal_note";' ;;
  breaking) NAME=Migration20261020000002; SQL='alter table if exists "ai_conversation" rename column "state" to "state_legacy";'; DOWN='alter table if exists "ai_conversation" rename column "state_legacy" to "state";' ;;
  *) echo "unknown variant"; exit 2 ;;
esac
cat > "$DIR/$NAME.ts" <<TS
import { Migration } from "@medusajs/framework/mikro-orm/migrations";

// REHEARSAL ONLY (PL10-S2): synthetic $VARIANT migration in a temporary copy; never part of the repository.
export class $NAME extends Migration {
  override async up(): Promise<void> {
    this.addSql(\`$SQL\`);
  }

  override async down(): Promise<void> {
    this.addSql(\`$DOWN\`);
  }
}
TS
docker build -f "$TMP/apps/backend/Dockerfile" -t "$TAG" "$TMP" > "$TMP/build.log" 2>&1; rc=$?
echo "build exit=$rc migration=$NAME"; [ $rc -eq 0 ] || tail -5 "$TMP/build.log"
exit $rc
