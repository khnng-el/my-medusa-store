#!/usr/bin/env python3
"""Run one scripted turn per branch through the staging gateway. Usage: turn-check.py <fixture.json> [host:port]. Never prints keys/capabilities."""
import json, ssl, sys, time, urllib.request, urllib.error

fixture = json.load(open(sys.argv[1]))
base = "https://" + (sys.argv[2] if len(sys.argv) > 2 else "localhost:8443")
ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE


def call(method, path, body=None, headers=None):
    h = {"x-publishable-api-key": fixture["publishableKey"], "content-type": "application/json", **(headers or {})}
    req = urllib.request.Request(base + path, data=json.dumps(body).encode() if body is not None else None, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=60) as r:
            return r.status, json.loads(r.read() or b"{}"), r.headers
    except urllib.error.HTTPError as e:
        raw = e.read()
        return e.code, (json.loads(raw) if raw else {}), e.headers


sales = {"sales": {"regionId": fixture["regionId"], "salesChannelId": fixture["salesChannelId"], "currency": "VND"}}
out = {}
for branch in ["product", "policy", "combined", "clarify"]:
    status, body, headers = call("POST", "/store/ai/sessions", sales)
    sid, cap = body.get("session", {}).get("id"), headers.get("x-ai-session-capability")
    started = time.time()
    s, b, _ = call("POST", f"/store/ai/sessions/{sid}/turns", {"requestId": f"req_{branch}_1", "expectedRevision": 0, "message": branch},
                   {"x-ai-session-capability": cap})
    result = b.get("result", {})
    entry = {"session": status, "turn": s, "ms": round((time.time() - started) * 1000), "code": b.get("code"),
             "productIds": len(result.get("productIds", [])), "citations": len(result.get("citations", [])),
             "reply": (result.get("reply") or "")[:140], "revision": b.get("revision"), "replayed": b.get("replayed"),
             "usage": result.get("usage")}
    if s == 200:  # same requestId must replay, not execute twice
        s2, b2, _ = call("POST", f"/store/ai/sessions/{sid}/turns", {"requestId": f"req_{branch}_1", "expectedRevision": 0, "message": branch},
                         {"x-ai-session-capability": cap})
        entry["replay"] = {"status": s2, "replayed": b2.get("replayed"), "sameReply": b2.get("result", {}).get("reply") == result.get("reply")}
    out[branch] = entry
print(json.dumps(out, indent=2, ensure_ascii=False))
