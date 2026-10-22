# Evidence cập nhật plan: một Coordinator điều hướng

Ngày 06/10/2026 theo Asia/Saigon. Scope: user yêu cầu cập nhật plan tổng thể sau khi làm rõ một agent điều hướng. Docs-only, giữ source/dirty changes trước đó.

## Thay đổi

- [ROADMAP](../../ROADMAP.md) và [master plan](../superpowers/plans/2026-10-06-complete-pipeline.md) ghi rõ 1 Coordinator +3 chuyên viên, tổng 4 roles; LangGraph là runtime, validator là code.
- [Complete pipeline](../implementation/complete-pipeline.md) có routing table và diagram clarify/product/policy/combined; policy-only/clarify đi validation trực tiếp, combined đi Advisor tổng hợp.
- PL-01-S3 recheck Coordinator core/routing schema trước Product integration; AG-04 là final hardening/acceptance sau graph/memory/specialists. Không đợi cuối roadmap mới tạo điều hướng.
- Architecture/agent cards/spec/README/prompt/requirements/QA/progress đồng bộ; không thêm role hoặc tăng estimate 324 giờ danh nghĩa.

## Kiểm chứng

| Kiểm tra | Hành động | Phạm vi kết quả |
|---|---|---|
| Local links/format | Python pathlib/regex trên docs/roadmap/master plan/evidence | Targets tồn tại, code fences cân bằng, whitespace sạch |
| Routing consistency | Read routing table + assert diagram edges cho bốn branches và một Coordinator node | Documents mô tả một routing authority, policy/clarify không ép Advisor |
| Task/gates | Đối chiếu PL-01-S3 và AG-04 trong master/progress | Baseline recheck trước P04-T1; final acceptance vẫn planned |
| Source boundaries | SHA-256 trước/sau source Coordinator/orchestrator/contracts và config/packages/lockfile | Giữ nguyên các file được snapshot; không seed/migrate/cài dependency |
| Git formatting | `rtk git diff --check`, text check cho untracked docs | Không whitespace error phát hiện trong scope kiểm tra |

## Evidence levels và bước tiếp

Chỉ kiểm chứng tài liệu, không rerun unit/DB/HTTP/provider/E2E hoặc render Mermaid trong lượt này. Core evidence trước vẫn giữ nguyên, các task PL/AG mới vẫn planned. Runtime implementation còn dùng orchestrator hiện tại; LangGraph target chưa cài.

Tiếp PL-01-S1/S2/S3 chốt semantics/handoff và recheck Coordinator, rồi P04-T1/AG-01 Product. User review khi có live outputs/E2E, không yêu cầu duyệt mỗi thao tác docs.
