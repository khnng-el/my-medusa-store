# Local setup P00 đã kiểm chứng

Ngày: 05/10/2026. Checkout `/Users/ngockhanh/Documents/my-medusa-store`, nhánh `feat/p00-foundation`. Đây là hướng dẫn nền P00 chưa seed catalog. P01 hiện có implementation/offline evidence, live pilot chưa đạt; xem [AI runbook](../../ai-evals/README.md) và [progress](progress.md).

## Môi trường

- Node `v24.19.0`, đáp ứng engine dự án.
- pnpm **10.11.1 qua Corepack**. Lệnh pnpm mặc định trên máy là 11.25.0, nên dùng `rtk corepack pnpm ...` cho dự án này.
- PostgreSQL local **17.11**, localhost:5432.
- DB đang dùng: **`medusa_ai_dev_20261005_clean`**.
- Backend `.env` và storefront `.env.local` chỉ local, mode 0600, đã ignore. Không copy từ backup, không đưa credential/key vào tài liệu hoặc chat.

## Vì sao phải có `--skip-scripts`

Medusa 2.19 `db:migrate` mặc định chạy các migration scripts, bao gồm `src/migration-scripts/initial-data-seed.ts` của starter. Script này tạo region, sản phẩm và tồn kho. Muốn giữ nền trống phải luôn dùng:

```bash
# Từ apps/backend
rtk corepack pnpm exec medusa db:migrate --skip-scripts
```

Cờ này đã kiểm tra trong CLI và implementation Medusa 2.19 được cài. Nó bỏ migration scripts, vẫn chạy schema migrations và sync links. Không dùng `db:migrate:scripts`, `backend:seed` hoặc chạy `initial-data-seed.ts` ở P00/P01.

Lần thử migration không có cờ đã tự tạo 4 sản phẩm và 1 region trong DB tạm `medusa_ai_dev_20261005`. DB đó được giữ nhưng **không còn được cấu hình hoặc dùng bởi dự án**. Đã chuyển sang DB `_clean` mới và kiểm chứng zero catalog. Không drop/reset database cũ hoặc database tạm.

## Cài lại dependency

Từ root:

```bash
rtk corepack pnpm --version
rtk corepack pnpm install --frozen-lockfile
```

pnpm báo ignored optional dependency build scripts; CLI/build/runtime cần cho P00 đã kiểm chứng thành công mà không tự approve toàn bộ scripts. Nếu môi trường mới gặp lỗi native package, chẩn đoán package cụ thể, không bật tất cả scripts hoặc đổi lockfile mặc định.

## Cấu hình và bootstrap

Khi setup mới, xác minh DB mới trước khi tạo; không chạy reset nếu tên đã tồn tại. Tạo local env từ template nếu chưa có, đặt DATABASE_URL/DB_NAME tại local cho đúng tài khoản PostgreSQL và DB riêng, thay JWT/cookie secret mẫu bằng random secret không in ra.

Storefront cần publishable key thật ngay cả khi chưa có catalog. Script bootstrap tạo/tái sử dụng **key và sales channel cấu hình**, liên kết chúng và ghi key trực tiếp vào `.env.local`; không in key, không tạo region/product/variant/inventory/admin account.

```bash
# Từ apps/backend, sau schema migrations có --skip-scripts
rtk corepack pnpm exec medusa exec src/scripts/bootstrap-p00.ts
```

Script có guard chỉ cho DB local `_clean` đang dùng và catalog trống; chạy lại đã kiểm chứng không tăng số key/channel. Nếu cần DB mới với tên khác ở giai đoạn tái lập, xác minh DB đó trước và cập nhật guard một cách rõ ràng; không bỏ guard hoặc dùng database backup để vượt kiểm tra.

Medusa loader cũng khởi tạo một số metadata mặc định như key/channel. Số cấu hình sau bootstrap là 2 API keys, 2 sales channels; product/variant/region/inventory/stock location vẫn bằng 0. Đây không phải catalog seed.

## Chạy local

Mỗi app ở một terminal riêng. Dùng per-app command để luôn chạy đúng Corepack version:

```bash
# Terminal backend: cd apps/backend
rtk corepack pnpm run dev
```

```bash
# Terminal storefront: cd apps/storefront
rtk corepack pnpm run dev
```

- Backend: `http://localhost:9000/health` trả `OK`.
- Admin: `http://localhost:9000/app` chuyển tới `/app/login`, form Welcome to Medusa đã kiểm tra bằng browser.
- Storefront: `http://localhost:8000`, process Ready; `/favicon.ico` và `/dk` trả HTTP 200 trong smoke.
- Store API bằng publishable key local: `/store/regions` và `/store/products` trả 200 với danh sách rỗng.

Chưa có region/catalog nên chưa nghiệm thu chọn vùng, giá, tồn kho, giỏ hàng hoặc checkout. Trang HTTP 200 không chứng minh commerce E2E. Fixture commerce thật trên DB mới thuộc P04.

## Lint, typecheck và build

Từ backend:

```bash
rtk corepack pnpm run lint
rtk corepack pnpm exec tsc --noEmit
rtk corepack pnpm run build
```

Từ storefront:

```bash
rtk corepack pnpm run lint
rtk corepack pnpm exec tsc --noEmit --incremental false
rtk corepack pnpm run build
```

Backend lint/typecheck/build đã đạt. Storefront typecheck và build đã đạt, nhưng **lint chưa đạt**: 10 lỗi baseline ở cart/language selector và 3 warnings hook. Chưa sửa phần checkout ngoài scope AI hoặc tắt rules. Chi tiết tại evidence T3.

Storefront build cần backend đang chạy vì các route generateStaticParams đọc Store API. Lần chạy khi backend chưa khởi động lỗi ECONNREFUSED; chạy lại với backend sống đã exit 0. Next config upstream bỏ type/lint trong build, nên kết quả typecheck và lint độc lập ở trên là bắt buộc; không coi build pass là mọi check pass.

Không chạy Next build đồng thời với Next dev ghi cùng `.next`. Khi cần build lại, dừng process dev do mình tạo rồi build, sau đó khởi động lại.

## Evidence và trạng thái

Xem [P00-T1](../evidence/2026-10-05-P00-T1.md), [T2](../evidence/2026-10-05-P00-T2.md), [T3](../evidence/2026-10-05-P00-T3.md) và [progress](progress.md). P03 đã bổ sung DB test isolation/session module theo hướng dẫn dưới; provider-live vẫn pending.

## Conversation và integration tests P03

Module identifier `ai_conversation` (folder `ai-conversation`). Migration `Migration20261006065239.ts` đã apply vào `_clean`, không seed. Khi thêm model migration mới:

```bash
# Từ apps/backend, xác minh DATABASE_URL local _clean trước thao tác
rtk corepack pnpm exec medusa db:generate ai_conversation
rtk corepack pnpm exec medusa db:migrate --skip-scripts
```

Không sửa migration đã chạy. Generated migration có FK cascade và unique indexes. Ai session retention tuyệt đối 7 ngày, 60 lượt hỏi/đáp, history AI 12 messages. Job `ai-conversation-cleanup` chạy đầu mỗi giờ, hard-delete tối đa 100 expired sessions/messages; nếu backlog nhiều sẽ cần tăng số batch sau đo thực tế. Expired session bị từ chối ngay cả khi job chưa xóa. Lịch job chưa được nghiệm thu bằng việc chờ một giờ thật.

Chỉ chạy suites qua guarded wrapper:

```bash
rtk corepack pnpm run ai:test:modules
rtk corepack pnpm run ai:test:http
```

Mỗi lần runner tạo tên `medusa_ai_test_p03_<UTC timestamp>_<random>`, check cả DB và template chưa tồn tại bằng psql; chỉ localhost:5432 và role OS (`ngockhanh` hiện tại), không password. Cần psql trong PATH, local role có quyền tạo DB và kết nối PostgreSQL. Guard trước Jest không cho suite chạy với DB dev/original/default. Nếu role/môi trường khác, điều chỉnh guard rõ ràng sau xác minh DB target; không bỏ guard.

Medusa module runner refresh/drop schema của DB test giữa tests; giữ lại DB rỗng. HTTP runner snapshot/restore và drop DB/template riêng khi suite xong. Installed HTTP runner gọi schema migrations/links, không starter migration seed scripts. HTTP fixtures chỉ region/channel/customer/key trong DB test, không catalog hoặc dữ liệu thật. Một probe riêng đọc state trong tiến trình Node mới, capability qua stdin; không ghi capability vào artifact/log.

Sessions API chưa có UI. POST chỉ nhận sales context tồn tại/đúng currency/channel thuộc publishable key; DB dev chưa có region nên không tự tạo session demo với ID fixture giả. GET cần capability header và identity nếu bound customer. Capability cấp một lần qua header, JSON không có secret; P04 server action nhận header và đặt HttpOnly cookie. Không gửi capability/key vào chat hoặc curl CLI/log. State update không nhận history/userId tùy ý từ client.

[Evidence P03-T2](../evidence/2026-10-06-P03-T2.md), [T3](../evidence/2026-10-06-P03-T3.md): 17 DB/process + 12 HTTP + 124 AI unit tests, backend checks pass. Test-utils restore có connection-reset logs/VM warning; xem giới hạn trong evidence. Chưa provider-live, browser E2E hoặc storefront lint acceptance.

## Pipeline foundation P04-T1-S1 — 07/10/2026

Chạy từ `apps/backend` qua runner có guard:

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- foundation
```

Không truyền mode cũng chọn `foundation`. Hiện allowlist gồm `foundation`, `adapters`, `product` và `knowledge`; `knowledge`, đường dẫn suite và flags tùy ý bị từ chối. Cần psql trong PATH, PostgreSQL local localhost:5432 và role OS có quyền tạo DB. Trong sandbox chặn TCP, cần quyền chạy local theo công cụ; không đổi guard hoặc lấy DB dev làm fallback.

Runner tự cấp `medusa_ai_test_p04_<UTC14digits>_<8hex>`, kiểm tra DB/template chưa tồn tại rồi override DB environment/test mode/schema. Hai biến PGSERVICE/PGSERVICEFILE được bỏ khỏi môi trường con, không đặt chuỗi rỗng. Guard chạy trước framework runner trong suite. Medusa test-utils2.19 migrate core/modules/links và boot app, không chạy starter seed script; snapshot/restore/drop chỉ DB test và template được cấp. Khi run lỗi/timeout, kiểm tra các tên test đã log trước mọi cleanup; không drop DB dev hoặc tên không xác minh.

Đã đạt 4 foundation integration tests và 203 unit tests; backend lint/typecheck pass. Suite chỉ ghi một region thử nghiệm trong DB test, không catalog. Kiểm tra read-only xác nhận catalog/session dev đều0 và DB test/template đã dọn. Warnings restore/forceExit và giới hạn tại [evidence](../evidence/2026-10-07-P04-T1-S1.md).

## Medusa adapters P04-T1-S2 — 07/10/2026

Chạy từ apps/backend:

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- adapters
```

Mode adapters có21case, fixture5sản phẩm marked-demo chỉ trong DB mới được runner cấp. Guard kiểm tra mỗi lần fixture helper chạy; lần gọi thứ hai tái dùng records. Không có public demo seed command. Không truyền DB dev, suite path hay arbitrary Jest flags. Giá region/quantity, scope published/channel, variants, budget và stock được kiểm chứng; [mapping](medusa-adapter-mapping.md).

S2 đạt230unit +21adapter DB +4foundation; types/lint/syntax pass; dev7counts0 và5test DBs/templates đã dọn. [Evidence](../evidence/2026-10-07-P04-T1-S2.md). Kết quả S1 phía trên là lịch sử của batch01. S3 đã được user xác nhận và thực hiện ở batch04 phía dưới; [nhật ký S2](sessions/2026-10-07-03-p04-t1-s2.md) giữ evidence lịch sử. Không seed dev để tạo demo.


## Product flow S3 / AG-01 engineering — 07/10/2026

Chạy từ apps/backend, trên fresh guarded test DB:

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- product
```

Suite23cases dùng fixtures S2 với createMedusaContext và B1 Coordinator/Product/Advisor/validator thật; chỉ model boundary scripted. Guard và allowlist không nhận arbitrary flags hoặc caller DB names. Runtime factory yêu cầu caller tự cấp provider/knowledge/state/sales/budget/telemetry, không đọc key hoặc mặc định fixture policy trong production.

Đạt231unit +23Product DB +21adapter +4foundation, lint/types/syntax; dev7counts0,4test DBs/templates đã dọn. [Evidence](../evidence/2026-10-07-P04-T1-S3.md), [trace records](../evidence/logs/2026-10-07-p04-t1-s3/product-acceptance.jsonl). Traces metadata không có prompts/arguments/raw errors; envelope traceId và handoff task/parent correlation. Không tính scripted outputs thành model accuracy/live E2E.

PL-03-S1 đã được user xác nhận và thực hiện ở đợt05 phía dưới; [S3 session](sessions/2026-10-07-04-p04-t1-s3.md) giữ lịch sử. Public demo fixture script dry-run/apply/manifest giữ pending ở P04-T1, cần DB demo riêng đã xác minh trước API/UI; không gọi suite test để seed dev. Ở cuối S3 chưa triển khai Qdrant/Docker stack; cập nhật S1 phía dưới. LangGraph/Langfuse vẫn pending.


## Knowledge ingestion/Qdrant PL-03-S1 — 07/10/2026

Chạy từ apps/backend:

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:index:knowledge
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- knowledge
```

Preview chỉ dry-run; --apply bị chặn configuration trước network đến S2 real provider. Knowledge mode khác foundation/adapters/product: không allocate PostgreSQL, mà tạo owned Qdrant1.16.3 container với loopback port/namespace ngẫu nhiên và finally ownership-check cleanup. Cần Docker daemon và pinned image cache; [runbook](knowledge-index-runbook.md) có command pull/version/guard/limits.

Đạt275unit +13real Qdrant (embedding test double) +23Product/21adapter/4foundation regression; types/lint/syntax/Compose config pass. Dev7counts0; owned containers và3DBs/templates đã dọn. [Evidence](../evidence/2026-10-07-PL-03-S1.md). Không semantic quality, real embedding/provider-live/UI hoặc persistent Docker deployment. [compose.knowledge.yaml](../../compose.knowledge.yaml) mới config-validated; không tự startup/seed demo.

Tiếp theo PL-03-S2 real embedding/apply/GC/lifecycle, chờ xác nhận theo [đợt05/prompt](sessions/2026-10-07-05-pl03-s1.md). Env template AI_QDRANT_* và AI_EMBEDDING_MODEL dành cho cấu hình S2, chưa tự nối runtime chat/CLI apply. Không import data sản phẩm.

## PL-03-S2 local E5/index lifecycle — 07/10/2026

[Runbook](knowledge-index-runbook.md), [evidence](../evidence/2026-10-07-PL-03-S2.md), [đợt06/prompt PL-04](sessions/2026-10-07-06-pl03-s2.md). Backend có @huggingface/transformers3.8.1, ONNX CPU q8 pinned5artifact/checksums (~135.4MB) trong ignored .cache. Prepare explicit tải weights; inference offline không API key. CLI default preview no network/writes; --apply/--gc với demo scope/owner guard, không adopt foreign collection. Env template candidate chưa được chat/CLI consume.

315unit/19Qdrant, actual semantic CLI10policies/fault/restart và23Product/21adapter/4foundation đạt; types/lint/backend+Admin build pass. DB dev7counts0, owned test resources dọn. Model/image cache giữ; persistent Compose service không khởi động. Single-host lock/retired GC không là multi-host CAS, orphan recovery hoặc backup/restore. Tiếp theo PL-04 benchmark/fallback; chat UI/vector wiring/LLM-live vẫn pending. Các sections S1 phía trên là lịch sử đợt05; --apply gate của S1 đã được thay bằng CLI S2, dùng runbook hiện tại.
