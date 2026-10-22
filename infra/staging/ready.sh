#!/bin/sh
# Usage: ready.sh <compose-project>. Prints per-dependency status; exit 0 only if all are ready.
P="$1"; PORT="${2:-8443}"; [ -n "$P" ] || { echo "usage: ready.sh <project> [gateway-port]"; exit 2; }
fail=0
for svc in postgres redis qdrant; do
  s=$(docker inspect -f '{{.State.Health.Status}}' "$P-$svc-1" 2>/dev/null || echo missing)
  echo "$svc health=$s"; [ "$s" = healthy ] || fail=1
done
b=$(docker exec "$P-backend-1" node -e "fetch('http://127.0.0.1:9000/internal/ai/v1/ready',{signal:AbortSignal.timeout(4000)}).then(async r=>console.log(r.status,await r.text())).catch(()=>console.log('000 unreachable'))" 2>/dev/null || echo "000 exec-failed")
echo "backend $b"; case "$b" in 200*) ;; *) fail=1;; esac
a=$(docker exec "$P-ai-service-1" python -c "
import urllib.request,urllib.error
try: r=urllib.request.urlopen('http://127.0.0.1:9100/readyz',timeout=4); print(r.status,r.read().decode())
except urllib.error.HTTPError as e: print(e.code,e.read().decode())
except Exception: print('000 unreachable')" 2>/dev/null || echo "000 exec-failed")
echo "ai-service $a"; case "$a" in 200*) ;; *) fail=1;; esac
g=$(curl -sk -o /dev/null -w '%{http_code}' --max-time 4 https://localhost:$PORT/health || true)
echo "gateway /health $g"; [ "$g" = 200 ] || fail=1
exit $fail
