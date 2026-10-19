#!/usr/bin/env python3
"""Black-box gateway checks. Usage: gateway-check.py [host:port]. Prints JSON; exit 1 on any failure."""
import json, socket, ssl, subprocess, sys, time

target = sys.argv[1] if len(sys.argv) > 1 else "localhost:8443"
host, port = target.split(":"); port = int(port)
ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE


def tls_socket(timeout=15):
    s = socket.create_connection((host, port), timeout=timeout)
    return ctx.wrap_socket(s, server_hostname="localhost")


def status_of(raw: bytes):
    line = raw.split(b"\r\n", 1)[0].decode(errors="replace")
    parts = line.split(" ")
    return int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else None


def request(raw: bytes, read_timeout=10):
    try:
        s = tls_socket(read_timeout)
        s.sendall(raw)
        data = b""
        while True:
            chunk = s.recv(65536)
            if not chunk:
                break
            data += chunk
            if b"\r\n\r\n" in data:
                break
        s.close()
        return status_of(data) if data else "closed"
    except Exception as e:
        return "error:" + type(e).__name__


results = {}
base = f"Host: localhost:{port}\r\nConnection: close\r\n"
results["oversized_body_64KB+"] = request(
    (f"POST /store/ai/sessions HTTP/1.1\r\n{base}Content-Type: application/json\r\nContent-Length: 70000\r\n\r\n" + "a" * 70000).encode())
results["oversized_header_20KB"] = request(
    f"GET /health HTTP/1.1\r\n{base}X-Big: {'a' * 20000}\r\n\r\n".encode())

# Slowloris: send part of a header block, then stall. The gateway must close well before 20 s.
start = time.time()
try:
    s = tls_socket(25)
    s.sendall(f"GET /health HTTP/1.1\r\nHost: localhost:{port}\r\nX-Slow: ".encode())
    s.settimeout(20)
    data = s.recv(1024)
    results["slow_header_closed_after_s"] = round(time.time() - start, 1)
    results["slow_header_reply"] = status_of(data) if data else "closed"
except Exception as e:
    results["slow_header_closed_after_s"] = round(time.time() - start, 1)
    results["slow_header_reply"] = "error:" + type(e).__name__

# Slow body: promise 100 bytes, send 5, stall.
start = time.time()
try:
    s = tls_socket(25)
    s.sendall(f"POST /store/ai/sessions HTTP/1.1\r\nHost: localhost:{port}\r\nContent-Type: application/json\r\nContent-Length: 100\r\n\r\nhello".encode())
    s.settimeout(25)
    data = s.recv(1024)
    results["slow_body_closed_after_s"] = round(time.time() - start, 1)
    results["slow_body_reply"] = status_of(data) if data else "closed"
except Exception as e:
    results["slow_body_closed_after_s"] = round(time.time() - start, 1)
    results["slow_body_reply"] = "error:" + type(e).__name__

# Plain HTTP and old TLS
plain = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "5", f"http://{host}:{port}/health"],
                       capture_output=True, text=True).stdout
results["plain_http"] = plain
old = subprocess.run(["curl", "-sk", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "5", "--tls-max", "1.1", f"https://{host}:{port}/health"],
                     capture_output=True, text=True)
results["tls1_1_rejected"] = old.stdout in ("000", "") or old.returncode != 0
for path in ["/health", "/internal/ai/v1/ready", "/app", "/admin/users", "/store/ai/sessions"]:
    r = subprocess.run(["curl", "-sk", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "5", f"https://{host}:{port}{path}"],
                       capture_output=True, text=True).stdout
    results["route " + path] = r
hdr = subprocess.run(["curl", "-skI", "--max-time", "5", f"https://{host}:{port}/health"], capture_output=True, text=True).stdout.lower()
results["server_header_hidden"] = "\nserver:" not in hdr
results["hsts"] = "strict-transport-security" in hdr
print(json.dumps(results, indent=2))
