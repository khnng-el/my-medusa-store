#!/bin/sh
# Sidecar supervisor: runs the given command and exits (so the restart policy re-joins the paired backend's
# network namespace) when the backend on loopback has been unreachable for ~10 s. A backend restart gives the
# backend container a new namespace and leaves this container attached to the stale one.
# Optional loopback forwarder: FORWARD="<listen-port>:<host>:<port>" (e.g. 6333:qdrant:6333).
fpid=""
if [ -n "$FORWARD" ]; then
  python /staging/tcp_forward.py "${FORWARD%%:*}" "$(echo "$FORWARD" | cut -d: -f2)" "$(echo "$FORWARD" | cut -d: -f3)" &
  fpid=$!
fi
"$@" &
pid=$!
trap 'kill $pid $fpid 2>/dev/null; wait $pid; exit 0' TERM INT
fails=0
while kill -0 "$pid" 2>/dev/null && { [ -z "$fpid" ] || kill -0 "$fpid" 2>/dev/null; }; do
  if python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:9000/health', timeout=2)" 2>/dev/null; then
    fails=0
  else
    fails=$((fails + 1))
  fi
  if [ "$fails" -ge 5 ]; then
    echo "paired backend unreachable; exiting so the sidecar can re-attach" >&2
    kill "$pid" $fpid 2>/dev/null
    exit 1
  fi
  sleep 2
done
wait "$pid"
