# PL10-S1 T6 receipt (15/10/2026)

Stack pl10s1t41017 kept running; Caddy 2.10 (digest pinned), local CA (`tls internal`) for localhost:8443 on 127.0.0.1. Test-only echo upstream/Caddy/network (pl10s1t6) removed afterwards.

- Black-box script infra/staging/gateway-check.py; baseline.json vs final-stack.json. Results on the real stack: body >64 KB -> 413 at the edge; header >16 KB -> 431; stalled headers closed at 5.0 s; stalled body cut at 10.0 s; plain HTTP -> 400; TLS 1.1 rejected; /internal, /app, /admin -> 404; /store/* proxied (401 without publishable key); Server header hidden; HSTS added (RED: absent in baseline).
- Spoofing (spoof-echo.txt, exact Caddyfile in front of an echo upstream): RED first version dropped X-Forwarded-For entirely (my header_up pair deleted it), which would make every client share the gateway IP. Fixed by relying on Caddy's default replacement (no trusted_proxies): spoofed "6.6.6.6, 7.7.7.7" -> upstream sees only the real peer; X-Real-IP and Forwarded stripped.
- Upstream stall: 70 s upstream -> 504 at 60.0 s (upstream-timeout.txt).
- App side: client-ip.ts honours X-Forwarded-For only from AI_TRUSTED_PROXIES (gateway 10.250.10.250) and uses the last hop (unit tests, T5). A true end-to-end proof through Medusa needs a publishable key (T7/T8).
- Gaps: certificate is a local CA cert, not a real domain/TLS chain; on Docker Desktop every host client appears as the bridge gateway (172.x.0.1), so per-client IP separation cannot be shown from this laptop; slow-body request still reaches the backend (401) before the 10 s cut; no rate limiting at the gateway itself (Redis limiter is in the app); no HTTP/2/ALPN or ciphers audit; Caddy admin API off.
