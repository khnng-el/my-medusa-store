# P03 — Support/RAG và hội thoại phía server

> Scope/lịch cập nhật 06/10/2026: dùng [ROADMAP](../../../ROADMAP.md), [complete pipeline](../complete-pipeline.md), [master plan](../../superpowers/plans/2026-10-06-complete-pipeline.md) và [QA strategy](../testing-strategy.md). Lịch/quỹ giờ ghi dưới đây là kế hoạch ban đầu; evidence/tasks core được giữ, task mở rộng và agent gates theo master plan.

Lịch: ngày 13–16 / cuối tuần 5–6. Quỹ: 30 giờ. Phụ thuộc: P02; P00 DB mới cho module integration.

## Trạng thái thực thi 06/10/2026

P03-T1 verified offline: [retrieval và policy smoke](../../evidence/2026-10-06-P03-T1.md). [T2 persistence/migration](../../evidence/2026-10-06-P03-T2.md) và [T3 session HTTP](../../evidence/2026-10-06-P03-T3.md) đã kiểm chứng: 17 module/process + 12 HTTP tests, backend checks pass. DB dev catalog vẫn trống. Người dùng hoãn API key; live acceptance và UI pending. Task kế tiếp P04-T1.

## Luồng

Policy query → normalize/retrieve → passages có nguồn → Support tạo answer/citations → validator.

Session request → capability/identity verification → module service đọc trusted state → AI run → lưu user/assistant turns + nextState. Client không được gửi history để ghi đè authoritative history.

## Tasks/files

| Task | Files | Deliverable |
|---|---|---|
| P03-T1 | `retrieval/{normalize,bm25}.ts`, `adapters/fixture-knowledge.ts`, `agents/support.ts`, `prompts/support.ts`, `__tests__/retrieval.unit.spec.ts`, `__tests__/support.unit.spec.ts` | Retrieval nguồn/version và Support; cập nhật B0 cùng knowledge tool |
| P03-T2 | `modules/ai-conversation/{index,service}.ts`, `models/{conversation,message}.ts`, migration mới, `medusa-config.ts`, module tests | Conversation schema/module service và retention/idempotency |
| P03-T3 | `api/store/ai/sessions/route.ts`, middleware/session helpers theo framework, `integration-tests/http/ai-sessions.spec.ts` | Session ownership và load/update trusted context |

## Cách làm

1. Chốt retrieval lexical/BM25 cho fixture policies; viết test có oracle source/passages, Vietnamese normalization, no-match và text injection. Benchmark retrieval trên dev cases trước khi cân nhắc embeddings.
2. Support trả citations từ passage được cấp. Khi thiếu nguồn nói chưa có thông tin; không biến fixture policy thành cam kết cửa hàng thật. `demo` flag giữ tới UI output.
3. B0 và B1 cùng KnowledgeProvider/version, không cho B1 kho tốt hơn riêng để làm lệch comparison.
4. Tra Medusa module/model/service docs đúng 2.19.0, implement conversation và message qua module service. Không raw SQL/DB client trong backend.
5. Chốt guest capability và optional customer identity theo architecture. Capability random và hash server-side; giữ raw capability trong cookie HttpOnly qua storefront ở P04, không đưa vào transcript/log. ID đơn lẻ không đủ quyền.
6. Trusted conditions/message limits, retention và request idempotency có tests. Ghi quyết định retention trong local-setup/runbook; test duplicate request không tạo hai lượt.
7. Sinh migration mới bằng CLI, review rồi chạy chỉ trên DB phát triển/test mới. Không rewrite migration cũ.
8. HTTP tests: session thiếu/sai capability, session owner khác, client userId/history giả, quota/session expiration, update latest condition và no-leak trong response/log. Không gọi LLM thật trong mọi ownership test; thêm smoke provider riêng.

Combined giữ ceiling4 model attempts: Support retrieve theo policyQuery Coordinator, không gọi thêm model riêng; Advisor tổng hợp facts/quotes/passages. Policy-only gọi model decision và model final riêng của Support. Nguồn thiếu thì không tạo citation.

## Lệnh và kiểm chứng

Từ backend, sau khi module đã đăng ký đúng framework:

```bash
rtk corepack pnpm exec medusa db:generate ai_conversation
rtk corepack pnpm exec medusa db:migrate --skip-scripts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/retrieval.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/support.unit.spec.ts
rtk corepack pnpm run ai:test:modules
rtk corepack pnpm run ai:test:http
rtk corepack pnpm run lint
rtk corepack pnpm exec tsc --noEmit
```

Module identifier thực tế `ai_conversation`, folder `ai-conversation`; đã xác minh qua docs/types/CLI 2.19. Guarded runners sinh DB test mới và kiểm tra chưa tồn tại trước framework reset/drop. Không dùng runner mặc định chưa có DB guard. Migration `--skip-scripts` chỉ trên DB dev mới đã xác minh. Xem setup/evidence về lifecycle DB.

## DoD

- [x] Support có decision/retrieval/citation trong code và tests offline; đủ bốn vai trò, live pending.
- [x] B0/B1 dùng cùng policy retrieval và phiên bản dữ liệu.
- [x] Conversation tồn tại qua nhiều HTTP requests và module/Node process mới trên DB test; browser/full HTTP server restart walkthrough ở P04.
- [x] Ownership qua HTTP, idempotent/concurrent storage qua module DB. P04 thêm pre-model replay để tránh calls thừa.
- [x] Không đọc client history/userId tùy ý thành trusted identity/context.
- [x] RAG/failure/injection/unit và DB/HTTP tests có evidence riêng.
- [ ] Live dev conversations chạy; chưa báo UI Medusa E2E trước P04.

## Prompt thực hiện

```text
Thực hiện P03 theo docs/implementation/phases/03-rag-conversation.md.
Đọc architecture/contracts/P02 source, requirement matrix và progress/evidence.
Giải thích hai luồng retrieval-policy và session-owner trước khi implement.
Làm Support/RAG trên policy fixtures có source/version/demo; cập nhật B0 cùng knowledge tools.
Tạo custom ai-conversation module đúng Medusa 2.19, service/model và migration mới.
Lưu trusted history phía server, guest capability có ownership, idempotency và retention.
Không tin userId/history từ client, không log capability/key/PII, không raw SQL trong backend.
Sinh/review/migrate trên DB dev/test mới, không sửa migration cũ/reset DB cũ.
Chạy unit, module/HTTP ownership tests và live provider dev smoke; ghi rõ loại evidence.
Cập nhật progress, architecture decision và setup guide sau từng task.
Kết thúc với DoD P03; không tự triển khai P04.
```
