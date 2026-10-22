# PL06-S1 — Giữ chỗ và phục hồi lượt chat

Cập nhật 12/10: PL07-S1 scoped trust/security engineering verified; memory/checkpoint `off`, BM25. [Security runbook](python-security-runbook.md), [session19/prompt UI](sessions/2026-10-12-19-pl07-s1.md). Tiếp P04-T3/PL08; chưa đổi website/dev migration. Các snapshots bên dưới giữ lịch sử.

11/10/2026: S1 đạt kiểm chứng engineering cục bộ. [Evidence](../evidence/2026-10-11-PL-06-S1.md), [session17/prompt S2](sessions/2026-10-11-17-pl06-s1.md), [design](../superpowers/specs/2026-10-11-pl06-s1-reservation-design.md), [task plan](../superpowers/plans/2026-10-11-pl06-s1-reservation.md). Một Coordinator + Product/Support/Advisor, AI Python; Medusa/Next.js TypeScript. Memory/checkpoint mặc định `off`, retrieval BM25.

Luồng: xác thực owner/channel và tìm replay → pin context → transaction giữ chỗ → đánh dấu dispatch trước HTTP → Python xử lý trong thời hạn gốc → xác thực fresh authority/evidence → transaction lưu messages + revision + execution → trả kết quả. Nếu kết quả đã commit nhưng response mất, request sau đọc lịch sử mà không gọi model.

## Hai nơi lưu, hai trách nhiệm

Medusa PostgreSQL giữ `ai_turn_execution`: quyền thực thi và quota của request bên cạnh session/history. Python PostgreSQL checkpoint giữ cursor/counters của LangGraph khi chế độ `postgres` được bật. Qdrant giữ knowledge index. Không dùng checkpoint thay Medusa session hoặc dùng Qdrant lưu transcript/preferences.

Migration mới [Migration20261011145309.ts](../../apps/backend/src/modules/ai-conversation/migrations/Migration20261011145309.ts) do CLI Medusa sinh trong copied project/DB test riêng. Không sửa models/migrations cũ hoặc SQL001/002. **S1 chưa migrate database phát triển**; migration mới chỉ được áp dụng trong database test. Khi mở API/demo ở batch sau phải chốt target/config/migration riêng; không chạy seed. Medusa agent skills/MCP docs chưa có trong phiên này; nên kết nối trước batch viết public API.

Ledger lưu ID từ hash session/request, input hash, revision, context/session/memory digests, mode, status/fence/delivery count, trace ID, timestamps và safe failure code. Không lưu raw input, candidate answer, capability/JWT/key, preference payload, facts/quotes/passages hoặc native receipt. Hai digest session/memory được module tính lại dưới transaction; đổi prompt/consent mà revision chưa tăng vẫn bị từ chối.

## Trạng thái và giới hạn

| Trạng thái | Ý nghĩa | Cùng request được xử lý thế nào |
|---|---|---|
| reserved | Có quyền, chưa đánh dấu gửi HTTP | Trong owner window trả in-flight; hết owner window có thể reclaim với fence mới |
| dispatching | Đã đánh dấu trước gửi HTTP, outcome chưa biết | Không reclaim tự động; chờ kết quả hoặc hết original deadline |
| recoverable | Native transport network/timeout, còn quyền/thời gian | Explicit retry cùng input/context mới tăng fence và dùng native run cũ |
| committed | History/revision/ledger đã commit atomic | Replay history sau xác thực, không model/charge mới |
| failed | Lỗi đã biết hoặc validation từ chối | Không chạy lại cùng request |
| ambiguous | Không biết outcome upstream, không có kết quả đã commit | Không tự redispatch cùng request |
| expired | Reserved chưa dispatch nhưng hết original window | Không gia hạn hoặc thực thi cùng request |

- 20 giây bắt đầu khi Medusa reserve; cap session expiry. Quyền giữ chỗ chưa dispatch dài tối đa5 giây. Reclaim không cấp20 giây mới.
- 60 distinct reservations/session trong retention7 ngày; failed/ambiguous vẫn tính. Replay và native resume cùng request không charge thêm. Đây là local durable quota theo phiên, chưa phải customer/IP/global quota hoặc distributed abuse control.
- Tối đa3 HTTP deliveries/request native (initial +2 recoveries), riêng với giới hạn Python4model/6tool/1retry. Ngân sách Python tích lũy, không reset theo delivery/fence.
- Session lock trước execution lock; preference lock được giữ khi kiểm tra memory trong transaction. Đồng thời chỉ một request giữ quyền thực thi theo phiên.
- Lease callback thuộc main workflow mang claim server-side; tools/execution-authority/memory-authority kiểm tra fence/status/deadline/current context trước cấp quyền. Không đưa execution IDs/fence ra browser/model.

## Failure boundary

Crash trước dispatch: reclaim reserved sau owner window, giữ cùng charge/start/deadline. Backend crash sau mark dispatch không có failure record: S1 bảo thủ chờ original deadline, chuyển ambiguous khi request tiếp theo kiểm tra; không khẳng định đã gửi HTTP hay đã dùng model chỉ từ dispatch_count. `dispatch_count` đếm delivery permissions đã đánh dấu; HTTP/model attempts quan sát riêng trong tests.

Python SIGKILL có network outcome ghi được: native trở thành recoverable; retry dùng cùng requestKey/inputDigest/native run, proof mới có expiry không vượt Medusa deadline gốc. Native có thể từ chối nếu run đang giữ owner/completed hoặc current authority đổi. Stateless mất response trở thành ambiguous và không chạy graph mới cùng request.

DB commit lỗi: transaction rollback messages/revision/ledger; nếu DB còn hoạt động, workflow ghi terminal failure. Nếu không ghi failure được, giữ dispatching rồi deadline xử lý ambiguity. Error recorder không che lỗi gốc và không đổi trạng thái committed. S1 không staging/reuse candidate answer hoặc cung cấp exactly-once external billing; recovery/operations bổ sung cần thiết kế riêng.

Delete/expiry cleanup xóa execution cùng conversation trong transaction. Preference disable/delete là lifecycle riêng; consent drift chặn callback/resume/commit. Cleanup service đã có; scheduler retry/backup/deployment còn operational gates.

## Chạy lại kiểm chứng

Từ repo root, tạo thư mục evidence test trước khi chạy. Runtime PostgreSQL local cần reachable; dùng fresh random allowlisted DB của runner, dotenv preload và config tạm. Không dùng dev DB hoặc actual.env.

```bash
rtk proxy corepack pnpm --dir apps/backend run test:unit -- src/lib/ai/__tests__/turn-reservation.unit.spec.ts
rtk proxy env AI_PYTHON_CHECKPOINT_MODE=off XDG_CONFIG_HOME=/private/tmp/medusa-pl06-s1-config AI_PYTHON_TEST_EVIDENCE_DIR=/Users/ngockhanh/Documents/my-medusa-store/docs/evidence/logs/2026-10-11-pl06-s1 corepack pnpm --dir apps/backend run ai:test:pipeline -- turn-reservation
rtk proxy env AI_PYTHON_CHECKPOINT_MODE=off XDG_CONFIG_HOME=/private/tmp/medusa-pl06-s1-config AI_PYTHON_TEST_EVIDENCE_DIR=/Users/ngockhanh/Documents/my-medusa-store/docs/evidence/logs/2026-10-11-pl06-s1 corepack pnpm --dir apps/backend run ai:test:pipeline -- turn-reservation-runtime
```

15 DB tests,10 real HTTP fault tests; hồi quy10PY02/8policy/20native/18preferenceAPI/13memory-runtime. Native SIGKILL tests quan sát một Medusa charge, fence1→2, dispatch1→2, cùng start/deadline và Python cumulative receipt. AG04 preflight covers bốn nhánh/current-input/preference-conflict/auth/expiry/delete; chưa là live routing quality hoặc full native+vector+memory application acceptance.

**Cập nhật đợt18:** PL06-S2/P04-T2-S1 public Python API đã đạt scoped engineering. [Runbook public API](python-public-turn-runbook.md), [session18/prompt security](sessions/2026-10-11-18-pl06-s2.md), [evidence S2](../evidence/2026-10-11-PL-06-S2.md). Tiếp PL07-S1 trust/security trước UI, rồi chat/preferences/browser E2E → Langfuse/Docker/readiness/restore/CI → data có license/model-live/fair eval → report/demo/release. Dừng checkpoint18; chưa đổi web hoặc áp migration dev.
