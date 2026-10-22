# PL06-S2 public Python turn API

Session17 và user “tiếp tục” authorize design → implementation inline trong checkout hiện tại. Dừng checkpoint18; không worktree/subagents/Git integration hoặc đổi executor website.

## Luồng và quyền

`POST /store/ai/sessions/:id/turns` → Medusa publishable-key/customer auth → capability/session/channel workflow → process admission → bounded JSON → Python turn workflow S1 → safe projection/error. Parser mặc định tắt: installed Medusa2.19 `http/router.js` đặt bodyparser trước store authentication. Workflow S1 xác thực lại khi chạy và trước commit để chống TOCTOU.

Header `x-ai-session-capability`; customer từ cookie/JWT Medusa, channel từ publishable context. Body đóng `{requestId,expectedRevision,message}`; requestId ASCII1..128, revision0..60, message trim1..4000. JSON UTF-8 tối đa16384bytes/5s; application/json, không compression/query. Không nhận owner/channel/history/thread/run/fence/quota/digest. Sai quyền luôn trước đọc body; không downgrade invalid Authorization thành guest trên endpoint này. Session expiry410 chỉ sau đúng quyền; disabled/deleted/wrong scope401.

Success200 `{result:{reply,productIds,citations,traceId,usage},revision,replayed}`. Không trả nextState/receipt/authority/checkpoint/memory internals. History đọc qua session API đã có. Replay phải auth hiện tại và cùng requestId/revision/message chuẩn hóa.

## Lỗi và retry

JSON đóng `{code,retryable}`. Retryable nghĩa client có thể gửi lại **đúng requestId/body** để reconcile; không bảo đảm provider rerun/thành công. In-flight409 và process admission429 có Retry-After1/60. Conflict409, quota429, terminal409, expired410 không retry. Unknown500 `TURN_INTERNAL_ERROR` retryabletrue giúp lấy committed replay sau ACK-loss; không echo exception. Session/Turn name+code allowlist, AI code allowlist; unknown object không nhận tùy ý status/message. Transport invalid400/413/415/408 không retry. AI configuration503,network/upstream/invalidresult502,timeout504 có same-request retry; auth401/budget429 không retry.

Publishable-key failures xảy ra trong Medusa trước custom middleware; endpoint-specific final error handler chuẩn hóa chúng, set no-store. Không thay error contract route khác.

## Admission và giới hạn

S1 durable60distinct/session/7days +3native deliveries/request +20s original deadline giữ nguyên. Thêm process-local fixed-window120authenticated requests/min toàn cục và20/min/principal; principal trusted customer, guest trusted session. Map tối đa2048keys, hết cửa sổ xóa; full fail-closed. Cả malformed/replay vẫn tính admission, không hoàn tiền; trước Python. Đếm bằng monotonic clock, không body/capability/raw IP. Không tin forwarded headers. Đây là bounded local admission; không phải customer/session creation quota bền vững, IP/fleet limiter hoặc distributed concurrency. PL07/PL10 cần gateway/shared limiter trước triển khai public; S2 không claim production abuse resistance.

## Evidence và non-goals

Unit RED→GREEN contracts/error/stream/admission; real Medusa/PG/Uvicorn scripted graph public HTTP auth/invalid/replay/concurrent/quota/lost response/ACK/context/deletion/memory withdrawal. Native original counters/deadline/receipt dùng regression đã có; ghi rõ public stateless vs native workflow evidence. Tests fresh owned DB/no-dotenv; dev chỉ7catalogcounts read-only. Python network guard/source/SQL001002/models/migrations/dependencies/locks giữ nguyên. No key/data/live/held-out/seed/import/reset/devmigration/deploy/UI switch. Không stage answer/exactly-once billing. Save raw failures/ledger/resources/source-package/self-review/docs/session18/next prompt.
