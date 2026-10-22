# PY04-T1 — durable execution checkpoint foundation

Phạm vi user đã chấp thuận: session13 → “thực hiện đi”. T1 triển khai schema/authority/ports/PostgreSQL và evidence; không nối graph, không đổi web executor. Giữ một Coordinator và ba chuyên viên. [Kế hoạch](../plans/2026-10-09-py04-t1-checkpoint.md).

## Flow và quyết định lưu trữ

Medusa authorize session/owner/sales/revision → adapter server cấp proof ngắn hạn → Python mint thread/run/checkpoint UUID → reserve budget trước external call → save progress enum với CAS → restart nhận proof mới → kiểm tra scope/revision/version/TTL/deadline → lấy lại context và revalidate qua Medusa trước tiếp tục.

Adapter cấp proof và graph resume là **T2**. T1 cung cấp issuer/verifier nội bộ, không HTTP endpoint cho caller tự cấp binding. Proof HMAC-SHA256 bind sessionId, ownerDigest pseudonym do server resolve, salesDigest, revision, configuration/prompt/runtime version, session expiry và authority expiry ≤20s. Signing key chỉ injected runtime, không DB/state/log/prompt. Proof không chứng minh ownership nếu adapter T2 chưa authorize Medusa; tests T1 kiểm tra tampering/expiry/binding và storage isolation với fixture server bindings.

Không dùng PostgresSaver mặc định ở T1: GraphState hiện có request, facts/quotes/passages/answer/handoffs. Lưu full state sẽ giữ commerce đã cũ và raw chat. Safe projection `checkpoint-progress-v1` chỉ nextStep/branch enum; không text, transcript, product IDs, prices, passages, credentials, trace hoặc clients. Đây là checkpoint storage port của ứng dụng, **chưa là LangGraph checkpointer**. T2 cần adapter/projected graph state và resume orchestration có kiểm chứng.

## Identity, replay, concurrency

- Một thread do store mint cho mỗi Medusa session; cùng session khác owner/sales/config/prompt/runtime bị từ chối. Run/checkpoint UUID cũng do store mint; UUID caller biết không cấp quyền đọc.
- Intent chứa requestKey và inputDigest 64hex do adapter server tính, không model cấp. Same session/requestKey/input/revision trả cùng run (replayed); input/revision hoặc limits khác trả conflict. Run đóng/expired không được cấp budget lại. Medusa giữ response replay; store không lưu output.
- Thread row lock serializes open/delete/writes. Một active run/session đến terminal hoặc original deadline; CAS run revision áp dụng reserve/save/close. Hai writers cùng expected revision chỉ một thắng; checkpoint immutable, latest pointer server chọn. Không nhận caller-selected old checkpoint để resume.
- Thread giữ revision cao nhất đã thấy; proof revision cũ không mở run mới sau lượt mới hơn. Đây là guard against delayed proof, không thay fresh Medusa authorization ở T2: store không tự biết revision đã đổi nếu adapter chưa thông báo.
- Reserve model/tool/retry trong run ledger **trước** dispatch; counters chỉ tăng, cap ≤4/6/1, deadline ban đầu ≤20s và ≤proof/session expiry. Save không nhận budget từ caller. Retry/restart không tăng cap hoặc deadline. Crash sau reserve có thể mất một lượt gọi; không hứa exactly-once hoặc hoàn phí khi chưa biết upstream đã chạy.
- Save tối đa64 snapshots/run. Resume luôn yêu cầu fresh context, commerce và policy revalidation; code/prompt/config/session revision khác fail closed. T1 không tự gọi tools hoặc model.

## PostgreSQL boundary và lifecycle

Python sở hữu database tên `medusa_ai_checkpoint_*`, schema `ai_checkpoint`, không SQL vào Medusa tables. Connection config explicit, không dotenv; constructor không migrate. Migration001 packaged `.sql`, version marker/advisory lock và transaction, chỉ own schema. Psycopg3 async, connection/statement/lock timeouts, đóng connection sau mỗi operation. T1 không production pool/deployment.

`threads` giữ session binding; `runs` giữ intent, counters/caps/deadline/status/latest checkpoint/revision; `checkpoints` giữ strict JSON progress; `deleted_sessions` giữ SHA256 session digest + invalidUntil. Credentials/proof/signing key không lưu. Error chỉ code an toàn, không DSN/SQL/payload.

Checkpoint retention tối đa24h và không quá session expiry (session Medusa7ngày); resume chỉ trong original deadline20s. Purge xóa progress expired nhưng giữ minimal request/usage ledger đến session expiry để không reset budget cùng request. Session delete cascade thread/run/checkpoints, thêm tombstone đến expiry để proof cũ không tái tạo. Tombstone không raw chat/owner, hết expiry được purge. Delete/purge không phải secure erase physical backup; retention backup và production scheduler thuộc PL09/10.

## Memory contract

| Layer | Authority / chính sách | Trạng thái T1 |
|---|---|---|
| Short-term conversation | Medusa conditions + last12 history, session7days/max60turns; authorize mỗi đọc | Đã có từ phase trước, không sao chép vào checkpoint |
| Short-term execution | Python safe progress + usage ledger, scope/TTL/CAS/delete | Triển khai T1; chưa graph resume |
| Long-term user preferences | Customer authenticated + explicit opt-in; guest off; structured allowlist, source turn/version, TTL≤30days; current input ưu tiên | Design only; implementation/gate T3 |
| Shared execution evidence | Facts/quotes/passages request-bound, chỉ trusted tools/validator; refetch khi resume | In-memory existing; không durable blackboard |
| Shared knowledge | Scoped/versioned policy corpus, BM25/Qdrant source lifecycle; không user memory/price | PY03; không đổi collection/index |

Preference API tương lai: view/update/delete/disable qua Medusa ownership và workflows; consent version server-recorded; không suy đoán từ assistant. Disable/delete hiệu lực lần đọc tiếp theo, invalidate pending execution đã dùng preference version, không làm sống lại từ checkpoint/cache. Session delete orchestration T2 phải gọi Python deletion qua authenticated server path; fail-closed khi session Medusa deleted/expired dù cleanup chậm. Preference deletion không tự xóa authoritative commercial records. Memory eval reset từng scenario; không cross-user/held-out leakage.

## DoD và giới hạn

Offline tests: projection whitelist/type/version, proof tamper/cross owner/scope/expiry và budget bounds. Fresh verified unseeded PostgreSQL test DB: migration idempotence, replay/conflict, budget reserve/exhaustion/CAS, cross-user/sales/revision/version denial, immutable/latest, restart qua process mới, concurrent writers/reservations, deadline/TTL/delete/tombstone/purge, safe errors và no forbidden persisted fields. Owned DB phải cleanup và audit. Regression toàn Python + TS phù hợp; lint/types/package/source/dev DB audit; raw logs/ledger.

Không claim PY04 hoàn tất, LangGraph resume, live provider/UI, distributed lease/quota hoặc deployment từ storage evidence. T2 cần audit identity adapter, persisted budget integration trước tools/model, new leases + revalidation, cancellation/restart behavior và Medusa deletion coordination.
