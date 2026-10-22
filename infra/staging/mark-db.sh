#!/bin/sh
# Usage: mark-db.sh <compose-project>. Marks the owned staging database so fixture tooling can prove its target.
P="$1"; [ -n "$P" ] || { echo "usage: mark-db.sh <project>"; exit 2; }
owner=$(docker inspect -f '{{index .Config.Labels "ai.owner"}}' "$P-postgres-1") || exit 1
[ "$owner" = "$P" ] || { echo "postgres container is not owned by $P"; exit 1; }
docker exec "$P-postgres-1" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -c "COMMENT ON DATABASE medusa_staging IS 'pl10:$P'"
