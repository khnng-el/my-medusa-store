# PY04-T2 scoped implementation review

Self-review against session14, T2 design/plan and the requesting-code-review checklist. No subagent or independent external reviewer was dispatched under this batch's scope. Reviewed live files, unit/service/DB regressions and baseline/package hashes; a HEAD-only diff would omit the untracked implementation. No commit/PR/deployment claim.

| Requirement | Reviewed source / evidence | Assessment |
|---|---|---|
| Server-selected authority and intent | TS checkpoint issuer, Python strict wire seal and production input digest; cross-language service signatures | Execution binds session scope/request/policy/index; browser/model cannot mint run/thread/request authority |
| Current Medusa permission | ai-python-authority workflow and authenticated route; execution create/load/reserve authorize callback; session read and fresh policy check | Permission checked before native load/dispatch; callback does not advance tool sequence |
| Safe native persistence | NativeCursor allowlist, SafeNativeSaver metadata projection/no pending writes, SafeGraphState only version/next_step/branch | No RunnableConfig/runtime credentials, raw chat, plan, facts, quotes, passages or answers serialized |
| Genuine native resume | Safe graph compiles with BaseCheckpointSaver[int], resumed input None; two real SIGKILL service cases | Same run/thread/start/deadline/cumulative usage survive independent process restart |
| Recovery without budget reset | DurableBudget async reserve before model/tool dispatch; cold policy recovery/refetch; changed-input/runtime/deadline guard tests | Recovery is charged; insufficient remaining budget refuses; original deadline stays <=20s |
| Single current writer | SQL002 claim/fence/lease and heartbeat; unclaimed/old fence denial; real native DB groups | Takeover increases fence; stale writer/charge/heartbeat denied; this is not distributed provider exactly-once |
| Commit and replay | ai-python-turn workflow, result receipt validation, attempt-start tool delta vs fresh lease sequence; existing atomic commit/grounding | Medusa committed replay authoritative; completed-but-uncommitted Python run refuses rerun, PL06 recovery remains |
| Scoped deletion | Fresh workflow + deleteAuthorizedSession transaction lock/recheck + lease revoke; purpose-bound Python cleanup | Deleted Medusa session cannot resume even when cleanup pending; durable retry/physical backup erasure deferred |
| Explicit operating mode | CheckpointConfig/fingerprint/CLI/readiness/API hook mismatch guards; both env templates default off | Schema/runtime mismatch fails closed; no automatic migration/dotenv or web executor switch |
| Regression/package/resources | 341Python/410TS/20native+10PY02+8PY03S1;26DBgroups source/wheel;48sourcefiles;read-only DB/process audit | Scoped engineering evidence; model doubles and harness teardown warnings labeled separately |
| Documentation and checkpoint | README/ROADMAP/progress/runbooks/session15/evidence and docs QA | T1/T2 engineering separate from T3 planned, quality/UI/deployment and next authorization checkpoint |

No unresolved critical T2 finding remained in this scoped review after the failing regressions documented in the evidence were corrected. This is a local self-review, not an independent security audit. Remaining tasks are explicit: T3 consent/preferences; PL06 commit recovery/distributed quota; cleanup outbox/scheduler/backup retention; native+E5/Qdrant end-to-end combination; live-model/held-out; public UI, monitoring, full Docker/CI and deployment acceptance.
