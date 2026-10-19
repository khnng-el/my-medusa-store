#!/usr/bin/env python3
"""Fault/restart/persistence/rotation drills against the owned staging stack (scripted provider).
Usage: fault-drill.py <fixture.json> <project> <env-file> <scenario>
Scenarios: services | autorestart | midturn | data | rotate. docker kill is a manual stop, so the operator starts the service again. Never prints keys, tokens or capabilities."""
import json, ssl, subprocess, sys, time, urllib.request, urllib.error, secrets, re
from pathlib import Path

fixture = json.load(open(sys.argv[1])); P = sys.argv[2]; ENVF = Path(sys.argv[3]); scenario = sys.argv[4]
BASE = "https://localhost:8443"
HERE = Path(__file__).parent
ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
sales = {"sales": {"regionId": fixture["regionId"], "salesChannelId": fixture["salesChannelId"], "currency": "VND"}}
_n = [int(time.time())]


def sh(*args, check=False):
    r = subprocess.run(args, capture_output=True, text=True)
    return r.stdout.strip()


def dc(*args):
    return sh("docker", "compose", "-p", P, "--env-file", str(ENVF), "-f", str(HERE / "compose.yaml"), "-f", str(HERE / "compose.scripted.yaml"), *args)


def http(method, path, body=None, headers=None, timeout=40):
    h = {"x-publishable-api-key": fixture["publishableKey"], "content-type": "application/json", **(headers or {})}
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode() if body is not None else None, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=timeout) as r:
            raw = r.read(); return r.status, (json.loads(raw) if raw else {}), r.headers
    except urllib.error.HTTPError as e:
        raw = e.read()
        try: return e.code, json.loads(raw), e.headers
        except Exception: return e.code, {}, e.headers
    except Exception as e:
        return "error:" + type(e).__name__, {}, {}


def session():
    s, b, h = http("POST", "/store/ai/sessions", sales)
    return b.get("session", {}).get("id"), h.get("x-ai-session-capability"), s


def turn(sid, cap, message="product", request_id=None, rev=0, timeout=40):
    _n[0] += 1
    rid = request_id or f"req_d{_n[0]}"
    s, b, _ = http("POST", f"/store/ai/sessions/{sid}/turns", {"requestId": rid, "expectedRevision": rev, "message": message},
                   {"x-ai-session-capability": cap}, timeout)
    return {"status": s, "code": b.get("code"), "replayed": b.get("replayed"), "products": len(b.get("result", {}).get("productIds", [])), "requestId": rid}


def wait_turn_ok(deadline=120, message="product"):
    start = time.time(); last = None
    while time.time() - start < deadline:
        sid, cap, ss = session()
        if sid:
            last = turn(sid, cap, message)
            if last["status"] == 200:
                return round(time.time() - start, 1), last
        time.sleep(2)
    return None, last


def psql(sql):
    return sh("docker", "exec", f"{P}-postgres-1", "psql", "-U", "postgres", "-d", "medusa_staging", "-Atc", sql)


def redis(*a):
    pw = [l.split("=", 1)[1].strip() for l in ENVF.read_text().splitlines() if l.startswith("PL10_REDIS_PASSWORD=")][0]
    return sh("docker", "exec", f"{P}-redis-1", "redis-cli", "-a", pw, "--no-auth-warning", *a)


def container_state(svc):
    return sh("docker", "inspect", "-f", "{{.State.Status}} restarts={{.RestartCount}} health={{if .State.Health}}{{.State.Health.Status}}{{end}}", f"{P}-{svc}-1")


out = {}
if scenario == "services":
    sid, cap, _ = session()
    out["baseline"] = turn(sid, cap)
    for svc in ["ai-service", "backend", "redis", "qdrant", "postgres"]:
        sh("docker", "kill", f"{P}-{svc}-1")
        time.sleep(1)
        sid2, cap2, _ = session()
        during = turn(sid2, cap2, request_id=f"req_during_{svc}", timeout=15) if sid2 else {"status": "no-session", "code": None}
        sh("docker", "start", f"{P}-{svc}-1")
        recovered, last = wait_turn_ok(deadline=75)
        entry = {"during_outage_turn": {k: during[k] for k in ("status", "code")}, "seconds_to_working_turn_after_start": recovered}
        if recovered is None and svc == "backend":
            entry["last_turn_before_sidecar_restart"] = last
            sh("docker", "restart", f"{P}-ai-service-1")
            entry["seconds_after_sidecar_restart"] = wait_turn_ok(deadline=75)[0]
        entry["state_after"] = container_state(svc)
        out[svc] = entry
    out["old_session_still_usable_after_all_restarts"] = turn(sid, cap, request_id="req_after_restarts_old_session", rev=1)
elif scenario == "autorestart":
    # Process exits by itself (SIGTERM inside the container), so the restart policy, not the operator, brings it back.
    for svc in ["ai-service", "backend", "redis", "qdrant", "postgres"]:
        before = int(sh("docker", "inspect", "-f", "{{.RestartCount}}", f"{P}-{svc}-1"))
        sh("docker", "exec", f"{P}-{svc}-1", "kill", "-TERM", "1")
        t0 = time.time(); count = before
        while time.time() - t0 < 60 and count == before:
            time.sleep(1); count = int(sh("docker", "inspect", "-f", "{{.RestartCount}}", f"{P}-{svc}-1") or before)
        recovered, last = wait_turn_ok(deadline=90)
        entry = {"restart_count_before_after": [before, count], "seconds_to_working_turn": recovered, "state": container_state(svc)}
        if recovered is None and svc == "backend":
            entry["last"] = last
            sh("docker", "restart", f"{P}-ai-service-1")
            entry["seconds_after_sidecar_restart"] = wait_turn_ok(deadline=75)[0]
        out[svc] = entry
elif scenario == "midturn":
    sid, cap, _ = session()
    rid = "req_midturn_1"
    import threading
    box = {}
    t = threading.Thread(target=lambda: box.update(turn(sid, cap, "slow", request_id=rid, timeout=40)))
    t.start(); time.sleep(2)
    sh("docker", "kill", f"{P}-backend-1")
    t.join()
    time.sleep(3)
    sh("docker", "start", f"{P}-backend-1")  # docker kill is a manual stop: the operator starts it again
    out["client_view_of_killed_turn"] = {k: box.get(k) for k in ("status", "code")}
    before = psql(f"select status, count(*) from ai_turn_execution where request_id = '{rid}' group by status") or "(none)"
    out["rows_for_request_after_kill"] = before
    ok_after, _ = wait_turn_ok()
    out["backend_working_again_after_s"] = ok_after
    replays = []
    for _ in range(12):
        r = turn(sid, cap, "slow", request_id=rid)
        replays.append({k: r[k] for k in ("status", "code", "replayed")})
        if r["status"] == 200:
            break
        time.sleep(5)
    out["retries_of_same_request"] = replays
    out["rows_for_request_final"] = psql(f"select status, count(*) from ai_turn_execution where request_id = '{rid}' group by status")
elif scenario == "data":
    sid, cap, _ = session()
    t0 = turn(sid, cap, request_id="req_data_1")
    snap = lambda: {"products": psql("select count(*) from product"), "turns_committed": psql("select count(*) from ai_turn_execution where status='committed'"),
                    "conversations": psql("select count(*) from ai_conversation")}
    out["before"] = snap()
    sh("docker", "exec", f"{P}-qdrant-1", "sh", "-c", "true")
    pw = None
    qd = lambda method, path, body=None: sh("docker", "run", "--rm", "--network", f"{P}_internal", "--entrypoint", "node", "pl10s1/backend:staging", "-e",
        f"fetch('http://qdrant:6333{path}',{{method:'{method}',headers:{{'content-type':'application/json'}},body:{json.dumps(json.dumps(body)) if body else 'undefined'}}}).then(async r=>console.log(r.status,(await r.text()).slice(0,200)))")
    out["qdrant_create"] = qd("PUT", "/collections/pl10s1_probe", {"vectors": {"size": 4, "distance": "Cosine"}})
    out["qdrant_upsert"] = qd("PUT", "/collections/pl10s1_probe/points?wait=true", {"points": [{"id": 1, "vector": [0.1, 0.2, 0.3, 0.4], "payload": {"marker": "pl10s1"}}]})
    redis("SET", "pl10s1:persist-probe", "alive")
    for svc in ["postgres", "qdrant", "redis"]:
        sh("docker", "kill", f"{P}-{svc}-1")
    time.sleep(8)
    out["after_kill_states"] = {s: container_state(s) for s in ["postgres", "qdrant", "redis"]}
    for svc in ["postgres", "redis", "qdrant"]:
        sh("docker", "start", f"{P}-{svc}-1")
    time.sleep(15)
    out["after_kill9"] = snap()
    out["qdrant_point_after_kill"] = qd("GET", "/collections/pl10s1_probe/points/1")
    out["redis_key_after_kill"] = redis("GET", "pl10s1:persist-probe")
    out["turn_after_data_kill"] = wait_turn_ok()[0]
    dc("down")
    out["volumes_after_down"] = sorted(sh("docker", "volume", "ls", "--format", "{{.Name}}", "--filter", f"label=ai.owner={P}").split())
    dc("up", "-d")
    for _ in range(40):
        if "healthy" in container_state("backend") and "healthy" in container_state("postgres"):
            break
        time.sleep(3)
    time.sleep(10)
    out["after_compose_down_up"] = snap()
    out["qdrant_point_after_down_up"] = qd("GET", "/collections/pl10s1_probe/points/1")
    out["redis_key_after_down_up"] = redis("GET", "pl10s1:persist-probe")
    out["turn_after_down_up"] = wait_turn_ok()[0]
    out["old_session_after_down_up"] = turn(sid, cap, request_id="req_data_old_session", rev=1)
    qd("DELETE", "/collections/pl10s1_probe"); redis("DEL", "pl10s1:persist-probe")
elif scenario == "rotate":
    text = ENVF.read_text()
    def val(k): return re.search(rf"^{k}=(.*)$", text, re.M).group(1)
    old_service, old_tool = val("PL10_AI_SERVICE_TOKEN"), val("PL10_AI_TOOL_TOKEN")
    probe_py = lambda tok: sh("docker", "exec", f"{P}-backend-1", "node", "-e",
        f"fetch('http://127.0.0.1:9100/internal/v1/medusa-chat',{{method:'POST',headers:{{authorization:'Bearer {tok}','content-type':'application/json'}},body:'{{}}'}}).then(r=>console.log(r.status))")
    probe_tools = lambda tok: sh("docker", "exec", f"{P}-backend-1", "node", "-e",
        f"fetch('http://127.0.0.1:9000/internal/ai/v1/tools',{{method:'POST',headers:{{authorization:'Bearer {tok}','content-type':'application/json'}},body:'{{}}'}}).then(r=>console.log(r.status))")
    out["before_rotation"] = {"python_with_current": probe_py(old_service), "tools_with_current": probe_tools(old_tool)}
    new_service, new_tool = secrets.token_hex(24), secrets.token_hex(24)
    # Partial rotation first: only the Medusa->Python token changes on the backend side is not expressible in one env var,
    # so simulate drift by rotating only the tool token on the backend while Python keeps the old one.
    drift = text.replace(f"PL10_AI_TOOL_TOKEN={old_tool}", f"PL10_AI_TOOL_TOKEN={new_tool}")
    ENVF.write_text(drift)
    sh("docker", "compose", "-p", P, "--env-file", str(ENVF), "-f", str(HERE / "compose.yaml"), "-f", str(HERE / "compose.scripted.yaml"), "up", "-d", "--force-recreate", "backend")
    time.sleep(40)
    sid, cap, _ = session()
    out["drift_backend_new_tool_token_python_old"] = {"turn": turn(sid, cap) if sid else "no session"}
    ENVF.write_text(text)
    # Full rotation of both tokens, both sides recreated together.
    full = text.replace(f"PL10_AI_SERVICE_TOKEN={old_service}", f"PL10_AI_SERVICE_TOKEN={new_service}").replace(f"PL10_AI_TOOL_TOKEN={old_tool}", f"PL10_AI_TOOL_TOKEN={new_tool}")
    ENVF.write_text(full)
    dc("up", "-d", "--force-recreate", "backend", "ai-service", "gateway")
    time.sleep(45)
    out["after_full_rotation"] = {"python_old_token": probe_py(old_service), "python_new_token": probe_py(new_service),
                                  "tools_old_token": probe_tools(old_tool), "tools_new_token": probe_tools(new_tool)}
    out["turn_after_rotation"] = wait_turn_ok()[0]
    out["old_session_after_rotation"] = None
print(json.dumps(out, indent=2))
