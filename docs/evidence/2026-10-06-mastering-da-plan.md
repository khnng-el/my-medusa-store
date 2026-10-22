# Evidence đọc Mastering DA và cập nhật roadmap

Ngày: 06/10/2026, Asia/Ho_Chi_Minh. Source: `feat/p00-foundation`, dirty changes trước lượt này được giữ. Scope user yêu cầu: đọc bài đã mở, chọn lọc thiếu sót cần thiết và bổ sung kế hoạch; không thực hiện application tasks.

## Nguồn đọc thực tế

- Bài [Mastering DA](https://www.mastering-da.com/multi-agent-system-la-gi) được đọc qua native Chrome accessibility tại đúng tab URL/title. Đọc phần đầu, giữa (76–176 items) và cuối (170–270/270), gồm Semantic Layer, start small, human review, monitoring, best practices và bibliography.
- Extension inventory không truy cập được do thiếu auth; web open bài cũng không đọc được. Native Chrome giải quyết việc đọc, không bypass login/paywall hoặc thay đổi external data.
- Official [LangGraph JavaScript](https://docs.langchain.com/oss/javascript/langgraph/overview) và [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture) đã mở để kiểm tra runtime và protocol responsibilities.
- Không kiểm chứng các case study/số liệu ROI trong bài hoặc hai bài tham khảo nguyên bản; không dùng làm evidence chất lượng của dự án.

## Đầu ra

- [Source review](../research/mastering-da-multi-agent-review.md), [business semantics](../implementation/business-semantics.md), [agent cards](../implementation/agent-cards.md), [review feedback](../implementation/review-feedback.md), [staging/release](../implementation/staging-release.md).
- Master plan PL-01/09/10/12 thêm subtasks, QA cases và R24–R27; giữ PL-01…12, AG-01…04, QA-01…08 và thứ tự hoàn thiện từng agent.
- ROADMAP/progress/README/spec/prompt/architecture/checkpoints được đồng bộ. PL thêm estimate 110 giờ, toàn scope danh nghĩa 214+110=324; không là remaining hours, không guarantee 30 ngày.
- Khoảng trống đã đọc từ code: ProductQuery maxBudget không có operator/budgetScope; ConversationState hiện có conditions/history. Không tuyên bố strict-boundary/total-budget/new quantity persistence đã được implement; PL-01 chốt schema/callers/tests hoặc clarification policy.

## Kiểm chứng tài liệu

| Kiểm tra | Hành động | Kết quả / phạm vi |
|---|---|---|
| Local links / formatting | `rtk proxy python3` với pathlib/regex trên roadmap, các entry docs, implementation, phases, master plan, research và evidence mới | Link targets tồn tại, code fences cân bằng, không trailing whitespace trong tập docs kiểm tra |
| Task/requirements mappings | Kiểm tra PL-01…12, AG-01…04, QA-01…08, R01…27 và bảy subtasks mới | IDs có trong plan/progress/QA/requirements tương ứng; implementation gates vẫn planned |
| Estimates | Cộng updated PL heading estimates | 8+10+8+10+10+10+8+8+14+8+6+10=110; tổng scope 324 |
| Source boundary | SHA-256 snapshot trước/sau 309 source/config/lock files; bỏ qua env secrets và generated outputs | Source/config/dependency declarations/lockfile giữ nguyên trong lượt docs |
| Git whitespace | `rtk git diff --check` và text checks bổ sung cho untracked docs | Không lỗi whitespace được phát hiện; không commit/push |

## Evidence levels và bước tiếp

Docs/source review đã kiểm tra. Không chạy lại unit/DB/HTTP/provider-live/vector/Docker/CI/E2E trong lượt này, không migration/seed/import dataset và không gửi feedback/transcript tới dịch vụ ngoài. Docs mới là design/acceptance, không marking PL/AG implementation complete.

Kế tiếp: PL-01-S1/S2/S3 chốt semantics/contracts/handoff, rồi P04-T1/AG-01 Product. Key/data đến sau: engineering độc lập tiếp tục, live semantic/quality/E2E giữ pending. Khi có role pilot hoặc staging walkthrough mới báo user kiểm chứng bằng trace/review có verdict.
