#!/usr/bin/env python3
"""End-to-end HTTP admission/spoof checks through the staging gateway.
Usage: http-check.py <fixture.json> <compose-project> <env-file> [host:port]. Never prints the publishable key."""
import json, subprocess, sys, time, urllib.request, urllib.error, ssl, collections

fixture = json.load(open(sys.argv[1])); project = sys.argv[2]; envfile = sys.argv[3]
base = "https://" + (sys.argv[4] if len(sys.argv) > 4 else "localhost:8443")
ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
redis_pw = [l.split("=", 1)[1].strip() for l in open(envfile) if l.startswith("PL10_REDIS_PASSWORD=")][0]


def call(method, path, body=None, headers=None):
    h = {"x-publishable-api-key": fixture["publishableKey"], "content-type": "application/json", **(headers or {})}
    req = urllib.request.Request(base + path, data=json.dumps(body).encode() if body is not None else None, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=30) as r:
            return r.status, r.read(), r.headers
    except urllib.error.HTTPError as e:
        return e.code, e.read(), e.headers


def redis(*args):
    return subprocess.run(["docker", "exec", f"{project}-redis-1", "redis-cli", "-a", redis_pw, "--no-auth-warning", *args],
                          capture_output=True, text=True).stdout.split()


def wait_next_minute():
    time.sleep(61 - time.time() % 60)


sales = {"sales": {"regionId": fixture["regionId"], "salesChannelId": fixture["salesChannelId"], "currency": "VND"}}
out = {}
status, body, _ = call("GET", "/store/products?limit=10")
out["catalog_products_via_gateway"] = len(json.loads(body).get("products", [])) if status == 200 else status

wait_next_minute()
status, body, headers = call("POST", "/store/ai/sessions", sales)
cap = headers.get("x-ai-session-capability")
session_id = json.loads(body)["session"]["id"] if status == 201 else None
out["first_session"] = status

# Spoof: every request claims a different client IP; they must still share one quota key.
codes = collections.Counter()
for i in range(25):
    s, b, _ = call("POST", "/store/ai/sessions", sales, {"X-Forwarded-For": f"203.0.113.{i + 1}", "X-Real-IP": f"198.51.100.{i + 1}"})
    codes[s] += 1
out["session_create_26_with_spoofed_xff"] = dict(codes)
keys = redis("--scan", "--pattern", "ai:adm:w:sc:ip:*")
prefix = "ai:adm:w:sc:ip:"
seen = sorted({k[len(prefix):].rsplit(":", 1)[0] for k in keys if k.startswith(prefix)})
out["ip_keys_seen"] = seen
out["spoofed_ip_in_keys"] = any(ip.startswith(("203.0.113.", "198.51.100.")) for ip in seen)

# Turn rate limit on one guest session (principal quota 20/min); provider is unreachable so admitted turns may fail later.
codes = collections.Counter(); retry = None
for i in range(23):
    s, b, h = call("POST", f"/store/ai/sessions/{session_id}/turns",
                   {"requestId": f"req_t7_{i}", "expectedRevision": 0, "message": "xin chao"}, {"x-ai-session-capability": cap})
    codes[s] += 1
    if s == 429:
        retry = h.get("retry-after")
out["turn_posts_23"] = dict(codes); out["turn_429_retry_after"] = retry

# Fail closed: Redis down -> 503 for session creation; after restart a fresh window works again.
wait_next_minute()
subprocess.run(["docker", "stop", f"{project}-redis-1"], capture_output=True)
s, b, _ = call("POST", "/store/ai/sessions", sales)
out["session_create_redis_down"] = {"status": s, "code": json.loads(b).get("code")}
s2, b2, _ = call("POST", f"/store/ai/sessions/{session_id}/turns",
                 {"requestId": "req_t7_down", "expectedRevision": 0, "message": "xin chao"}, {"x-ai-session-capability": cap})
out["turn_redis_down"] = {"status": s2, "code": json.loads(b2).get("code")}
subprocess.run(["docker", "start", f"{project}-redis-1"], capture_output=True)
for _ in range(30):
    time.sleep(1)
    if redis("ping") == ["PONG"]:
        break
time.sleep(3)
s, b, _ = call("POST", "/store/ai/sessions", sales)
out["session_create_after_redis_restart"] = s
print(json.dumps(out, indent=2))
