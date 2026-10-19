# Public Python turn API — PL06-S2/P04-T2-S1

Cập nhật 12/10: PL07-S1 scoped trust/security engineering verified; memory/checkpoint `off`, BM25. [Security runbook](python-security-runbook.md), [session19/prompt UI](sessions/2026-10-12-19-pl07-s1.md). Tiếp P04-T3/PL08; chưa đổi website/dev migration. Các snapshots bên dưới giữ lịch sử.

11/10/2026: scoped engineering đã kiểm chứng. [Session18/prompt tiếp](sessions/2026-10-11-18-pl06-s2.md), [evidence](../evidence/2026-10-11-PL-06-S2.md), [design](../superpowers/specs/2026-10-11-pl06-s2-public-turn-design.md), [task plan](../superpowers/plans/2026-10-11-pl06-s2-public-turn.md). AI Python, Medusa/Next.js TypeScript; một Coordinator +Product/Support/Advisor. Memory/checkpoint mặc định `off`, BM25; chưa chuyển website sang Python.

Luồng: **client → Medusa publishable key/customer → capability/session/channel → admission → bounded JSON → S1 reserve/dispatch → Python → fresh validation/receipt → atomic commit → public response**. Parser riêng đảm bảo auth trước body. Thực thi nội bộ đọc [reservation runbook](python-turn-reservation-runbook.md).

## Gửi một lượt

`POST /store/ai/sessions/{sessionId}/turns`, không query. Headers `x-publishable-api-key`, `x-ai-session-capability`; customer dùng Medusa bearer hoặc session cookie. Không đưa capability vào URL/body. Guest vẫn phải có capability và publishable key đúng kênh. Supplied invalid Authorization không trở thành guest.

```json
{"requestId":"request_001","expectedRevision":0,"message":"Tìm áo size M"}
```

Chỉ3 fields trên, không owner/channel/sales/history/model/thread/run/quota/fence/digest. requestId 1..128 ASCII chữ/số/underscore/hyphen; revision 0..60; message trim1..4000 JavaScript characters. JSON UTF-8 tối đa16384 bytes, body deadline5 giây; `Content-Type: application/json` hoặc charset=utf-8; không compressed body. Session expires7 ngày; quota60 lượt distinct kể cả failed. Migration S1 chưa áp dev; không dùng route trên dev trước checkpoint migrate có kế hoạch và xác minh target. Đợt này chỉ DB test mới.

HTTP200 trả `{result:{reply,productIds,citations,traceId,usage},revision,replayed}`. `nextState` lấy qua authorized session GET khi cần; receipt/authority/memory internals không public. Cookie client giữ CSRF/CORS controls hiện tại của Medusa; browser/security acceptance bổ sung ở PL07/UI, không suy từ HTTP tests.

## Quy tắc retry của client

Giữ cùng requestId/body khi chưa biết outcome hoặc `retryable:true`; obey Retry-After, số lần retry/UI phải bounded. `retryable` chỉ có nghĩa được gửi lại cùng request để reconcile, không cam kết model chạy lại. Không tự sinh ID mới, đổi message/revision hoặc renew budget để “thử lại”. In-flight có thể đã commit; response-loss stateless có thể terminal. New ID chỉ khi người dùng chủ động tạo lượt mới sau khi đã hiểu trạng thái.

Nếu conflict, đọc lại session; nếu session/quota expired, UI cho biết cần phiên mới qua thao tác rõ ràng. Với terminal, không hiển thị câu trả lời chưa commit. Với auth lỗi, kiểm tra capability/login/key scope; không tự reset phiên hoặc bật memory.

| HTTP | code | retryable | Xử lý |
|---|---|---|---|
|400/413/415/408|TURN_INVALID_INPUT/BODY_TOO_LARGE/UNSUPPORTED_MEDIA/BODY_TIMEOUT (đều prefixTURN_)|false|Sửa request/transport; không upstream reservation|
|401|SESSION_UNAUTHORIZED hoặc auth|false|Kiểm tra quyền, không lộ existence/state|
|410|SESSION_EXPIRED/TURN_EXPIRED|false|Phiên hoặc deadline gốc đã hết|
|409|SESSION_REQUEST_CONFLICT/SESSION_REVISION_CONFLICT|false|Không đổi payload cùngID; đọc lại session|
|409|TURN_IN_FLIGHT|true|Retry-After1; cùngID/body|
|409|TURN_TERMINAL|false|Outcome failed/ambiguous, không tự rerun|
|429|TURN_QUOTA/SESSION_LIMIT/budget_exceeded|false|Giới hạn bền vững/budget|
|429|TURN_RATE_LIMIT|true|Retry-After60; admission process-local|
|429|rate_limit|true|Giữ cùngID, không bypass original budget|
|503|configuration|true|Service config chưa sẵn sàng; cùngID khi reconcile|
|504|timeout|true|CùngID; native có thể resume, stateless có thể terminal|
|502|network/upstream/invalid_response/invalid_output|true|CùngID; không echo candidate/raw exception|
|422|invalid_input/currency_mismatch/invalid_tool/truncated|false|Không tự retry hoặc override authority|
|500|TURN_INTERNAL_ERROR|true|CùngID để lấy committed replay nếu ACK mất|

Mọi lỗi JSON `{code,retryable}`, mọi response `Cache-Control:no-store`; không trả capability mới. Public result không phải bằng chứng chất lượng model nếu runtime dùng scripted/providerdouble.

## Admission và triển khai

Process fixed-window120 authenticated requests/phút global và20/phút/principal. Customer identity trusted từ Medusa, guest key từ phiên đã authorize. Guest đổi phiên/caller đăng nhập có thể đổi bucket; global cap vẫn cùngprocess. Replay/malformed count, không refund. Map bounded 2048/reset window; thực tếglobal 120 giới hạn số new keys/window. Không lưu IP/header/body/capability; không dùng x-forwarded-for do caller gửi.

Đây không phải distributed limiter, durable customer quota, session-create limiter hoặc deployment abuse acceptance. Restart/multipleworkers/window-edge làm giới hạn khác; PL07/PL10 cần gateway/shared limiter/concurrency/load test và proxy config. Python invocation vẫn giới hạn S1 original 20 giây/max 3 native deliveries; session expiration có thể ngắn hơn.

## Kiểm chứng có thể chạy lại

Tạo evidence dir trước. Runner xác minh DBname mới/role/host, random JWT/tooltokens test-only, preload chặn actual.env. Các fixtures trong DB test không là seed catalog dev. Chạy từ root:

```bash
rtk proxy corepack pnpm --dir apps/backend run test:unit -- src/lib/ai/__tests__/public-turn.unit.spec.ts
rtk proxy env AI_PYTHON_CHECKPOINT_MODE=off XDG_CONFIG_HOME=/private/tmp/medusa-pl06-s2-config AI_PYTHON_TEST_EVIDENCE_DIR=/Users/ngockhanh/Documents/my-medusa-store/docs/evidence/logs/2026-10-11-pl06-s2 corepack pnpm --dir apps/backend run ai:test:pipeline -- public-turn
rtk proxy env XDG_CONFIG_HOME=/private/tmp/medusa-pl06-s2-config AI_PYTHON_TEST_EVIDENCE_DIR=/Users/ngockhanh/Documents/my-medusa-store/docs/evidence/logs/2026-10-11-pl06-s2/regression-PY04T2 corepack pnpm --dir apps/backend run ai:test:pipeline -- python-checkpoint
rtk proxy env XDG_CONFIG_HOME=/private/tmp/medusa-pl06-s2-config AI_PYTHON_TEST_EVIDENCE_DIR=/Users/ngockhanh/Documents/my-medusa-store/docs/evidence/logs/2026-10-11-pl06-s2/regression-PY04T3-runtime corepack pnpm --dir apps/backend run ai:test:pipeline -- python-memory-runtime
```

19 public stateless HTTP; 22 native cases gồm 2 public cases về signed receipt/SIGKILL; 13 memory runtime gồm public withdrawal; 15 S1 DB +10 S1 fault +18 preference API +10 bridge +8 policy. Source/wheel mỗi loại 21 storage +5 native DB groups. Full TS 444/35 suites và Python 365; static/package/audits đạt. Raw SDK warnings giữ trong logs; read-only audit xác nhận không residual,dev 7 counts bằng 0.

Medusa agent skills/MCP docs chưa cài: task này kiểm chứng bằng installed source 2.19. Để tiện các bước backend sau có thể cài `medusa-dev` từ `medusajs/medusa-agent-skills` và official docs MCP `https://docs.medusajs.com/mcp`; không tự install trong đợt này. Next **PL07-S1 trust/security audit trước UI**, rồi P04-T3/PL08 chat/settings/browser E2E và public demo trên môi trường riêng; key/data thật cần trước live acceptance, không cần cho scoped engineering.
