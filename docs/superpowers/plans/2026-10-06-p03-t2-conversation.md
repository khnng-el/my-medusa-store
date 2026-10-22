# P03-T2 — Conversation persistence Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans, thực hiện trực tiếp từng task và báo cáo evidence. Giữ checkout hiện tại cùng công việc chưa commit theo yêu cầu tiếp tục của người dùng.

**Goal:** Lưu phiên và nguyên lượt hỏi/đáp bằng Medusa module, chống ghi trùng/ghi đè và có retention.

**Architecture:** Module `ai_conversation` có AiConversation và AiMessage. Service dùng transaction decorator và row lock qua ORM được framework inject; không raw SQL/DB client trong backend. Auth được kiểm tra trước đọc state hoặc replay. HTTP thuộc T3, AI workflow thuộc P04.

**Tech Stack:** Medusa/framework/test-utils 2.19.0, PostgreSQL local, Corepack pnpm10.11.1, TypeScript/Jest.

**Spec:** `docs/implementation/phases/03-rag-conversation.md`, `docs/implementation/architecture.md`.

## Quyết định và ràng buộc

- Tiếp tục code local trên `feat/p00-foundation`, không reset/commit/push/đổi dependency hoặc lockfile.
- DB dev chỉ `medusa_ai_dev_20261005_clean`; migration luôn `--skip-scripts`, không seed catalog.
- Guest capability 32 random bytes; DB chỉ SHA-256. DTO không gồm hash hoặc customer ID. Phiên bound customer yêu cầu capability và authenticated customer ID đúng; không nhận identity từ client payload.
- Retention tuyệt đối 7 ngày từ tạo, không gia hạn bởi retry. Tối đa60 turns/120 messages; state history12 messages. Cleanup hourly, mỗi batch tối đa100 phiên, hard delete trong transaction.
- Session giữ sales context/configuration/prompt version cố định, revision tăng sau mỗi lượt committed. Không lock DB trong lúc gọi provider.
- `commitTurn({sessionId, credentials, requestId, expectedRevision, message, result})`: khóa row → xác thực/expiry → tìm replay cùng requestId → kiểm tra SHA-256 của message/revision và result schema → revision/quota → ghi2messages và state trong cùng transaction. Replay cùng input trả original result dù provider output thay đổi; input khác cùng ID trả conflict. Các lượt khác cùng revision chỉ một lượt thắng; caller phải tải lại state.
- History result không được ghi đè lịch sử: derive từ saved history + user message + assistant reply, lấy12 cuối. Conditions chỉ từ ChatResult validated phía server. Service không tiếp nhận client nextState trực tiếp qua HTTP.
- Generated unique indexes `(conversation_id, request_id, role)` và `(conversation_id, sequence)` bảo vệ DB. FK/cascade theo DML. Cleanup không dùng soft-delete để retention thực sự xóa nội dung.
- Không claim model quality/provider-live/UI-E2E từ DB tests.

## T2-A — Schema, session và DB test isolation

Files: `modules/ai-conversation/{index,service,contracts}.ts`, `models/{conversation,message}.ts`, `__tests__/service.spec.ts`, `integration-tests/ai-module-runner.cjs`, `medusa-config.ts`, backend scripts.

Interfaces: `openSession({sales,configurationId,promptVersion,customerId?})` trả `{session,capability}` (capability chỉ lúc tạo); `loadSession(id,{capability,customerId?})` trả safe DTO/state/revision/expiry.

- [x] Tạo runner sinh tên DB mới `medusa_ai_test_p03_<timestamp>_<random>`, kiểm tra chưa tồn tại qua psql. Set DB_HOST/PORT/USERNAME và DB_TEMP_NAME trước Jest import; module suite guard tên/host/role. Installed module runner refresh/drop **schema test**, không chạm dev DB.
- [x] Viết DB tests capability missing/wrong/notfound, bound customer, schema validation, persisted hash/safe DTO trước implementation. Tạo model/service skeleton; chạy RED với missing service methods.
- [x] Implement open/load; integration tests GREEN.

## T2-B — Atomic turns, retry và concurrency

Files: service/contracts và module suite.

- [x] Tests commit2messages, revision/state authoritative, duplicate sequential/concurrent, payload conflict, different requests same revision, failed validation/stale revision không lưu một nửa.
- [x] Implement transaction public/protected pair (`InjectManager`/`InjectTransactionManager`), `findOne("AiConversation",...,{lockMode:PESSIMISTIC_WRITE,refresh:true})` qua context manager; generated CRUD dùng cùng context.
- [x] Tests history12/quota60, expiry không đọc/replay, persistence khi module shutdown/reload kết nối mới.

## T2-C — Retention/migration/evidence

Files: job `jobs/ai-conversation-cleanup.ts`, generated migration, evidence/runbook/progress.

- [x] Test cleanup xóa expired messages/session nhưng giữ live sessions, bound batch. Implement service cleanup và hourly job.
- [x] `rtk corepack pnpm exec medusa db:generate ai_conversation`; đọc migration FK/indexes; chạy dev `db:migrate --skip-scripts` sau guard local target.
- [x] Module DB suite; toàn bộ AI unit regression; backend+eval tsc; backend lint/build. Save logs và SHA lockfile/source snapshot. Kiểm tra dev catalog vẫn0.
- [x] Cập nhật evidence/architecture/local-setup/progress và báo cáo task nhỏ. T3 tiếp theo: sessions HTTP ownership, no client history/userId, trusted state API; chưa có live key vẫn triển khai độc lập.

## Nguồn API đã tra

- [Service DB operations](https://docs.medusajs.com/learn/fundamentals/modules/db-operations)
- [Module testing](https://docs.medusajs.com/learn/debugging-and-testing/testing-tools/modules-tests)
- Installed `@medusajs/test-utils/dist/{module-test-runner,database,init-modules}.js` và framework2.19 decorators/DML. Installed module test runner refresh schema mỗi test, cleanup drop schema; initModules hỗ trợ shutdown/reload không tự xóa dữ liệu.

## Kết quả thực thi

Đã thực hiện và kiểm chứng các bước trong phạm vi task. Xem docs/evidence/2026-10-06-P03-T3.md và progress; live provider/UI còn pending, không thuộc bằng chứng DB/HTTP này.
