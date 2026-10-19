# PL09 scripted metadata pilot

Source: `dashboard-acceptance.json`, real authenticated Langfuse API; final batch11traces/136spans.

- python.turn: n=10; window 2026-10-14T04:29:07.558Z–2026-10-14T04:29:13.460Z; p50=33.24ms; p95=118.25ms; errorRate=40.0%; cost unknown.
- medusa.turn: n=9; window 2026-10-14T04:29:08.483Z–2026-10-14T04:29:13.466Z; p50=57.65ms; p95=153.00ms; errorRate=33.3%; cost unknown.

24 model attempts,22known/2unknown; known-only tokens66input/110output. Cumulative tokens/cost unknown. Scripted pilot, no production or semantic-quality benchmark. Service scopes/call counts are not added.

[Metadata view](metadata-pilot.html) · [Success](dashboard-success-trace.png) · [Model fault](dashboard-failure-model.png) · [Validation fault](dashboard-failure-validation.png) · [Retry](dashboard-retry.png) · [Replay](dashboard-replay.png).
