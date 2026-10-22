# PL06-S2 scoped self-review

11/10/2026. Local scoped self-review; no independent reviewer or subagent. Session17 explicitly selects inline execution and forbids worktree/subagents/Git integration, overriding skill dispatch/finish menus. Keep `feat/p00-foundation` uncommitted; no merge/push.

## Findings resolved

1. Installed Medusa2.19 bodyparser precedes store authentication. Turn matcher uses bodyParserfalse; capability/customer/channel workflow before manual JSON reader. Real HTTP malformed/oversize/UTF8/compression/query tests confirm ordering; raw chunked body413 and slowbody408.
2. Global optional customer auth downgrades invalid bearer to guest. Public turn explicitly refuses supplied Authorization without authenticated customer. JWT/cookie/guest/cross-owner/channel/unknown/deleted/disabled/expired tests confirm boundary; session read/turn workflow still verify customer exists.
3. Express and string route finder match case-insensitively. Initial final-error regex did not; uppercase path emitted framework400. New HTTP regression RED `s23-http-alias-red` reproduced; regex `/i` fix GREEN19cases incl trailing slash. Session helper regex likewise `/i` preserves former string-matcher behavior.
4. First GREEN suite had one test helper failure: customer session was read without customer identity in noCommit assertion. HTTP permission assertions already passed; helper now carries ownerId. No production authorization weakened. Type check then caught Express error-handler request missing compile-time publishable context; explicit MedusaStoreRequest cast resolved, final tsc0.

## Reviewed invariants

- Client only3bodyfields. ID/revision/message bounded; unknown fields including prototype pollution denied. JSON <=16384bytes, 5s, strict UTF8, media/encoding allowlist. No DB/authority logic in route.
- S1 session auth precedes committed replay, then reservation/context hashes/fence/deadline; workflow rechecks authority before commit. No S1 production/module/Python changes; protected hash audit confirms.
- Public result intentionally omits nextState/receipt/memory/checkpoint; errors have only allowlisted code/retryable. Framework wrapper delegates all other paths; turn publishable failures sanitized only when trusted publishable context absent. Workflow storefalse remains0 persisted executions.
- Duplicate concurrency consumes one ledger/model; loss of stateless response502 leads terminal409 with no redispatch. Commit/ACK-loss500 reconciles sameID from stored history, rollback stays uncommitted. No provider billing exactly-once claim.
- Public native combined turn receipt/commit/projection/replay verified. Public SIGKILL/resume retains run/thread/start/deadline/cumulative4models/1tool/0retries, one Medusa charge/two deliveries/fence2. Native tool/model receipts still validated internally, never client-provided. Existing native/memory fault regressions retained.
- Public consent withdrawal via settings API denies pending stateless turn401/auth before next tool, no history commit. Policy update freshness remains tested in provider-policy regression.
- Process-local fixed-window admission120/min global20/min trustedcustomer-or-guestsession, bounded map/window reset. Malformed/replay count; denial before body/ledger/Python. S1 durable60distinct/session and3native deliveries unchanged.

## Remaining gates and explicit limitations

Admission protects only this process after session auth, resets on restart and bursts at a window boundary; no IP/customer session-creation/shared-fleet concurrency limiter. It does not shield Medusa authentication queries or unauthenticated ingress; PL07/PL10 gateway/shared limiter/load evidence required before public deployment. No trusted proxy inference from caller headers.

Native+vector+memory full application combination, live provider/quality, browser UI, production deployment/backup/restore/CI/observability remain separate. S1 migration generated but not applied dev DB; dev catalog remains empty. Tests use fresh owned DBs and scripted/provider HTTP doubles. ACK-loss/rollback injections call real PG writes then throw; they are not full backend process-crash deployment exercises. No candidate answer staging.

Raw RED/type/helper failures and SDK warnings retained, not counted as final passes. Medusa integration warns local eventbus/fakeRedis/pg deprecation and teardown connection ended; process/resource audit checks residuals separately. Offline build warns cache location; archive inspection confirms no cache/venv/env/symlink members.

PY02/PY03 harness reports stopped flag but no exact Python childPID. Current known test-server signature scan supplements this; do not claim exact childPID evidence there. Template names in resource audit are possible derived names, not proof each was created. Public/S1 runtime, native/memory/source-wheel scripts report their owned process/database IDs.
