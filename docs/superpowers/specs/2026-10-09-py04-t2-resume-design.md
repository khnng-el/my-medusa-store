# PY04-T2 — native LangGraph resume và quyền phiên Medusa

User “tiếp tục” sau session14 authorize T2; không worktree/subagents/commit/push/key/held-out/catalog seed/deploy/webswitch. [Plan](../plans/2026-10-09-py04-t2-resume.md). T1 migration/source/evidence giữ, thêm migration002.

## Luồng và trust boundary

Medusa readAiSessionWorkflow xác thực capability/customer/channel/revision → server tính ownerDigest pseudonymous HMAC(sessionId), salesDigest, requestKey/inputDigest → signed execution envelope bind lease/trace/intent/policy generation/binding/expiry → Python verify trước open checkpoint → authenticated Medusa authority callback kiểm tra phiên còn hợp lệ → own PostgreSQL run/claim/budget → native safe graph → fresh tools/policy → signed cumulative receipt → Medusa validate scope/receipt/current lease evidence/freshness → atomic commit/replay.

Caller không cấp thread/run/checkpoint IDs. RequestId chỉ idempotency input đã validate tại Medusa, Python dùng server-HMAC requestKey. Không persist capability/capability_hash/customer PII/lease credential/signing key/trace/raw chat/answer/facts/quotes/passages. HMAC key riêng với service/tool tokens, chỉ injected process env. Callback authority là control-plane, không agent tool và không consume model/tool budget; cùng deadline, không cấp quyền qua model.

## Native saver, projected state và recovery

Đã inspect LangGraph1.2.14 APIs tại local runtime: `BaseCheckpointSaver.aget_tuple/aput/aput_writes`; native checkpoint v4; metadata source/step/parents; root config có __pregel_runtime và không được serialize.

Safe StateGraph chỉ có version/next_step/branch enum. Request/plan/evidence/answer/handoff giữ transient RunContext; wrappers tái dùng agent/validator hiện có. Custom async BaseCheckpointSaver[int] lưu validated native cursor v4 (server-generated native id/UTC timestamp, channel values/versions/versions_seen/updated_channels và metadata allowlist). Fixed channel/node names, bounded integer versions, `__start__` chỉ safe input; không arbitrary payload/config. Application checkpoint UUID vẫn store mint; LangGraph native id là metadata server tạo. Graph native thread_id dùng server run UUID, root namespace rỗng. Latest-only, không fork/history/rewind client-controlled.

`aput_writes` không persist provisional writes/error objects; chỉ completed superstep checkpoints. Crash trước checkpoint có thể thi hành lại node nhưng budget đã charged không hoàn/reset. Không exactly-once provider claim. `ainvoke(None)` dùng cursor persisted và RuntimeContext mới, không giả một lượt mới là resume.

Recovery khi transient data mất:
- Policy branch đã validate bởi Coordinator: conditions không đổi theo existing schema; lấy full current message≤500UTF16 từ fresh Medusa làm retrieval query, không thêm Coordinator LLM. Fresh Support/attest vẫn dùng remaining budget. Message dài hơn không cắt qualifiers; refuse an toàn.
- Clarify/product/combined: nếu cần plan, re-coordinate bằng cùng input đã hash và charge model; branch khác persisted branch refuse. Evidence/answer mất phải refetch/regenerate qua nodes, cũng charge. Có trường hợp hết budget/deadline và refuse; không phục hồi giá/stock/policy/answer đã cũ.
- Graph đã complete nhưng kết quả chưa commit không được tự reset/chạy lại provider; Medusa giữ committed response replay. Full crash-safe two-phase result commit/exactly-once nằm PL06; không lưu raw answer để che gap.

## Durable budget và concurrency

`BudgetController.reserve` async; legacy reserve gọi take, native reserve DB atomic trước mọi model/tool/retry. API không tạo BudgetController mới khi runtime durable. Cumulative counters≤4/6/1, original deadline≤20s cap original lease/session; usage token thiếu từ lượt crash ghi null.

Migration002 thêm started_at, execution fencing lease và graph cursor riêng payload progress. One execution claim/run; monotonic fence, lease≤2s/renew≤0.5s, không quá original deadline/proof. Reserve/save/close sau claim phải có current fence; stale actor không được ghi/dispatch/close. Claim/revision CAS, expiry takeover không reset counters. Heartbeat/clients/tasks được cleanup. Per-run gate trong storage không là Medusa distributed quota/reservation; PL06 vẫn riêng.

Signed receipt binds run/thread, lease/trace, binding/revision, request/input, original timing, attempt-start usage/cumulative usage và core result digest. Medusa checks cumulative budgets and current lease.sequence against attempt delta; không so cumulative tool count với new lease count trực tiếp. Receipt không persist hoặc cho model thấy.

## Version, activation, deletion

Default checkpoint mode off để giữ legacy service regression. Explicit postgres mode yêu cầu dedicated `medusa_ai_checkpoint_*` DB/user/config, authority key và matching `AI_CHECKPOINT_RUNTIME_VERSION=py_rt_<hash>`. Python computes fingerprint từ package sources/resources và relevant dependency/runtime versions; backend configured same fingerprint. Restart/code/prompt/config/sales/revision khác deny; không silent fallback stateless khi mode on. Readiness kiểm tra own schema v2; migration CLI explicit, không lifespan migrate.

Medusa DELETE session workflow fresh-authorizes trước delete; signed deletion-purpose envelope riêng với execution envelope. Authoritative Medusa deletion làm mọi resume/commit fail-closed qua authority callback, kể cả cleanup Python chậm. Python deletion authenticated và scoped cascade/tombstone. Cleanup failure phải được ghi/kiểm chứng pending; không claim physical backup erase. Expired session không authorize; checkpoint TTL≤session expiry. Scheduler/backup retention thuộc deployment.

## DoD / giới hạn

TDD schemas/signatures/cursor/no-secret/native graph/recovery/async charges/API budget guard/receipt/config. Real own PostgreSQL v1→v2 migration, fenced claims/expiry/CAS/heartbeats/crash and restart. Real Medusa-PGtest-Uvicorn + own checkpoint DB với HTTP provider double: normal branches/receipt/commit/replay, process kill after Coordinator/before Support tool, fresh identity/ownership/expiry/delete/revision/source changes/budgets/concurrency. PY02/PY03 service regressions phù hợp, all Python/TS units/static/package/source/dev7counts/resource/docs audits. Không test actual.env/live provider/held-out; BM25 giữ default và không thêm role. Dừng trước preference/consent T3.
