# Container staging/demo runbook (PL10-S1)

Ngày 15/10/2026. Local engineering container; **không phải hosted production**. Files ở [infra/staging](../../infra/staging/), thiết kế ở [spec](../superpowers/specs/2026-10-15-pl10-s1-container-design.md), evidence ở [logs/2026-10-15-pl10-s1](../evidence/logs/2026-10-15-pl10-s1/). Compose config hợp lệ không phải runtime acceptance; kết quả runtime nằm trong evidence.

## Thành phần và ranh giới

| Thành phần | Ghi chú |
|---|---|
| gateway (Caddy 2.10, pin digest) | Chỉ publish `127.0.0.1:8443` (TLS `tls internal`). Chỉ route `/store/*` và `/health`; `/internal`, `/app`, `/admin` trả 404. Body 64 KB, header 16 KB, đọc header 5 s, đọc body 10 s, upstream 60 s |
| backend (Medusa, node 22) + ai-service (Python 3.12) | Cặp sidecar: ai-service dùng chung network namespace của backend, nghe `127.0.0.1:9100`; Medusa gọi Python và Python gọi tools qua loopback. `sidecar.sh` thoát khi backend loopback mất ~10 s để restart policy gắn lại namespace mới |
| postgres 17.6, redis 7.2.10, qdrant 1.16.3 | Network `internal` (`internal: true`, subnet 10.250.10.0/24), volume riêng, pin digest, mem limit |
| Redis admission | `AI_ADMISSION_MODE=redis`: quota session/turn và slot đồng thời dùng chung; Redis lỗi thì fail closed (503 `configuration`). `AI_TRUSTED_PROXIES` chỉ tin IP gateway 10.250.10.250 |

Không copy `.env`, DB dev hoặc backup catalog. State (env, token, policy, fixture) nằm **ngoài repo**; không commit. Không auto-migrate/auto-seed lúc app start.

## Lệnh đã dùng (từ repo root)

```bash
# 1. Preflight: đĩa >= 10 GiB, cổng 8443 trống, inventory Docker baseline
df -h /System/Volumes/Data; lsof -nP -iTCP:8443 -sTCP:LISTEN; docker system df

# 2. Images (context repo root cho backend)
docker build -t pl10s1/ai-service:staging apps/ai-service
docker build -f apps/backend/Dockerfile -t pl10s1/backend:staging .

# 3. State ngoài repo: staging.env theo infra/staging/staging.env.template, secrets sinh mới (python secrets.token_hex),
#    policy-snapshot-v1 JSON demo; chmod 600. P=<project, dạng pl10s1<suffix>>
dc() { docker compose -p "$P" --env-file "$STATE/staging.env" -f infra/staging/compose.yaml -f infra/staging/compose.scripted.yaml "$@"; }
dc up -d postgres redis qdrant
dc run --rm --no-deps backend node_modules/.bin/medusa db:migrate --skip-scripts
infra/staging/mark-db.sh "$P"                                   # marker DB owned
infra/staging/apply-fixture.sh "$P" "$STATE/staging.env" "$STATE/fixture.json"   # guarded demo fixture
dc up -d

# 4. Kiểm tra
infra/staging/ready.sh "$P"                                      # health + readiness từng lớp
python3 infra/staging/gateway-check.py                           # TLS/body/header/slow/route
python3 infra/staging/http-check.py "$STATE/fixture.json" "$P" "$STATE/staging.env"   # admission + spoof + Redis down
python3 infra/staging/turn-check.py "$STATE/fixture.json"        # 1 turn/branch, replay
python3 infra/staging/fault-drill.py "$STATE/fixture.json" "$P" "$STATE/staging.env" services|midturn|data|rotate

# 5. Cleanup exact owned (label ai.owner=$P)
dc down -v; docker rmi pl10s1/backend:staging pl10s1/ai-service:staging; rm -rf "$STATE"
```

Lưu ý: `compose.scripted.yaml` thay model bằng harness scripted (`scripted_provider_app.py`); kết quả là engineering, không phải chất lượng model. Không dùng `docker compose scale` với sidecar.

## Thực tế vận hành đã học

- `docker kill` là dừng thủ công: restart policy không bật lại; thao tác start phải do operator.
- Backend restart làm sidecar giữ namespace cũ; `sidecar.sh` xử lý bằng tự thoát để restart policy gắn lại.
- Production DATABASE_URL cần `?sslmode=disable` với Postgres nội bộ không TLS.
- Medusa không đọc `REDIS_URL` trong cấu hình hiện tại ("fake redis" trong log); Redis ở đây chỉ phục vụ admission.
- Docker Desktop: mọi client từ máy host hiện cùng IP gateway bridge, không thể chứng minh tách IP từng client.
- Turn bị ngắt giữa chừng thành `ambiguous`; retry cùng requestId nhận 409 `TURN_IN_FLIGHT` rồi 410 `TURN_EXPIRED`, không commit đôi; người dùng gửi request mới.

## Chưa chứng minh (giữ pending)

Nhiều cặp backend+Python sau load balancer (cần sticky routing theo session hoặc durable lease authority), restart policy tự hồi phục khi crash thật, hosting/domain/TLS thật, capacity/load, active-concurrency slot qua HTTP, backup/restore/rollback (PL10-S2), CI (PL11), provider-live và chất lượng model.


## PL10-S2 — backup, restore, rollback, fallback (15/10/2026)

Evidence: [PL10-S2](../evidence/2026-10-15-PL-10-S2.md), [session23](sessions/2026-10-15-23-pl10-s2.md), [design](../superpowers/specs/2026-10-15-pl10-s2-restore-rollback-design.md). Local engineering only: same host, no encryption, no PITR, not disaster recovery.

| Việc | Lệnh (từ repo root) |
|---|---|
| State/stack mới (project `pl10s1*` hoặc `pl10s2*`, secrets mới) | `python3 infra/staging/make-state.py <state-dir> pl10s2src <gateway-port> <subnet-prefix> <backend-image> <ai-image> [policy-file]` |
| Backup (dump Postgres tại snapshot + snapshot Qdrant + manifest, không secret) | `python3 infra/staging/backup.py <project> <env-file> <out-dir>` |
| Restore vào target rỗng, owned, project khác | `python3 infra/staging/restore.py <backup-dir> <target-project> <target-env>` rồi `verify-restore.py` cùng tham số |
| Target bẩn sau restore bị ngắt | `python3 infra/staging/reset-target.py <target-project> <target-env> --yes` |
| Vector mode (E5 local offline) | thêm `-f infra/staging/compose.vector.yaml` và `PL10_E5_CACHE` vào env; index bằng `infra/staging/ingest.sh <project> <env> <policy.json> <channel> [--apply]` |
| Release manifest / quyết định rollback | `release_manifest.py ...`, `rollback-check.py <project> <known-good-backup-manifest> <candidate-manifest>` (exit 3 = restore vào DB mới) |
| Candidate thử nghiệm (migration tổng hợp, bản copy tạm) | `infra/staging/build-candidate.sh additive|breaking <tag> <tmp-dir>` |
| Fault drills restore/backup | `python3 infra/staging/restore-drill.py <backup-dir> <work-dir> <ai-image> <backend-image> <scenario>...` |
| Nhãn fallback | overlay `compose.scripted.yaml`: readyz `mode: scripted`, header `X-Provider-Mode: scripted` (gateway) |

Quy tắc đã chứng minh: restore chỉ vào DB rỗng của project owned khác nguồn, backup toàn vẹn (SHA256SUMS + manifest, mọi file manifest tham chiếu phải có), cùng Postgres major và Qdrant version, đủ đĩa (ước lượng), marker `pl10:<project>:restoring` trong lúc chạy; thất bại của pg_restore rollback toàn bộ; backup lỗi không để thư mục trông như hoàn chỉnh. Rollback không đảo migration: schema không tương thích thì restore backup vào DB mới và chạy bản known-good; ghi nhận mất các ghi sau backup (RPO). Readiness hiện KHÔNG phát hiện schema hỏng hay provider chết: deploy verification phải chạy một turn mỗi branch.

Tri thức: snapshot Qdrant cũ không làm tài liệu đã xóa tái xuất vì `readyz` và turn fail closed khi manifest index lệch policy hiện tại; re-index (`ingest --apply`) tạo cùng generation (content-addressed). Luật registry: mọi tài liệu cùng `sourceId` dùng chung version. "Đã xóa" nghĩa là không được phục vụ; passage cũ còn lưu dạng retired đến khi GC.

Pending: nhiều cặp backend+Python, restart-policy tự hồi phục khi crash, hiển thị nhãn mode và thông báo outage rõ ở storefront, readiness theo schema fingerprint, mã hóa/tách host cho backup, PL11 CI.
