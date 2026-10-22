#!/bin/sh
# Usage: ingest.sh <compose-project> <env-file> <policy-file> <sales-channel-id> [--apply]
# Runs the Python knowledge CLI in a one-off container that joins the backend's network namespace (loopback Qdrant forwarder),
# uses the stack's shared lock volume and the read-only E5 cache. Preview without --apply.
P="$1"; ENVF="$2"; POLICY="$3"; CH="$4"; APPLY="$5"
[ -n "$P" ] && [ -f "$ENVF" ] && [ -f "$POLICY" ] && [ -n "$CH" ] || { echo "usage: ingest.sh <project> <env> <policy> <channel> [--apply]"; exit 2; }
AI=$(grep '^PL10_AI_IMAGE=' "$ENVF" | cut -d= -f2); E5=$(grep '^PL10_E5_CACHE=' "$ENVF" | cut -d= -f2)
docker run --rm --user 10001 --network "container:$P-backend-1" -v "$POLICY:/policy/policy.json:ro" -v "$E5:/e5:ro" -v "${P}_locks:/locks" \
  -e AI_PYTHON_QDRANT_URL=http://127.0.0.1:6333 -e AI_PYTHON_QDRANT_COLLECTION=ai_py_knowledge_demo_staging \
  -e AI_PYTHON_KNOWLEDGE_LOCK_ROOT=/locks -e AI_PYTHON_E5_CACHE=/e5 --entrypoint python "${AI:-pl10s1/ai-service:staging}" \
  -m medusa_ai.knowledge.cli ingest --policy /policy/policy.json --channel "$CH" $APPLY
