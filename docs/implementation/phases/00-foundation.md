# P00 — Thiết lập nền Medusa sạch

> Scope/lịch cập nhật 06/10/2026: dùng [ROADMAP](../../../ROADMAP.md), [complete pipeline](../complete-pipeline.md), [master plan](../../superpowers/plans/2026-10-06-complete-pipeline.md) và [QA strategy](../testing-strategy.md). Lịch/quỹ giờ ghi dưới đây là kế hoạch ban đầu; evidence/tasks core được giữ, task mở rộng và agent gates theo master plan.

Lịch: ngày 1–3 / tuần 1. Quỹ dự kiến: 20 giờ. Đây là giai đoạn đầu tiên; chưa làm agent và chưa có dataset.

## Mục tiêu và luồng

Checkout đã khôi phục → dependency đúng pnpm → cấu hình local/DB phát triển mới → migrations → backend/Admin bootstrap → storefront process → ghi evidence. Chưa seed nên chưa có region/catalog để nghiệm thu trang mua sắm; không báo storefront commerce đầy đủ đã chạy.

Kết quả P00 ngày 05/10/2026: xem [local setup](../local-setup.md), [evidence T3](../../evidence/2026-10-05-P00-T3.md) và [progress](../progress.md). Nền bootstrap đạt; lint storefront còn lỗi baseline. Dùng `corepack pnpm` đúng 10.11.1. **Migration bắt buộc `--skip-scripts`**, vì lệnh không có cờ tự chạy initial-data-seed của starter. Publishable key/channel cấu hình được bootstrap riêng, không tạo region hoặc catalog.

Đọc [kế hoạch thao tác P00](../../superpowers/plans/2026-10-05-p00-foundation.md), [architecture](../architecture.md) và AGENTS.md trước khi thực hiện.

## Task và file

| Task | Hành động | File/đầu ra |
|---|---|---|
| P00-T1 | Git, Node, pnpm, workspace, install frozen lockfile | Evidence môi trường; lockfile không đổi ngoài dự kiến |
| P00-T2 | DB mới, cấu hình local an toàn, ghi hướng dẫn setup | `docs/implementation/local-setup.md`; `.env`/`.env.local` chỉ local |
| P00-T3 | Migration, backend/Admin smoke, storefront bootstrap, lint/build baseline | `docs/evidence/YYYY-MM-DD-P00-T3.md`; progress |

P00-T3 bổ sung `apps/backend/src/scripts/bootstrap-p00.ts` để tạo/tái sử dụng cấu hình key/channel cho Next khởi động, chỉ hỗ trợ DB phát triển sạch được chỉ định. Đây là setup cần thiết do storefront checker bắt buộc key, không phải AI feature hoặc catalog seed.

Không thay package/version để che lỗi starter. Nếu cần sửa compatibility thực sự, tạo issue/ghi evidence, giải thích nguyên nhân và sửa phạm vi nhỏ sau kiểm chứng; không kéo tùy biến cũ vào.

## Tài liệu Medusa trước lúc viết integration

Medusa agentic skills và docs MCP chưa có trong danh sách công cụ của phiên lập kế hoạch. Bổ sung chúng sẽ giúp kiểm chứng route/workflow/module API đúng version, giảm việc đoán API. Khi môi trường hỗ trợ marketplace tương ứng, cách cài được hướng dẫn trong AGENTS.md:

```text
/plugin marketplace add medusajs/medusa-agent-skills
/plugin install medusa-dev@medusa
```

Docs: [Medusa agentic skills](https://docs.medusajs.com/learn/introduction/build-with-llms-ai/agentic-skills), [Medusa docs MCP](https://docs.medusajs.com/learn/introduction/build-with-llms-ai/mcp-server). MCP endpoint: `https://docs.medusajs.com/mcp`. Không tự sửa cấu hình app/plugin hoặc cài công cụ toàn máy khi người dùng chỉ yêu cầu triển khai repo; dùng docs/installed package đúng version nếu chưa kết nối được. Docs mới hơn cần đối chiếu Medusa 2.19.0 trước khi áp dụng.

## Definition of Done

- [x] Xác định Git SHA/dirty changes, package manager và Node engine phù hợp.
- [x] Dependency cài thành công đúng lockfile, không có lockfile thứ hai.
- [x] DB phát triển mới được chọn rõ và khác DB cũ; không drop/reset DB cũ.
- [x] Local env có biến cần thiết; không in/commit secret; `.env.template` là tài liệu mẫu.
- [x] Migration chạy trên DB `_clean` mới, không seed/import trên DB đang dùng. Sự cố tự seed DB tạm được ghi tại evidence T3.
- [x] Migrations dùng `--skip-scripts`; Store API/counts trên DB đang dùng xác minh zero catalog, ghi rõ mọi sự cố trước đó.
- [x] Backend endpoint health được kiểm tra theo Medusa 2.19 đã cài; trang Admin bootstrap được kiểm tra.
- [x] Storefront khởi động; giới hạn do chưa có region/catalog ghi rõ.
- [x] Baseline lint/build chạy và lỗi vốn có được ghi đúng; không tắt Medusa rules.
- [x] Evidence/progress cập nhật, chưa tick các giai đoạn AI.

Không coi health là đủ cho commerce. P04 chịu trách nhiệm smoke catalog/price/inventory/UI trên fixture mới.

## Prompt thực hiện

```text
Thực hiện P00 của đồ án AI multi-agent trong dự án hiện tại.
Đọc AGENTS.md, docs/README.md, ROADMAP.md, docs/implementation/progress.md,
docs/implementation/phases/00-foundation.md và
docs/superpowers/plans/2026-10-05-p00-foundation.md.
Giải thích ngắn thứ tự và tác động, rồi thực hiện P00-T1 đến P00-T3.
Dùng pnpm đã khai báo, bảo toàn dirty files. Chỉ dùng DB phát triển mới;
không kết nối/reset DB cũ, không lấy env/key/code từ backup.
Không seed catalog, tải data hay làm agent. Credential chỉ xử lý local và không in ra chat.
Migration luôn dùng --skip-scripts; lệnh mặc định có thể tự seed starter.
Bootstrap publishable key/channel cấu hình bằng script P00 sau khi xác minh đúng DB sạch;
không tạo region/product/inventory/admin account. Ghi đúng mọi tác động ngoài dự kiến.
Kiểm tra docs Medusa 2.19 trước API/CLI chưa rõ; dùng skills/MCP Medusa nếu có.
Sau mỗi task ghi evidence thật và cập nhật progress. Chạy baseline lint/build phù hợp,
phân biệt lỗi starter với thay đổi mới. Không báo commerce storefront hoàn chỉnh khi chưa có data.
Kết thúc bằng DoD đã đạt/chưa đạt, blocker cụ thể và prompt P01 tiếp theo.
Không tự triển khai P01.
```
