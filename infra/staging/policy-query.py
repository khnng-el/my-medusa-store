#!/usr/bin/env python3
"""Ask policy questions through the gateway (scripted provider: message "policy:<query>"). Usage: policy-query.py <fixture.json> <host:port> <query>...
Prints status, citation count and the reply text for each query; never prints keys/capabilities."""
import json, ssl, sys, urllib.request, urllib.error

fx = json.load(open(sys.argv[1])); base = "https://" + sys.argv[2]
ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE


def call(method, path, body=None, headers=None):
    r = urllib.request.Request(base + path, data=json.dumps(body).encode() if body is not None else None, method=method,
                               headers={"x-publishable-api-key": fx["publishableKey"], "content-type": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(r, context=ctx, timeout=60) as x:
            return x.status, json.loads(x.read() or b"{}"), x.headers
    except urllib.error.HTTPError as e:
        raw = e.read()
        return e.code, (json.loads(raw) if raw else {}), e.headers


out = []
for i, q in enumerate(sys.argv[3:]):
    s, b, h = call("POST", "/store/ai/sessions", {"sales": {"regionId": fx["regionId"], "salesChannelId": fx["salesChannelId"], "currency": "VND"}})
    sid, cap = b.get("session", {}).get("id"), h.get("x-ai-session-capability")
    s2, b2, _ = call("POST", f"/store/ai/sessions/{sid}/turns", {"requestId": f"req_pq_{abs(hash(q)) % 10**8}_{i}", "expectedRevision": 0, "message": "policy:" + q},
                     {"x-ai-session-capability": cap})
    r = b2.get("result", {})
    out.append({"query": q, "status": s2, "code": b2.get("code"), "citations": len(r.get("citations", [])),
                "sources": [f"{c.get('sourceId')}@{c.get('version')}" for c in r.get("citations", [])], "reply": (r.get("reply") or "")[:160]})
print(json.dumps(out, indent=2, ensure_ascii=False))
