# Scoped implementation self-review

Local scoped self-review; no independent reviewer or subagent. User session16 explicitly preserves the dirty checkout and forbids Git integration/subagent/worktree actions for this batch.

## Reviewed boundaries

- Contracts validate closed authority inputs, finite IDs/digests/revision/fence; context hash binds the server-selected mode and current snapshots. Native namespace/requestKey/receipt/signatures remain unchanged.
- Reserve/dispatch/assert/fail/commit/delete/expiry lock session first, then execution; preference reads under the same transaction retain consent authority. Concurrent reservations observe one charge. Session/memory digests are recomputed instead of trusting caller hashes.
- The new standalone model avoids modifying existing models. Official migration creates only ai_turn_execution/indexes; generated new-table constraint cleanup is permitted. Source/package audit verifies old migrations/models and SQL001/002, deps/locks and pytest TCP/DNS guard unchanged.
- Reserved takeover changes fence/trace only, preserving deadline/start/charge; dispatched unknown outcome never reclaims automatically. Native transport recovery bounded to three deliveries and the original window. Stateless lost response is ambiguous and terminal for that request.
- Main workflow marks dispatch before sending HTTP, caps lease, validates receipt/evidence/current context and commits with the same fence. All three callback workflows check the durable claim when present. Existing directly issued internal test leases remain compatible.
- Atomic commit covers two messages, session revision/state and committed execution. Tests inject failure after a real session update and observe rollback of all state. A post-commit ACK fault cannot change committed status; replay requires current session auth and bypasses model/quota.
- Failure metadata is allowlisted; recorder preserves the original error and committed state. A failed failure-recorder transaction leaves dispatching until expiry, by design. No raw exception, candidate response or secret stored in ledger.
- Delete and expired-session cleanup explicitly remove standalone execution records. Pending results cannot resurrect deleted sessions. Preference and conversation lifecycles stay separate.
- Real HTTP tests observe completed graph/model calls independently from dispatch permissions. Native SIGKILL tests additionally observe one Medusa charge, monotonic fence/delivery count, unchanged original timestamps and cumulative Python counters.

## Failures investigated and retained

Missing contracts/methods/runner modes supplied intended TDD RED. Lease cap failed on the original uncapped expiry and became GREEN. Migration validation initially rejected official new-table ALTER constraint cleanup; validation now rejects all old-table SQL and keeps unmodified generated output. A TurnRow type lacked deleted_at; it was corrected before GREEN.

Runtime fault assertions initially used rejects.toThrow on serialized Medusa errors; assertions now match safe message/code shape, without changing production behavior. Ruff import ordering and Medusa helper Context decorators were corrected. Regression evidence guards now allow the exact S1 root/subdirectories without reopening arbitrary paths. Missing evidence subdirectories caused one bootstrap/report-writer failure; directories were created, raw logs kept and reruns passed. Two owned demo-policy temp directories remaining from those runs were verified and removed with a separate cleanup report.

## Limits retained

S1 is not full PL06/P04-T2/public route/security/abuse acceptance. No candidate staging/revalidation recovery, provider billing idempotency, automatic recovery of unknown dispatched backend crashes, distributed/global quota, scheduling/backup/deployment or UI switch. Medusa restart proof is separate process/module reload plus state injection, not a full deployed backend SIGKILL exercise. Python SIGKILL/resume is actually exercised.

AG04 preflight is scoped scripted/provider-double engineering. Live routing/personalization/retrieval quality and the complete native+vector+memory application gate remain separate. Tests do not use actual.env/key/held-out/provider-live or seed dev catalog. The migration has not been applied to dev.

PY02/PY03 harnesses report processStopped but omit child PID; one failed checkpoint bootstrap omitted the exact checkpoint DB name when the evidence writer failed. Recorded-resource audit, known test-process signatures and read-only same-day namespace scan show no residual; these are supplementary evidence, not invented per-resource records. Possible template names are not a creation count.

## Disposition

No unresolved defect found in the reviewed S1 scope. Follow-up PL06-S2/P04-T2-S1 owns public HTTP errors, admission/abuse controls and route acceptance. Whole pipeline/live/UI/operational DoD remains pending. Keep branch feat/p00-foundation and current changes; no commit/push/merge.
