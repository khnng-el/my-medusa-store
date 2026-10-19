# PY04-T1 final requirement review

Self-review against session13/spec/plan and requesting-code-review checklist; independent reviewer not dispatched under accepted T1 no-subagents scope. No commit/PR/delivery claim. Review uses live working files + baseline/source hashes, not HEAD diff (new source is untracked).

| Requirement | Source / observed evidence | Assessment |
|---|---|---|
| Separate commerce/session and execution storage | Existing graph/runtime/API/Medusa hashes unchanged; `CheckpointDatabase` own namespace; own SQL001 | T1 achieved; adapter T2 still required |
| Server identities and bounded authority | UUID4 minted in open/save; HMAC full binding/expiry; verify before connect and after row-lock wait | Achieved internal foundation; no public signer endpoint |
| Scope/revision/version and replay | Binding digest + thread high-water revision + run revision + intent comparison; forged/cross-owner/sales/version and stale proof DB cases | Achieved in storage; live Medusa freshness T2 |
| Safe projection | Frozen extra-forbid enum only; unsafe model_copy revalidation; corrupt DB schema rejected | Achieved; not full LangGraph saver |
| Budget no-reset | Server ledger reserve before dispatch port, CAS, caps/deadline immutable, replay returns consumed counters; purge keeps ledger | Achieved foundation; async graph/call wiring T2 |
| TTL/delete/restart/concurrency | Real two-process reads/reservation; parallel saves/open; expires/purge/cascade/tombstone and lock timeout recovery | Achieved storage; graph interrupted-resume/deletion integration T2 |
| Memory boundaries | Runbook/spec short execution vs Medusa history, opt-in customer30day preferences, request-only evidence/scoped knowledge | Design achieved; preferences implementation T3 |
| Fresh DB / cleanup | Fresh PostgreSQL role/namespace/template0/public-empty;6created DB audited gone,16PIDs gone, dev7counts0 | Achieved; no production persistence deployed |
| Regression / static / package |308Python/406TS;ruff/mypy37/types/Medusa lint;39wheel/sdist source+SQL matches;packaged DB tests | Achieved scoped; no new service/model/UI acceptance |
| Docs / phase checkpoint |Docs QA no broken links; final counts in command log/release summary; progress/ROADMAP/runbooks/session14 and next prompt | Achieved T1; stop before T2 |

Observed implementation defects (stale revision admission and unsanitized corrupt-ledger validation) were fixed with failing DB regressions then GREEN. No unresolved T1-critical finding from this self-review. Remaining runtime/API/consent/deployment guarantees are explicitly outside T1, not inferred from storage tests. Raw initial test/format/type/audit/doc-link failures remain in command logs.
