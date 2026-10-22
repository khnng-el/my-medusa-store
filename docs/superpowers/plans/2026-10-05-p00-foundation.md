# P00 Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Thực hiện trực tiếp trong chat; không tự gọi subagent. Nếu người dùng yêu cầu delegation, áp dụng superpowers:subagent-driven-development phù hợp.

**Goal:** Chuẩn bị môi trường Medusa mới, chưa seed, có evidence để bắt đầu xây phần AI.

**Architecture:** Giữ starter chính thức và database phát triển mới. Cài dependency, cấu hình local, migration rồi kiểm chứng backend/Admin/storefront bootstrap; catalog và AI chưa được tạo ở bước này.

**Tech Stack:** Medusa 2.19.0, Next.js 15.5.21, pnpm 10.11.1, PostgreSQL 15+, Node `^20.19.0 || >=22.12.0`.

**Spec:** `docs/do-an-ai-multi-agent.md`; runbook `docs/implementation/phases/00-foundation.md`.

**Execution status (05/10/2026):** P00-T1/T2/T3 verified; xem evidence và progress. Checkpoint được lưu bằng tài liệu, chưa commit/push. Lint storefront còn lỗi baseline; DB `_clean` xác minh zero catalog. Không tự chạy lại các bước tạo DB/env và không tự chuyển P01.

## Global Constraints

- Data thật tìm/chọn sau; không seed catalog ở P00.
- Schema migration luôn có `--skip-scripts` vì starter đặt initial-data-seed trong migration scripts. Bootstrap key/channel chỉ cấu hình, không tạo region/catalog.
- Chỉ DB phát triển mới; không drop/reset database cũ.
- Không in/commit/copy secret từ `.env`; không lấy secret từ bản backup.
- Giữ package manager khai báo; không thêm lockfile thứ hai hoặc nâng Medusa mặc định.
- Không sửa generated output, migration cũ hoặc tắt Medusa ESLint rules.
- Evidence phải phân biệt runtime bootstrap với commerce E2E.
- User authorization của prompt P00 cho phép setup mới và migrations mới cần thiết; không cho phép thao tác phá hủy hoặc chạy giai đoạn khác.

---

## Task P00-T1: Workspace và dependency

**Files:** Read `package.json`, `pnpm-lock.yaml`, `AGENTS.md`, `apps/backend/package.json`, `apps/storefront/package.json`. Create `docs/evidence/YYYY-MM-DD-P00-T1.md`; update `docs/implementation/progress.md` khi thực hiện.

**Interfaces:** Consumes starter checkout. Produces installed pnpm workspace, evidence runtime/lockfile và đường dẫn checkout dùng cho task sau.

- [x] **Step 1: Xác minh đúng source và trạng thái**

```bash
rtk pwd
rtk git status --short --branch
rtk git rev-parse HEAD
rtk node -p 'require("./package.json").packageManager'
rtk node --version
rtk corepack pnpm --version
```

Expected: đúng repo, SHA được ghi, pnpm 10.11.1 hoặc runtime thực sự chọn được version khai báo. Nếu version khác thì chuẩn bị đúng version qua công cụ package manager được cài, không thay package.json để hợp thức hóa. Nếu cần isolated worktree, dùng skill using-git-worktrees và giữ đường dẫn source trong progress; không bỏ docs untracked.

- [x] **Step 2: Cài từ lockfile**

```bash
rtk corepack pnpm install --frozen-lockfile
rtk git diff -- pnpm-lock.yaml package.json apps/backend/package.json apps/storefront/package.json
```

Expected: exit 0 và không có thay đổi package/lockfile không được giải thích. Khi mạng/sandbox chặn, dùng quyền cần thiết theo policy; không đổi manager hoặc lấy node_modules cũ từ backup.

- [x] **Step 3: Ghi evidence và checkpoint**

Ghi Node/pnpm, exit code install, trạng thái lockfile và task tiếp theo. Chỉ commit những file mới của task đã review, khi đang ở branch hợp lệ; không `git add .` hoặc đẩy remote. Nếu cần stage/commit ngoài sandbox, dùng quyền đúng theo công cụ. Commit đề xuất: `docs: record clean foundation environment`.

## Task P00-T2: Database và cấu hình mới

**Files:** Read `.env.template` của backend/storefront và `medusa-config.ts`. Create local env từ template nếu chưa có; create `docs/implementation/local-setup.md`, evidence P00-T2. Không commit local env.

**Interfaces:** Consumes installed workspace. Produces DB phát triển mới, cấu hình local cần thiết và hướng dẫn không có credential; T3 dùng cấu hình đó.

- [x] **Step 1: Chọn DB mới và kiểm tra quyền tạo**

DB thực tế sau khắc phục migration auto-seed: `medusa_ai_dev_20261005_clean`; DB kiểm thử sau này `medusa_ai_test_20261005`. Tên `medusa_ai_dev_20261005` đã được dùng cho lần thử tự seed, không dùng lại. Nếu tên đã tồn tại, kiểm tra có đúng DB dành riêng đồ án và có data không; không reset hoặc coi nó trống mặc định. Chọn tên khác nếu không chắc và cập nhật bootstrap guard rõ ràng trước khi sử dụng.

Khi PostgreSQL local cho phép CLI theo tài khoản hệ điều hành:

```bash
rtk pg_isready
rtk createdb -h localhost medusa_ai_dev_20261005_clean
```

Chỉ chạy `createdb` khi xác minh tên chưa tồn tại. Nếu yêu cầu auth riêng, xử lý credential tại local qua công cụ an toàn; không truyền secret trong command/chat. Không tự lấy `DATABASE_URL` từ backup. Thiếu credential thì hỏi thông tin cách kết nối, không yêu cầu gửi mật khẩu trong chat.

- [x] **Step 2: Tạo cấu hình từ template nếu chưa có**

```bash
rtk cp -n apps/backend/.env.template apps/backend/.env
rtk cp -n apps/storefront/.env.template apps/storefront/.env.local
rtk git check-ignore apps/backend/.env apps/storefront/.env.local
```

Expected: local env không bị overwrite và đã ignore. Đặt `DATABASE_URL` trỏ DB mới tại local, dùng đúng PostgreSQL role đã xác minh thay vì mặc định tên login tiến trình shell; thay JWT/COOKIE secret mẫu bằng giá trị ngẫu nhiên local, không in ra. Giữ CORS cho local backend/storefront. Key thật được bootstrap riêng ở T3 khi cần Next khởi động; không giả lập key. Không tạo region/catalog để che dependency.

- [x] **Step 3: Ghi hướng dẫn và evidence**

`local-setup.md` ghi prerequisites, tên DB riêng không có credential, cách tạo env từ template, các lệnh root/backend, và trạng thái chưa seed. Không ghi secret. Xác minh env không nằm trong staged diff. Commit đề xuất chỉ docs: `docs: add clean local setup instructions`.

## Task P00-T3: Migration và runtime smoke

**Files:** Create `apps/backend/src/scripts/bootstrap-p00.ts` dùng core workflows để chuẩn bị key/channel cấu hình và ghi key vào env local, không in secret. Create evidence P00-T3; update local-setup/progress. Baseline compatibility fix chỉ sau root-cause evidence, không là refactor mặc định.

**Interfaces:** Consumes T2 env/DB mới. Produces schema đã migration, runtime smoke và danh sách khả năng chưa kiểm chứng; P01 dùng workspace sẵn sàng.

- [x] **Step 1: Migration đúng DB mới**

Xác minh đích kết nối bằng metadata an toàn, không in URL/credential. Từ `apps/backend`:

```bash
rtk corepack pnpm exec medusa db:migrate --skip-scripts
```

Expected: exit 0; `--skip-scripts` bỏ migration scripts, vẫn chạy schema/link migrations. Không chạy reset/drop flags, `db:migrate:scripts` hoặc seed. Kiểm tra zero products/region/inventory trên DB mới; exit 0 không đủ chứng minh nền sạch. Nếu CLI tự thực hiện thêm hành động, đọc output và ghi tác động thực tế.

- [x] **Step 2: Khởi động backend rồi kiểm tra bootstrap**

Từ root, một terminal/session riêng:

```bash
rtk corepack pnpm run backend:dev
```

Sau khi server báo listening, terminal kiểm tra riêng:

```bash
rtk curl --fail --silent --show-error http://localhost:9000/health
rtk curl --silent --show-error --output /dev/null --write-out '%{http_code}\n' http://localhost:9000/app
```

Endpoint `/health` phải xác minh theo docs Medusa 2.19; nếu không có, dùng endpoint bootstrap framework được tài liệu hỗ trợ và ghi rõ, không thêm health giả. Admin có thể redirect về login; xác minh trang thực sự load qua browser khi có tool. Chưa cần tạo admin account để chứng minh login hoàn chỉnh ở P00. Không lưu credential trong screenshot/evidence.

- [x] **Step 3: Storefront process và baseline checks**

Trước Next: từ backend chạy `rtk corepack pnpm exec medusa exec src/scripts/bootstrap-p00.ts`. Script chỉ cấu hình key/channel trên DB sạch, không tạo catalog; chạy lại và kiểm tra counts để chứng minh idempotency. Không in token hoặc dùng key từ backup. Medusa loader có thể tạo metadata key/channel mặc định; ghi counts thực tế.

Từ root, terminal riêng:

```bash
rtk corepack pnpm run storefront:dev
```

Ghi process/compile startup. Request trang có thể giới hạn do chưa có region/catalog: ghi đúng dependency, không seed để che lỗi. Giữ backend chạy khi Next build vì static params đọc Store API. Chạy build/lint baseline trong môi trường phù hợp, tránh tranh chấp build output với process dev đang ghi cùng thư mục; dừng chỉ các process do task tạo nếu cần.

```bash
rtk corepack pnpm --dir apps/backend run lint
rtk corepack pnpm --dir apps/backend run build
rtk corepack pnpm --dir apps/storefront run lint
rtk corepack pnpm --dir apps/storefront run build
```

Ghi từng exit code và nguyên nhân. Next lint/build có thể gặp lỗi vốn có hoặc dependency chưa seed; không báo all-pass, không tắt rule. Lỗi compatibility thực sự phải có kế hoạch sửa riêng trước khi coi môi trường sẵn sàng; dependency commerce chưa có là giới hạn được hoãn đúng P04, không blocker cho fixture AI P01.

- [x] **Step 4: Đánh giá cổng P00 và checkpoint**

Điền checklist runbook; ghi evidence/mock/DB/provider/E2E đúng mức. P00 không có live provider hoặc commerce E2E. Cập nhật task tiếp theo P01-T1 nếu nền phục vụ fixture/unit development đã sẵn sàng; không tự triển khai P01. Commit đề xuất: `docs: verify unseeded Medusa foundation`.
