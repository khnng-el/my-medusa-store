# PL10-S1 — Design và task plan: container staging/demo riêng

Ngày 15/10/2026. Trạng thái: **đã duyệt và thực hiện T0-T10 ngày 15/10/2026; xem [session22](../../implementation/sessions/2026-10-15-22-pl10-s1.md).** Nguồn: staging-release.md, python-security-runbook.md (mục "Quyết định vận hành cho PL10"), session21.

## 1. Hiện trạng đã audit (15/10/2026)

- Branch `feat/p00-foundation`, HEAD `b08e6d9`, 51 mục dirty/untracked (giữ nguyên, không commit).
- Docker 29.3.1 chạy, RAM 8,2 GB, **không có container nào chạy**; đĩa trống **~12 GiB** (gate host >= 10 GiB sát ngưỡng).
- Chưa có Dockerfile nào cho backend, ai-service hay storefront. Chỉ có `compose.knowledge.yaml` (Qdrant) và `infra/observability/compose.json` (Langfuse profile PL09).
- Image cache có Langfuse, postgres:17.6, redis:7.2.10, qdrant v1.16.3; không có Redis/gateway cho PL10.
- Docker còn tài nguyên của dự án khác (volumes/networks `ai-voice*`, `yhct-*`, ...): không đụng.
- Giới hạn đã biết (python-security-runbook): admission/lease process-local, chưa an toàn khi multi-worker/restart/fleet.

## 2. Phạm vi S1 và ngoài phạm vi

Trong S1 (local, namespace owned `pl10s1-<ts>`):
1. Dockerfile ai-service (Python 3.12, uv frozen) và backend Medusa; storefront chỉ nếu đủ đĩa/RAM.
2. Compose staging: Postgres riêng, Qdrant riêng, Redis riêng, ai-service, backend, edge gateway; network `edge` và `internal` tách.
3. Readiness thật theo dependency (DB, Qdrant, Redis, service-to-service), migrate `--skip-scripts`, không auto-seed.
4. Gateway: TLS (cert tự ký local), giới hạn body/header/timeout trước auth, trusted-proxy chỉ subnet đã xác minh, forwarded headers ghi lại, app không tin IP từ header người dùng.
5. Shared admission bằng Redis atomic counters (session creation/customer/guest/IP/global) và bounded active-request concurrency; **fail closed** khi Redis lỗi.
6. Callback routing: ưu tiên chứng minh sticky routing về tiến trình sở hữu lease; nếu không đủ thì ghi blocker và thiết kế durable authority, không scale worker tùy ý.
7. Fault/restart/persistence: kill ai-service/Redis/Qdrant, restart, volume giữ dữ liệu, service-token rotation.
8. Fixture catalog chỉ vào DB staging đã verify đích; provider là scripted HTTP.

Ngoài S1: restore/rollback (PL10-S2), CI (PL11), hosted deploy, key/.env thật, provider-live, đụng DB dev hoặc Qdrant dùng chung, đổi executor, commit/push.

## 3. Quyết định thiết kế

- **Một gateway** (Caddy hoặc nginx, pin digest; chọn khi kiểm tra cache/dung lượng). Chỉ gateway publish cổng, bind `127.0.0.1`. Python và callback nằm network `internal`, không có route ra edge.
- **Tokens riêng** cho Medusa->Python (`AI_SERVICE_TOKEN`) và Python->Medusa tool (`AI_MEDUSA_TOOL_TOKEN`); sinh mới trong state file local ngoài repo, có rotation test (token cũ bị từ chối sau rotate).
- **Limiter**: module Python/TS dùng Redis Lua/INCR+EXPIRE atomic; fixed-window có burst, ghi nhận giới hạn này; giữ limiter process-local hiện tại làm lớp thứ hai cho dev. Redis down => 503 an toàn, không bỏ qua giới hạn.
- **Lease affinity**: lease hiện process-local, nên S1 chạy backend 1 worker/instance cho đường callback và chứng minh restart không tạo double-commit (đã có reservation DB); multi-worker chỉ khi có bằng chứng sticky hoặc durable authority. Shared limiter không thay thế việc này.
- **Migration/seed**: app start không tự migrate/seed; script riêng, chạy sau preflight kiểm tra DB URL trỏ namespace owned.
- Không thêm agent/framework; giữ Python 3.12/FastAPI/LangGraph, Corepack pnpm 10.11.1, uv frozen/offline, RTK.

## 4. Task plan (bite-sized, mỗi task có verification)

| Task | Nội dung | Files dự kiến | Verification / DoD |
|---|---|---|---|
| T0 | Preflight: đĩa >= 10 GiB, RAM, loopback ports trống, inventory baseline Docker | `infra/staging/preflight.sh`, evidence | Receipt JSON; không tạo tài nguyên nếu thiếu đĩa (có thể cần dọn image của chính dự án, hỏi user) |
| T1 | Dockerfile ai-service + test build | `apps/ai-service/Dockerfile`, `.dockerignore` | Build frozen/offline, import smoke, non-root, image size ghi nhận |
| T2 | Dockerfile backend (Medusa build) | `apps/backend/Dockerfile` | Build thành công, `medusa build` output trong image, không `.env` trong layer |
| T3 | Compose staging + env mẫu (`.env.template`) | `infra/staging/compose.yaml`, `.env.staging.template` | `compose config` hợp lệ; label owner; mem_limit; network tách; **chỉ là config, chưa tính acceptance** |
| T4 | Readiness: endpoint/health kiểm tra DB/Qdrant/Redis thật | `api.py`, route backend health, tests | RED test fail khi dependency down, GREEN khi up; runtime check qua compose |
| T5 | Redis limiter + concurrency, fail closed | module limiter Python + TS, tests | Unit + 2 worker integration: vượt quota bị chặn chung; Redis down => 503 |
| T6 | Gateway TLS/proxy/timeouts | `infra/staging/gateway/*` | curl: body quá lớn/header lớn/slow bị cắt trước auth; spoof X-Forwarded-For không đổi IP limiter; HTTP không-TLS bị từ chối |
| T7 | Migrate/fixture staging có guard đích | `infra/staging/migrate.sh`, fixture script | Guard từ chối DB không thuộc namespace; fixture chỉ vào DB owned; dev 7 counts = 0 |
| T8 | Scripted E2E qua gateway (1 luồng mỗi branch) + callback routing | integration script | Turn hoàn tất qua gateway; callback tới đúng process; ghi blocker nếu multi-worker chưa an toàn |
| T9 | Fault/restart/persistence/rotation | integration script | Kill/restart từng service: safe error, phục hồi, volume giữ dữ liệu, token cũ bị từ chối |
| T10 | Cleanup + audit + docs | docs/session22, evidence, ROADMAP, progress | Exact owned resources đã xóa; shared names khớp baseline; dev SELECT 7 counts 0; link docs; dừng checkpoint S1 |

Thứ tự: T0 -> T1/T2 -> T3 -> T4 -> T5 -> T6 -> T7 -> T8 -> T9 -> T10. Mỗi task: báo đã làm / ý nghĩa / evidence / gap / next; giữ raw failures.

## 5. Rủi ro và blocker cần user quyết

1. **Đĩa 12 GiB** quá sát: build 2 image + Postgres/Redis/Qdrant/gateway có thể vượt. Cần cho phép dọn image/cache **của chính dự án** (vd. `langfuse/*` ~4 GB nếu không còn cần) hoặc giải phóng đĩa ngoài.
2. **Storefront** có đưa vào container S1 không? Đề xuất: không, gateway chỉ cần backend + ai-service; storefront chạy ngoài container.
3. **Gateway**: Caddy (cấu hình TLS ngắn gọn) hay nginx (phổ biến, nhiều tài liệu). Đề xuất Caddy.
4. Callback multi-worker có thể không đạt acceptance trong S1; khi đó ghi pending/blocker thay vì tuyên bố đạt.
5. Staging local không chứng minh hosting hay production capacity.

## 6. Cập nhật 15/10/2026 (sau T0-T3)

- **Phát hiện**: `fixed_base_url` (medusa_tools.py) chỉ cho phép `http` trên loopback, còn lại phải `https`. Vì vậy hop Medusa<->Python không thể là `http://ai-service:9100` trên network Docker. Quyết định S1: **ai-service chạy sidecar chung network namespace với backend** (`network_mode: service:backend`), hai bên gọi nhau qua `127.0.0.1`. Hệ quả tích cực: callback luôn về đúng tiến trình sở hữu lease (affinity theo cặp). Hệ quả: scale = nhân cả cặp; load balancer phải sticky theo cặp hoặc cần durable authority (vẫn là blocker multi-worker của T8).
- Gateway Caddy 2.10 pin digest; chỉ route `/store/*` và `/health`, admin/internal trả 404; mạng `internal` có `internal: true` (không egress).
- Đĩa: sau `builder prune -a` (được duyệt) còn ~11 GiB; image langfuse chưa đụng.

## 7. Cập nhật sau T8

- Python bind `127.0.0.1` trong sidecar (compose command), probe từ container khác: `backend:9100` bị từ chối.
- Provider scripted nằm ở `infra/staging/scripted_provider_app.py` + overlay `compose.scripted.yaml`; code production không đổi. Kết quả chỉ là bằng chứng engineering, không phải chất lượng model.
- Affinity cho nhiều cặp backend+Python vẫn là blocker mở (lease process-local); S1 chỉ chứng minh một cặp.
