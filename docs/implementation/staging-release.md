# Staging, truy vết lỗi và rollback cho demo đồ án

Ngày 06/10/2026. Task owners: PL-09-S1, PL-10-S1/S2, P07. Đây là acceptance/runbook thiết kế. **Cập nhật 15/10/2026**: PL-10-S1 đã chạy staging local owned; commands thật nằm trong [container-runbook](container-runbook.md), evidence ở [PL10-S1](../evidence/2026-10-15-PL-10-S1.md). Restore/rollback (S2), hosting và CI vẫn chưa làm.

## Ranh giới môi trường

| Môi trường | Mục đích | Dữ liệu / quyền |
|---|---|---|
| Dev `_clean` hiện tại | Phát triển code/core | Giữ catalog rỗng, không dùng test reset hoặc seed để che thiếu data. |
| Test DB/collection cấp theo run | Unit/service/HTTP/fault integration | Fixture demo, safe namespace/preflight, chỉ cleanup tài nguyên của run. |
| Staging/demo riêng | Candidate UI/provider/Medusa/Qdrant/trace nhiều lượt | DB/collection/volumes/env riêng, fixture hoặc dữ liệu được cho phép, secret local. |
| Hosted production | Không phải deliverable mặc định của lượt kế hoạch | Chỉ thực hiện khi có yêu cầu hạ tầng/domain/access; Compose local không chứng minh hosting. |

Không copy `.env`, DB cũ hoặc backups catalog vào staging. Tạo config mẫu và secret local mới theo scope đã cho phép. Staging fixture creation/apply phải verify đích tách dev; không reset user DB để làm fresh-environment proof.

## Gate trước demo/release

- [ ] Frozen candidate source/patch/config/prompt/semantic/model/embedding/index/image versions tương ứng report.
- [ ] Fresh setup theo lockfile/runtime/image pins; migrate `--skip-scripts`, readiness thật của dependencies, không auto-seed.
- [ ] Product/Support/Advisor/Coordinator engineering gates và live acceptance khi provider sẵn sàng.
- [ ] UI search → follow-up → compare → policy → memory controls; verified cards/citations, capability không xuất client/log.
- [ ] Fault thử tại tài nguyên do task tạo: provider timeout/429, Qdrant unavailable, tool error, restart; safe error/degradation và branch status đúng.
- [ ] DB/Qdrant volumes giữ dữ liệu; backup/restore sang target mới kiểm tra records/checksums/index versions và ownership.
- [ ] Exporter Langfuse lỗi không làm chat hỏng; dashboard truy được trace và primary cause, không raw transcripts/PII.
- [ ] Kiểm tra CI/status đúng source nếu đã có actual run; không suy CI pass từ workflow file hoặc local tests.
- [ ] Rollback rehearsal và fallback demo có evidence; hạn chế và known errors ghi trong report.

## Failure taxonomy và xử lý

| Nhóm | Dấu hiệu và cách xử lý | Task/QA |
|---|---|---|
| Identity/scope | Reject trước history/model; không retry với quyền rộng hơn | PL-07, QA-04/05 |
| Data/semantics | Quote/variant/currency/source không hợp lệ; sửa adapter/mapping, không prompt imputation | PL-01/P04-T1, QA-01/03 |
| Retrieval | Index/version/filter hoặc no-source; kiểm tra ingestion/fallback corpus trước model | PL-03/04, QA-03/07/08 |
| Agent/model | Wrong branch/prose/schema; dev rubric/trace và prompt version, không cấp quyền mới | AG gates, QA-02/08 |
| Execution | Timeout/duplicate/deadline; reservation/lease/attempt counters và safe recovery | PL-06, QA-04/07 |
| Infrastructure | DB/index/service unavailable; readiness/restore trong env riêng | PL-10, QA-07 |
| Telemetry | Exporter failure/missing spans; audit redaction/correlation, chat vẫn bounded | PL-09, QA-05/07 |

Dashboard PL-09-S1 có request/error counts theo stage/role/config, p50/p95 và số mẫu, attempts/retries/tokens, cost verified hoặc unknown. Label model quality score chỉ từ run/rubric đã chấm; error rate không tự suy semantic accuracy. Không thêm Grafana/Azure Monitor như stack thứ hai nếu Langfuse/readiness/runbook đủ use case hiện tại.

## Rollback và phương án dự phòng

1. Lưu candidate và known-good manifests, pin source/config/image/index version. Không ghi secret trong release snapshot.
2. Rehearsal ở staging clone: khởi động known-good app/config và kiểm tra schema compatibility trước rollback; không assume app version cũ đọc được migration mới.
3. Không reverse/rewrite migration đã chạy hoặc drop DB người dùng. Nếu schema không tương thích, dùng forward fix hoặc restore backup vào DB mới rồi cấu hình staging; verify record/owner/index consistency.
4. Knowledge rollback activate corpus/index version hợp lệ; deleted/expired/private documents không được tái xuất hiện chỉ vì snapshot cũ.
5. Provider outage: UI báo unavailable, có thể cho người dùng xem kết quả tool/read-only hoặc video/scripted demo **có nhãn**. Không trình bày fallback recorded/scripted như live model.
6. Verify ít nhất một task ở mỗi branch và ownership/retention sau restore/rollback, ghi timestamps/source versions và observed failures.

Không tự đổi manifest từ B1 sang B0 trong demo rồi báo chất lượng B1. Fallback configuration chỉ khi được đặt tên/kiểm chứng và thể hiện mode rõ. Không tự push/publish/host từ task docs hoặc rehearsal local.

## Prompt

```text
Thực hiện PL-09-S1 hoặc PL-10-S1/S2 theo staging-release.md và master plan.
Kiểm tra prerequisites và resource ownership, dựng staging/demo riêng khi task được yêu cầu.
Ghi commands thật sau khi Compose/scripts sẵn sàng; verify target trước migrations/fixture apply.
Đo fault/readiness/trace/restore và rollback compatibility, không tác động dev sạch hoặc DB cũ.
Lưu sanitized evidence, version snapshots và fallback mode; provider thiếu ghi live gate pending.
Báo người dùng xem walkthrough/dashboard/restore khi có kết quả, không claim hosted production từ local setup.
```

## PL09-S1 — engineering đã có, dashboard pending (13/10/2026)

[Runbook](observability.md), [session21](sessions/2026-10-13-21-pl09-s1.md), [evidence](../evidence/2026-10-13-PL-09-S1.md). Metadata Python/Medusa418/461unit, telemetry9realDB/HTTP và102regressions, static/types/package/privacy/dev audits đã có. Exporter unavailable không phá business commit/replay; correlation và replay link kiểm chứng bằng captured OTLP payload. Không production deployment/model-live claim.

Own local Langfuse profile đã pin nhưng chưa ready: ENOSPC/Docker unavailable trong pull, **composeup chưa chạy**. Preflight host≥10GiB trước images; generated credentials/state đã xóa, ownedpull/testprocess dừng và testDBnamespace sạch. Docker resource/image-cache absence audit vẫn pending daemon timeout; không prune shared Docker/Qdrant/dev. Trace→cause→runbook có payload example nhưng REST/dashboard/browser/views acceptance chưa có. Các release gates trên giữ unchecked đến evidence đúng mức và user checkpoint.

## PL10-S1 — container local đã chạy (15/10/2026)

[Runbook](container-runbook.md), [session22](sessions/2026-10-15-22-pl10-s1.md). Các gate Fresh setup/migrate `--skip-scripts`/readiness, fault tại tài nguyên owned, volumes giữ dữ liệu và exporter-independent đã có evidence local; gate backup/restore, rollback rehearsal, CI và live acceptance giữ unchecked. Không claim hosted production.

## PL10-S2 — restore/rollback/fallback local đã chạy (15/10/2026)

[Runbook](container-runbook.md), [session23](sessions/2026-10-15-23-pl10-s2.md), [evidence](../evidence/2026-10-15-PL-10-S2.md). Đã có evidence local cho: backup/restore sang target mới kiểm records/checksums/index version/ownership, knowledge rollback (tài liệu đã xóa không tái xuất), rollback rehearsal bằng migration tổng hợp (restore vào DB mới, không đảo migration), fallback scripted có nhãn và provider outage. Giữ unchecked: CI thật, live acceptance, hosting, nhiều cặp backend+Python, readiness theo schema.
