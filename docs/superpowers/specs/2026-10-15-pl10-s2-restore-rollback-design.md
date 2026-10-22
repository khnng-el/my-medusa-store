# PL10-S2 — Design và task plan: backup, restore, rollback, fallback

Ngày 15/10/2026. Trạng thái: **đã duyệt và thực hiện T0-T8 ngày 15/10/2026; xem [session23](../../implementation/sessions/2026-10-15-23-pl10-s2.md).** Thay đổi so với plan: bổ sung forwarder loopback cho Qdrant (vector store chỉ nhận origin loopback), `reset-target.py`, preflight file/đĩa trong restore và target drill dùng một lần. Nguồn: [staging-release](../../implementation/staging-release.md) (mục Rollback), [container-runbook](../../implementation/container-runbook.md), [session22](../../implementation/sessions/2026-10-15-22-pl10-s1.md), [knowledge-index-runbook](../../implementation/knowledge-index-runbook.md), python-vector-runbook.

## 1. Hiện trạng đã audit (15/10/2026)

- Branch `feat/p00-foundation`, HEAD `b08e6d9`, 53 mục dirty/untracked (giữ nguyên, không commit). Docker 29.3.1 chạy, 9 container cũ đều Exited của dự án khác, 0 tài nguyên `pl10`, cổng 8443 trống.
- Đĩa trống **17 GiB**. Image của S1 đã bị xóa khi cleanup: build lại backend (~1,5 GB) và ai-service (~0,6 GB) cộng build cache tạm (~4 GB, prune sau).
- Có sẵn: `infra/staging` (compose, gateway, drills, guard/fixture), cache E5 local (129 MB, `apps/backend/.cache/ai-models`) nên chế độ vector chạy được offline; image postgres 17.6, redis, qdrant 1.16.3 đã có trong cache Docker.
- Migrations module `ai-conversation`: 3 file (06/10, 09/10, 11/10) + migrations core Medusa; **không có lịch sử git cho các file này** (untracked), nên không dựng được "app phiên bản cũ" từ git.
- Chưa có: backup/restore script, manifest phiên bản, kiểm tra checksum, rehearsal rollback, nhãn fallback.

## 2. Phạm vi S2 và ngoài phạm vi

Trong S2 (local, namespace owned `pl10s2<ts>`, hai compose project: `source` và `target`):
1. **Backup Postgres** (pg_dump custom format) + **snapshot Qdrant**, kèm manifest (git HEAD + dirty digest, image digest, danh sách migration, schema hash, row count và checksum bảng chính, active generation/manifest Qdrant, thời điểm). Không chứa secret.
2. **Restore sang target mới** (Postgres/Qdrant volume mới, token mới): verify bản ghi, owner/marker, checksum, index version; chạy lại readiness và một turn mỗi branch trên target.
3. **Rollback compatibility rehearsal**: chứng minh quy trình "không reverse migration, forward fix hoặc restore backup sang DB mới" bằng candidate/known-good manifest.
4. **Knowledge rollback**: kích hoạt corpus/index version hợp lệ; tài liệu đã xóa/hết hạn/private không tái xuất vì snapshot cũ (readiness fail closed khi active manifest lệch policy hiện tại).
5. **Fallback demo có nhãn**: provider outage báo unavailable; chế độ scripted/recorded được gắn nhãn rõ trong readiness/log/runbook, không trình bày như live model.
6. Cleanup exact owned, audit absence/privacy/dev SELECT 7 counts 0, docs, dừng checkpoint.

Ngoài S2: PL11/CI, hosted deploy, provider-live, DB dev/Qdrant shared, executor switch, commit/push, backup xuyên máy, point-in-time recovery, mã hóa backup ở trạng thái nghỉ (ghi là giới hạn).

## 3. Quyết định thiết kế

- **Hai stack song song** (`source`, `target`), khác project, network, volume, cổng gateway (8443/8444), token và marker DB. Restore không bao giờ ghi vào source; target không dùng lại volume của source.
- **Backup**: `pg_dump -Fc` từ container source; Qdrant snapshot qua API và tải file ra thư mục state (ngoài repo, chmod 700); manifest JSON có SHA256 từng file. Redis không backup (chỉ counters admission, mất được; ghi rõ).
- **Verify** gồm: checksum file, `pg_restore --list` khớp, row count + `md5` có thứ tự của bảng chính (`ai_conversation`, `ai_message`, `ai_turn_execution`, `ai_preference`, `product`, `product_variant`, `sales_channel`, `api_key`), marker DB của target đặt lại bằng `mark-db.sh` (marker là của project target), số điểm Qdrant, payload manifest/active generation, ownership/retention (session hết hạn không sống lại, preference/memory đã xóa không tái xuất).
- **Rollback**: giữ `known-good` và `candidate` manifest (image digest, source/migration list, config) trong state. Rehearsal dùng **migration thử nghiệm tổng hợp nằm trong bản copy tạm của backend (không vào repo)**: (a) additive column -> app known-good vẫn đọc được schema mới; (b) đổi tên/xóa cột bị app known-good dùng -> app known-good lỗi, chuyển sang restore backup trước migration vào DB mới + known-good. Không `migration down`, không drop DB người dùng.
- **Knowledge**: chạy ai-service ở `AI_PYTHON_RETRIEVAL_MODE=vector` với E5 cache mount read-only, lock root riêng; index demo bằng CLI hiện có (explicit flags, loopback, collection owned). Kịch bản: index v1 -> snapshot -> index v2 (xóa một tài liệu) -> restore snapshot v1 vào target: `readyz` phải not_ready (manifest lệch policy hiện tại) cho tới khi re-apply index; sau đó xác nhận tài liệu đã xóa không được trả về.
- **Fallback**: harness scripted thêm `"mode":"scripted"` vào readyz/log; không đổi code production; runbook nêu rõ "fallback không phải live model". Provider outage: chạy production app không overlay (không key/không egress) để lấy thông báo unavailable.

## 4. Task plan (bite-sized)

| Task | Nội dung | Files dự kiến | Verification / DoD |
|---|---|---|---|
| T0 | Preflight: đĩa >= 10 GiB, cổng 8443/8444 trống, baseline inventory Docker | `infra/staging/` (dùng lại `ready.sh`), evidence `t0` | Receipt; nếu đĩa thiếu thì dừng và hỏi |
| T1 | Dựng lại images + stack `source` (S1 compose, scripted overlay), migrate, mark, fixture | dùng lại script S1 | Ready, 4 branch turn, dữ liệu mẫu (nhiều session/turn, preference nếu bật) để restore có nội dung |
| T2 | Script backup: `backup.sh` + `manifest.py` (dump, snapshot, checksum, schema hash) | `infra/staging/backup.sh`, `manifest.py` | Manifest đủ trường, không secret; checksum lặp lại ổn định; backup không làm gián đoạn source |
| T3 | Script restore sang target mới + verify | `infra/staging/restore.sh`, `verify-restore.py` | RED trước (target thiếu marker/sai namespace bị từ chối); GREEN: counts/checksums khớp, readiness, 4 branch turn trên target |
| T4 | Chế độ vector + knowledge rollback | compose overlay vector, kịch bản index v1/v2 | Index khớp manifest; snapshot cũ làm readyz not_ready; sau re-index tài liệu xóa không tái xuất |
| T5 | Known-good/candidate manifests + rehearsal migration tổng hợp (a)(b) | `infra/staging/rollback-rehearsal.sh`, migration thử nghiệm trong thư mục tạm | (a) known-good chạy được; (b) lỗi được phát hiện, restore sang DB mới + known-good phục hồi, bản ghi/owner/index khớp |
| T6 | Fallback có nhãn + provider outage | harness `mode`, runbook | readyz/log ghi scripted; outage báo unavailable (không bịa) |
| T7 | Fault trong backup/restore: dump hỏng/cắt cụt, snapshot thiếu, restore giữa chừng bị kill | script drills | Restore từ file hỏng bị checksum chặn; restore bị kill để lại target sạch hoặc bị loại bỏ, không ảnh hưởng source |
| T8 | Cleanup exact owned (cả hai project), audit absence/privacy/dev 7 counts/docs links, docs (runbook, session23, evidence, progress, ROADMAP), dừng checkpoint | docs + evidence | Owned = 0, inventory khớp baseline, dev counts 0, regression không đổi, link docs đạt |

Thứ tự: T0 -> T1 -> T2 -> T3 -> T4 -> T5 -> T6 -> T7 -> T8; báo đã làm / ý nghĩa / evidence / gap / next sau từng task; giữ raw failures.

## 5. Dependencies, giới hạn và rủi ro

- **Đĩa**: 17 GiB đủ, nhưng build + hai stack + backup/snapshot (hàng chục MB) cần theo dõi; prune build cache chỉ khi cache do task tạo (đã được duyệt cho S1; S2 sẽ hỏi lại nếu cần xóa thứ khác).
- **Migration thử nghiệm tổng hợp** chỉ chứng minh quy trình rollback/compatibility, không chứng minh khả năng tương thích lịch sử thật của app (không có git history cho các migration thật). Ghi rõ trong report.
- Backup chạy trên cùng máy/volume Docker: không phải disaster recovery; không mã hóa; không PITR.
- Snapshot Qdrant version-locked (1.16.3); restore khác version không được chứng minh.
- Vector mode dùng E5 cache local đã pin; nếu cache hỏng thì fail closed và dừng, không tải lại khi chưa hỏi.
- Docker Desktop: client IP gộp (không ảnh hưởng S2). Crash-autorestart và nhiều cặp backend+Python vẫn là blocker mở từ S1, ngoài S2.

## 6. Cần user xác nhận (mặc định đề xuất)

1. Dùng migration thử nghiệm tổng hợp trong bản copy tạm cho rehearsal rollback (thay vì dựng "phiên bản cũ" từ git, vốn không có).
2. Đưa chế độ vector vào S2 (cần cho knowledge rollback) bằng E5 cache local, offline.
3. Hai stack song song (source/target) trên cổng 8443/8444.
