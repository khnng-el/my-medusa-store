# PL06-S1 — durable Medusa turn reservation

User “tiếp tục” sau session16 authorize S1 design/task plan và implementation trong cùng checkout, không routine approvals. Đây là thay đổi kiến trúc của luồng đã có. Giữ AI Python, một Coordinator +Product/Support/Advisor; Medusa/Next.js TypeScript. Không actual.env/key/held-out/provider-live/seed/dev migration/reset/deploy/webswitch/worktree/subagents/commit/push. Không đổi dependencies hoặc checkpoint SQL001/002/migrations cũ.

## Chọn phương án

Chọn ledger PostgreSQL trong Medusa conversation module, transaction khóa session trước execution. In-memory lock hiện tại chỉ bảo vệ một process; ledger bền vững cung cấp concurrency/quota/fence và recovery sau commit. Lưu candidate answer/evidence để tự commit lại sau crash cần reattest commerce/policy và original budget, thuộc reliability batch kế; S1 ghi ambiguity thay vì tự dùng kết quả chưa commit.

Luồng: auth/scope/replay → pin current context → atomic reserve → durable mark dispatch → Python graph với original deadline → fresh validation/authority → atomic messages+session+execution commit → response. Replay committed trước model/quota. Mỗi callback của lease main workflow kiểm tra reservation còn đúng fence/deadline.

## Storage và quyền

Thêm standalone `AiTurnExecution`/`ai_turn_execution` trong module hiện tại, không sửa old models. Fields: server-derived `aiexec_<sha256(sessionId,requestId)>`, conversation_id/request_id/request_hash/expected_revision, context_digest/native flag, status/fence/dispatch_count, started_at/deadline_at/owner_until/expires_at, trace_id và failure_code enum. Không raw message/result/credential/preferences/facts/quotes/policy/receipt. Conversation ID là existing session namespace; không thêm customer/email field. No public CRUD endpoint cho execution IDs/fences.

Context digest bind sales/state/prompt/config/policy generation/vector authority/memory envelope/checkpoint mode+runtime version. Bổ sung `session_digest` và nullable `memory_digest`: workflow gửi hash snapshot, module tính lại dưới session/preference lock tại reserve/dispatch/callback/commit. Hai hash này cho phép phát hiện context/consent drift ngay cả khi revision chưa tăng; không lưu snapshot plaintext. Auth trước lookup; same request khác input luôn conflict; drift của context/mode bị auth denial. Memory payload chỉ hash, không persisted vào execution. Committed replay là authorized history, không sinh answer mới theo preference.

Status `reserved`, `dispatching`, `recoverable`, `committed`, `failed`, `ambiguous`, `expired`. Session row lock serializes reservation/counting/commit/delete; execution row lock follows session để tránh đảo thứ tự. Schema generated bằng official Medusa CLI trên owned temp DB/project, dotenv preload; chỉ copy migration mới/canonical snapshot. Fresh test DB trước schema create, không dev write.

## Concurrency, quota và deadlines

Original turn window20s bắt đầu ở reservation, cap session expiry. `reserved` owner window5s; same-input reclaim sau window tăng fence, giữ start/deadline/charge. Active same-input hoặc request khác cùng session bị TURN_IN_FLIGHT. Mark dispatch kiểm tra fence/owner window rồi tăng dispatch_count và status trước HTTP.

Local durable quota60 distinct reservations/session trong retention7days, gồm failed/ambiguous; committed replay và cùng request native recovery không tạo charge mới. Tối đa3 deliveries/request (initial +2 native recoveries), tách khỏi original Python4model/6tool/1retry limits. Quota denial trước Python. Không per-IP/customer/global/distributed quota hoặc full public API acceptance.

LeaseRegistry nhận deadline cap; mỗi lần issue có issuedAt hiện tại, expiresAt không vượt original deadline. Native requestKey giữ nguyên, PY04 cumulative ledger/cursor/fence/receipt và runtime authority giữ nguyên. Stateless không tự execute lại request đã dispatch rồi mất phản hồi.

## Failure/recovery

- Reserved-before-dispatch crash: after5s same request reclaim fence mới trong original deadline; stale holder không dispatch/commit. Không refund quota hoặc cấp20s mới.
- Native Python transport network/timeout: mark recoverable nếu deadline còn hiệu lực. Same-input/context claim tăng fence, capped deliveries và dùng existing native request/budget; Python fence/budget ngăn bypass. Other failures terminal, no automatic model retry. Native recovery có thể từ chối nếu native run đang giữ claim/completed hoặc authority đổi.
- Stateless lost response/Medusa crash after dispatch: ambiguity; same request không gọi model mới. In-flight backend crash chưa có durable failure record chờ original deadline rồi thành ambiguous. S1 không tự reclaim một dispatched request khi chưa biết Python status.
- DB commit rollback: không messages/revision advance; durable failure recorded nếu DB reachable, ambiguity nếu outcome unknown. Commit và execution committed nằm cùng transaction.
- Commit success/response ACK loss: next authorized retry tìm committed message và replay; không model/charge. Failure recorder không ghi đè committed. Process reload đọc ledger/history từ DB.
- Deleted/expired session và withdrawal/context drift deny callbacks/resume/commit. Delete/expiry cleanup xóa execution rows trong cùng module transaction với conversation. Scheduling/backup/cleanup retry/deployment còn operational gates.

Error codes safe: TURN_IN_FLIGHT, TURN_TERMINAL, TURN_QUOTA, TURN_EXPIRED; existing SESSION_REQUEST_CONFLICT/auth/revision errors giữ. Failure metadata allowlist, không raw exceptions/inputs. API mapping các codes thuộc P04-T2/PL06-S2, không dựng public chat UI trong S1.

## Kiểm chứng và giới hạn

TDD pure context/window/transition tests, real PG reserve/CAS/fence/concurrency/quota/commit rollback/delete/expiry/process reload, real Medusa-Python HTTP model-double fault tests và AG04 preflight4branches/multi-turn; PY02/PY03S1/T2/T3 regressions. Keep pytest TCP/DNS guard. Source/package/runtime fingerprints/old schema/deps/dev7counts/resources/docs QA kiểm chứng cuối, giữ raw RED/warnings.

S1 có conservative recovery cho known states, không exactly-once upstream billing, không silent rerun stateless ambiguous hoặc reuse stale answer. Native+vector+memory full combination/live-model/held-out/UI/DEV-UAT/global quota chưa nghiệm thu. Stop ở session17, next scoped reliability/public API task cần user continuation.
