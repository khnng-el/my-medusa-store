# Evidence cập nhật kế hoạch pipeline

Ngày: 06/10/2026, Asia/Ho_Chi_Minh. Source: nhánh `feat/p00-foundation`, dirty checkout có công việc P00–P03 từ trước. Phạm vi lần này là docs-only theo yêu cầu bổ sung các phương án và hoàn thiện từng agent; không thay code ứng dụng hoặc tick implementation planned.

## Deliverables

- [Thiết kế đích](../implementation/complete-pipeline.md): ba pipeline, bốn role, LangGraph/Qdrant/memory/trust/Langfuse/Docker và giới hạn.
- [Master plan](../superpowers/plans/2026-10-06-complete-pipeline.md): PL-01…12, AG-01…04, files/dependencies/steps/QA/DoD/prompt.
- [Test strategy](../implementation/testing-strategy.md): QA-01…08, safe DB/collection runners, provider/semantic quality, E2E/fault/release và evidence.
- ROADMAP/README/spec/prompt/architecture/requirements/progress/checkpoints/phase notices được đồng bộ; giữ snapshot và evidence cũ, sửa ghi chú R07 đã lỗi thời.

## Kiểm chứng đã chạy

| Loại | Lệnh/hành động | Kết quả | Giới hạn |
|---|---|---|---|
| Docs links | `rtk proxy python3` với pathlib/regex, kiểm tra đường dẫn local trong roadmap/entry docs/implementation/phase/master plan | Local file links được resolve, không có đích thiếu trong tập đã kiểm tra | Không kiểm tra HTTP remote; các source/test files dự kiến là code spans, không giả đã tồn tại |
| Task mapping | Kiểm tra PL-01…12, AG-01…04 có trong plan/progress; QA-01…08 có trong strategy/progress | IDs đầy đủ trong tài liệu và backlog | Implementation vẫn planned |
| Dependencies | Review thứ tự prerequisites theo master plan và progress, kiểm tra đồ thị task không có cycle | Product → Support → Advisor → Coordinator, sau đó integration/ops/evaluation | Engineering gate khác live gate; provider thiếu không trở thành live evidence |
| Estimates | Cộng PL estimates 4+10+8+10+10+10+8+8+12+6+6+8 | 100 giờ thêm danh nghĩa; core 214 → tổng scope 314 | Không là remaining hours hoặc guarantee 30 ngày |
| Repository boundaries | So SHA-256 trước/sau cho root/backend package, lockfile, backend config/Jest/env template | Không thay đổi trong lượt docs này | Dirty changes ứng dụng từ trước vẫn giữ nguyên; không đọc `.env` |
| Formatting | `rtk git diff --check` + text/table checks trên docs mới/sửa | Không whitespace errors được phát hiện | Docs phần lớn untracked; text check bổ sung vì git diff không phủ untracked files |

## Mức evidence

- Docs/design consistency: đã kiểm tra.
- Unit/DB/HTTP: không chạy lại trong lượt docs-only; số liệu legacy là evidence task P03 trước đó.
- Provider-live/embedding-live/E2E: chưa chạy, chờ task/key/môi trường tương ứng.
- LangGraph/Qdrant/Docker/Langfuse/CI: chỉ có task planned, chưa cài/scaffold/deploy hoặc chạy CI.
- Không migration/seed/data import, không chạm DB cũ hoặc DB dev; không commit/push/publish.

## Tiếp theo

PL-01 chốt contracts/handoff/provenance/state/error; sau đó P04-T1/AG-01 hoàn thiện Product với Medusa tools và isolated integration tests. Báo người dùng xem khi có agent live review hoặc UI E2E, không nghiệm thu quality từ mock.
