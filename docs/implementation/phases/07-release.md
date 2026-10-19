# P07 — Regression, tái lập và release đồ án

> Scope/lịch cập nhật 06/10/2026: dùng [ROADMAP](../../../ROADMAP.md), [complete pipeline](../complete-pipeline.md), [master plan](../../superpowers/plans/2026-10-06-complete-pipeline.md) và [QA strategy](../testing-strategy.md). Lịch/quỹ giờ ghi dưới đây là kế hoạch ban đầu; evidence/tasks core được giữ, task mở rộng và agent gates theo master plan.

Lịch: ngày 28–30 / tuần 10. Quỹ: 18 giờ dự phòng và kiểm chứng. Đầu vào: P06 hồ sơ, P05 frozen benchmark, PL/AG/QA gates áp dụng và PL-09/10/11 evidence.

## Task P07-T1

Đầu ra: snapshot source/config/data/eval versions, regression evidence, runbook được chạy từ môi trường mới và demo dự phòng. File cập nhật: `docs/evidence/`, `docs/demo/script.md`, `docs/implementation/progress.md`, `docs/report/limitations.md`. Không đổi thuật toán hoặc prompt trong release mà không cập nhật benchmark provenance.

## Thứ tự thực hiện

1. Kiểm tra Git/dirty state và requirement matrix. Review code AI/workflow/permission/input/session/currency paths, không chỉ cosmetic style.
2. Chạy unit, module/HTTP integration trên DB test riêng, lint/typecheck/build cần thiết. Không chạy integration trên DB cũ. Dừng chỉ process được task tạo khi cần tránh tranh chấp build output.
3. Chạy Compose fresh environment theo PL-10, kiểm tra readiness, volume persistence và backup/restore vào đích riêng. Dùng checkout/môi trường mới có các commit/docs cần thiết; cài đúng lockfile, config secret riêng tại local, DB dev/test mới, migrate và fixture smoke trên DB test/demo riêng theo runbook; không seed catalog DB dev sạch. Không copy `.medusa`, `.next`, node_modules hoặc env từ backup để giả tái lập.
4. Thực hiện lại UI E2E/provider/commerce/ownership/quota/failure cases. Ghi điểm nào cần credential/hạ tầng ngoài và hướng dẫn chính xác.
5. Kiểm tra eval runner validate/freeze/scoring trên run đã có; rerun benchmark lớn chỉ khi code/config thay đổi hoặc có lý do chưa giải quyết. Không lặp tốn chi phí khi không có thay đổi.
6. Nếu sửa lỗi làm thay đổi kết quả AI, tạo config/run phiên bản mới, nói rõ held-out reuse và giới hạn; không ghi đè run cũ hoặc tự coi độc lập. Thay đổi UI/docs không ảnh hưởng thuật toán thì kiểm tra phù hợp phạm vi.
7. Ghi commit/config/fixture/prompt/model versions và kết quả cuối. Chỉ tạo commit/tag local từ file đã review theo authorization; push/PR/publish theo yêu cầu riêng, không mặc định.
8. Làm demo rehearsal; video/screenshot dự phòng không chứa secret hoặc token/cookie. Video vẫn ghi rõ data giả lập và trạng thái provider thật lúc quay.

## DoD toàn dự án

- [ ] Requirement matrix và các giới hạn được review theo evidence.
- [ ] Regression cần thiết đạt; lỗi còn lại có mức ảnh hưởng và hướng xử lý rõ.
- [ ] Fresh setup và E2E được chạy thật, không chỉ hướng dẫn dự kiến.
- [ ] Report/eval manifests tương ứng đúng snapshot cuối; không ghi đè kết quả bất lợi.
- [ ] Demo/slide notes/runbook sẵn; secret/PII không nằm trong repository/hồ sơ.
- [ ] Progress chỉ đánh dấu verified cho task có evidence; kết luận phạm vi hoàn tất đúng thực tế.

Nếu mục tiêu chất lượng chưa đạt, không tự cắt phạm vi: báo số liệu, thời gian còn cần và phương án sửa/deadline. Đồ án có thể báo multi-agent không vượt baseline nhưng vẫn phải hoàn thiện implementation/protocol/evidence đã chốt.

## Prompt thực hiện

```text
Thực hiện P07 theo docs/implementation/phases/07-release.md.
Đọc requirement matrix/progress, code và report/eval manifests hiện tại.
Review và chạy regression phù hợp, sau đó chạy runbook từ checkout/môi trường mới
với DB phát triển/test riêng và credential local; không copy build outputs/env backup.
Kiểm chứng UI/provider/Medusa tools/session/quota/failure thật, ghi evidence không có secret.
Không tự thay thuật toán/prompt hoặc ghi đè benchmark; version và đánh giá lại đúng mức
nếu bugfix ảnh hưởng kết quả. Không rerun tốn phí khi không có lý do.
Chuẩn bị rehearsal/demo dự phòng, snapshot cuối và limitations.
Không tự push/PR/publish hoặc gửi thông tin cho người khác.
Cập nhật progress và kết luận từng yêu cầu đã đạt/chưa đạt theo evidence thực tế.
```
