# CI runbook (PL11-S1)

Trạng thái 19/10/2026: **local-CI reproduction đạt; actual CI run đạt 20/10/2026** (run 39291037671, commit dd55b1b, 3/3 job). Design: [spec](../superpowers/specs/2026-10-15-pl11-s1-ci-design.md). Evidence: [PL-11-S1](../evidence/2026-10-19-PL-11-S1.md).

## Cấu trúc

- Mỗi job là một script trong `scripts/ci/`; workflow `.github/workflows/ci.yaml` và harness local gọi cùng script nên không lệch nhau.
- `scripts/ci/ledger.json`: danh sách lệnh, phân loại an toàn, số test tối thiểu (backend unit 489, storefront unit 8, pytest 418) và các job **không** nằm trong CI mặc định kèm lý do.
- `scripts/ci/snapshot-tree.sh <dir>`: chép tracked + untracked-not-ignored, loại `.env*` (giữ `.env.template`), cache và state; ghi manifest sha256.
- `scripts/ci/local-ci.sh <snapshot> <logdir> node|python|db`: chạy job trong container sạch (image Node/Python/Postgres pin digest), cài có mạng rồi **ngắt mạng** (`docker network disconnect`) trước khi chạy test; mọi container gắn label `ci.owner=pl11-s1`.
- `scripts/ci/negative-checks.sh <snapshot> <workdir>`: kiểm tra các cổng thực sự chặn (chỉ dùng bản copy).

## Job

| Job | Script | Nội dung | An toàn |
|---|---|---|---|
| node | install/static/unit/docs | `pnpm install --frozen-lockfile`; backend tsc + `medusa lint`; storefront lint **phạm vi AI**; backend unit; storefront unit; docs links; quét dạng credential | offline sau cài, không DB |
| python | install/python | `uv sync --frozen` (uv 0.12.5); pytest, ruff, mypy | offline sau cài, không DB |
| db | db | Postgres service riêng; runner an toàn chạy `foundation adapters product advisor memory-cases` | DB tạo mới theo run, runner tự dọn |
| db-python | install/db-python | Postgres service + `uv sync --frozen`; 11 suite khởi động service Python (uvicorn) thật với provider double loopback: `python-bridge python-policy python-memory turn-reservation public-turn python-checkpoint python-memory-runtime turn-reservation-runtime memory-python python-b2 python-b2-native` (154 test) | DB tạo mới theo run, process Python do test tự dừng, không Docker/Qdrant/trình duyệt/model tải về |

Chạy local (từ repo root, Docker chạy, image đã pull theo digest trong `local-ci.sh`):

```bash
scripts/ci/snapshot-tree.sh /tmp/ci-snap
CI_RUN_ID=x1 scripts/ci/local-ci.sh /tmp/ci-snap /tmp/ci-logs node python db
docker ps -aq --filter label=ci.owner=pl11-s1 | xargs docker rm -f -v   # dọn đúng owned, kèm -v
```

## Quyết định và hạn chế cần giữ

- **Storefront lint**: `next lint` toàn bộ đỏ do code starter upstream (`cart.ts`, `language-select`...). CI gate chỉ lint đường dẫn thuộc dự án (`src/lib/ai-ui`, `src/modules/chat`, route assistant, `ai-chat.ts`, nav); lint đầy đủ chạy dạng INFORMATIONAL, không làm fail job.
- **Không có trong CI mặc định** (xem `ledger.json`): `storefront-ui` (Playwright), `telemetry` (Docker/Langfuse), knowledge/vector/Qdrant/E5, Playwright e2e, provider-live. Các suite Python còn lại đã vào job `db-python`. Provider-live là manual opt-in, credential và budget riêng, không dùng `secrets.*` trong workflow này.
- **Runner DB** buộc `localhost:5432`, role Postgres = tên user OS, không mật khẩu. Local harness dùng user `root` trong container; hosted workflow dùng `POSTGRES_USER=runner` (user của runner Ubuntu) và dựa vào `psql` có sẵn trên image runner (đã kiểm chứng trên runner thật qua các run của job `db`/`db-python`).
- **Offline** chỉ chứng minh ở harness local; runner hosted không ép được egress.
- **Actual CI run**: remote `mine` = `khnng-el/my-medusa-store` (private), `origin` vẫn là upstream Medusa. Chỉ claim CI pass cho commit đã có run thật; commit mới cần run mới. Actual CI run (20/10/2026): https://github.com/khnng-el/my-medusa-store/actions/runs/39291037671, pull_request, commit dd55b1b4de1868d3e288f560e0396d259abb02d2, success cho 3 job (node, python, db); repo private khnng-el/my-medusa-store, PR #1.
- Action pin theo SHA, tra bằng `git ls-remote` và kiểm `using: node24` trong `action.yml`: `actions/checkout` v7.0.1, `actions/setup-node` v7.0.0 (đặt `package-manager-cache: false` để không cache ngầm), `actions/setup-python` v7.0.0 (20/10/2026; thay v4.2.2/v4.4.0/v5.6.0 đang bị GitHub ép chạy Node 24 kèm cảnh báo). Chỉ chọn bản >= 2 tuần tuổi. `update.yaml` là workflow thủ công của upstream, không đụng tới.
- **Không cache phụ thuộc** (đã đo, xem [PL-11-S3](../evidence/2026-10-20-PL-11-S3.md)): cache kho pnpm khôi phục mất 13-20 giây, gần bằng phần cài đặt tiết kiệm được, và lần miss tốn thêm 8-10 giây để lưu; chênh lệch nhỏ hơn dao động giữa các lần chạy. `uv sync --frozen` chỉ 3-6 giây nên không cache. Nếu sau này cache lại, nhớ cache của GitHub theo ref: lần chạy PR chỉ đọc cache tạo ở chính PR đó hoặc ở nhánh mặc định.
- Test chạy Node 22.23.3 trong container, máy dev là Node 24.19.0; không phát hiện khác biệt kết quả.
- **Phụ thuộc mạng ngoài**: bước cài corepack/pnpm cần `registry.npmjs.org`. Ngày 22/10/2026 một sự cố tạm thời (HTTP 503 ở `/pnpm/10.11.1` trên runner) làm hai job đỏ qua bốn lần chạy lại rồi tự hết; không có thay đổi mã. Sự cố lặp lại trong cùng buổi nên `enable_pnpm` nay thử lại tối đa 5 lần với backoff 15, 30, 45, 60 giây (có test với corepack giả); chưa có nguồn dự phòng nếu registry hỏng lâu hơn (backlog BL-22). Khi gặp 503 ở bước cài, kiểm tra registry trước khi tìm lỗi trong mã.
- Dọn container luôn dùng `rm -f -v`: volume anonymous của Postgres sẽ rò nếu thiếu `-v` (đã xảy ra một lần trong S1 và được dọn).
