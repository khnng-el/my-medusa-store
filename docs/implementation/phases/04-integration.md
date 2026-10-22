# P04 — Medusa adapters, endpoint và UI E2E

> Scope/lịch cập nhật 06/10/2026: dùng [ROADMAP](../../../ROADMAP.md), [complete pipeline](../complete-pipeline.md), [master plan](../../superpowers/plans/2026-10-06-complete-pipeline.md) và [QA strategy](../testing-strategy.md). Lịch/quỹ giờ ghi dưới đây là kế hoạch ban đầu; evidence/tasks core được giữ, task mở rộng và agent gates theo master plan.

Lịch: ngày 17–20 / tuần 7. Quỹ core ban đầu: 30 giờ, chưa gồm PL. Đầu vào: P03 sessions, PL-01, các AG/PL dependencies trong master plan; runtime/DB mới từ P00. Đầu ra: UI → endpoint → workflow → provider thật → commerce tools thật.

Cập nhật07/10: [S2 adapters](../../evidence/2026-10-07-P04-T1-S2.md) và [S3 Product branch/AG-01 engineering](../../evidence/2026-10-07-P04-T1-S3.md) đạt trên DB fixtures/provider scripted. P04-T1 public demo script dry-run/apply/manifest vẫn pending, cần target demo riêng; không lấy helper test thay script. P04-T2/T3 và live E2E chưa làm. Status thực tế ở progress.

## Luồng

Storefront chat → server action đọc HttpOnly session capability → SDK gửi request với publishable key và context hợp lệ → middleware/quota → session verification → ai-chat workflow → AI/tools → session persist → reply/cards/citations/trace ID.

MedusaAdapter thay FixtureAdapter ở nhánh commerce. Tool result vẫn theo contracts đã chốt, nên agent không cần biết tên dataset. Knowledge có thể vẫn là policy fixture có nhãn demo; báo cáo phải ghi rõ nguồn đó.

## Tasks/files

| Task | Files | Deliverable |
|---|---|---|
| P04-T1 | `adapters/medusa-{catalog,commerce}.ts`, `scripts/seed-ai-smoke.ts`, `scripts/ai-smoke.ts`, adapter integration tests | Tool thật trên fixture commerce mới |
| P04-T2 | `workflows/ai-chat.ts`, `workflows/steps/ai-chat-steps.ts`, `api/store/ai/chat/route.ts`, `api/middlewares.ts`, `integration-tests/http/ai-chat.spec.ts` | Endpoint/workflow thin route, scope/quota/deadline |
| P04-T3 | storefront `lib/data/ai-chat.ts`, `modules/chat/components/ai-chat/index.tsx`, main `layout.tsx`, local env template nếu cần | UI có cards/sources/error, session server-side, browser smoke |

## Data boundary của giai đoạn này

Chỉ tạo fixture commerce tối thiểu 3–5 sản phẩm và variants, price, stock, region, channel/key cần cho smoke trên DB test/demo riêng đã xác minh. Dùng workflows/module services; nguồn marker `ai-smoke-fixture`, cờ demo và manifest ID. Không dùng original full seed, không import dataset thật, không copy catalog/ảnh cũ. Script default dry-run và idempotent; mode apply chỉ dùng sau khi xác minh đúng DB test/demo riêng và khi thực hiện task integration. DB dev `_clean` giữ chưa seed; không tự chuyển đích sang DB dev từ prompt này.

Dry-run phải báo số record/tác động không có credential. Không mặc định xóa các record khác hoặc clear DB để đạt count. Publishable key và session capability được xử lý local, không commit/chat/log. Nếu chưa có DB test/demo được xác minh hoặc không được phép ghi fixture tại đích đó, tiếp tục phần code/test độc lập và ghi cổng live commerce chưa đạt; không báo đã E2E.

## Cách làm

1. Tra API Medusa 2.19: published products, channel filtering, QueryContext giá, inventory availability theo channel/location. Dùng module services/graph/workflows đúng API; không raw SQL.
2. Chốt conversion amount ở adapter bằng tests currencies có exponent khác nhau và unknown price. Không tái dùng giả định cents từ code backup.
3. Catalog queries bounded/filterable; không tải toàn bộ catalog mỗi request. Get-by-ID vẫn kiểm tra scope/status; requested IDs không tự cho phép truy cập ngoài channel.
4. Seed smoke fixture qua workflow đúng scope; verify marker/IDs và idempotency trên DB test/demo riêng. Ghi tool result evidence, không chỉ log script exit 0.
5. Workflow compose các step, route chỉ validate context/request/session và run workflow. Server-resolved channel phải thuộc publishable key context; region hợp lệ; auth errors trả code thân thiện trước LLM.
6. Thêm quota/rate limit theo owner/session và deadline; mô tả rõ implementation single-instance hay shared. Không tuyên bố production-wide rate limiting nếu chỉ in-memory một instance.
7. Storefront server action giữ secret/capability; component chỉ nhận dữ liệu cần hiển thị. JSON amount render bằng currency-aware formatter. Cards không suy diễn giá/stock từ prose LLM.
8. Tests/negative cases: unknown region, foreign channel, invalid capability, malformed body, quota exceeded, provider failure, tool error, no matches và currency mismatch. Upstream errors không trả headers/raw body.
9. Browser E2E tìm → hỏi tiếp → so sánh → policy citation → lỗi có kiểm soát. Ghi riêng provider/commerce/knowledge adapter và fixture status.

## Kiểm chứng

Từ backend, sau khi files đã tạo:

```bash
rtk corepack pnpm run ai:test:modules
# Chat/adapters suite mới: dùng safe ai:test:pipeline runner sau khi P04-T1 tạo và allowlist suite
rtk corepack pnpm run ai:test:http
rtk corepack pnpm run lint
rtk corepack pnpm exec tsc --noEmit
rtk corepack pnpm run build
```

Integration suites chỉ DB test riêng. Chạy fixture dry-run/apply và smoke qua scripts đã được ghi command thực tế ở `local-setup.md`; không truyền secrets bằng CLI. Từ storefront chạy lint/typecheck/build theo scripts hiện có, phân tích lỗi vốn có thay vì tắt checks. Browser walkthrough thật là evidence riêng.

## DoD

- [x] Medusa adapters đọc đúng published/status/channel/region/price/availability — S2/S3 DB fixtures evidence; chưa live E2E.
- [ ] Seed smoke mới có dry-run/idempotency/source marker; không tác động DB cũ.
- [ ] Endpoint/workflow có ownership/scope/quota trước provider.
- [ ] UI có session/cards/citations/demo labels/loading/error và trace ID.
- [ ] Tests negative paths và browser E2E với LLM/commerce thật có evidence.
- [ ] Knowledge fixture còn giả lập được ghi rõ; không nói data là thương mại thật.
- [ ] Dữ liệu và contracts phiên bản đủ để đóng băng thực nghiệm P05.

## Prompt thực hiện

```text
Thực hiện P04 theo docs/implementation/phases/04-integration.md và contracts hiện tại.
Đọc AGENTS.md, architecture, requirement matrix, progress và evidence P00–P03.
Tra docs Medusa 2.19 trước code adapter/workflow/session middleware.
Viết MedusaCatalog/Commerce adapters, ai-chat workflow/endpoint và UI chat tối thiểu.
Authorization giai đoạn này gồm dry-run và tạo fixture commerce tối thiểu trên DB test/demo riêng
sau khi xác minh đích. Không seed toàn bộ starter, import dataset thật, xóa record khác
hoặc dùng lại catalog/key/code backup. Fixture phải có marker/demo và idempotent.
Xử lý publishable key/channel/region/ownership/quota bằng server context trước gọi LLM.
Giữ session capability ở HttpOnly cookie qua server action; không log/copy secret.
Kiểm chứng giá/currency/availability bằng tool thật, tests và browser E2E provider thật.
Ghi đúng loại adapter/data còn giả lập, cập nhật evidence/progress/setup.
Đọc dependencies PL/AG/QA và testing-strategy trước chạy.
Hoàn thiện từng role theo master plan; không chạy toàn bộ P04 nếu prerequisite chưa đạt.
Kết thúc với cổng P04; không tự chạy held-out/P05.
```
