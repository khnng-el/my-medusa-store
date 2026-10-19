# Mốc người dùng xem và kiểm chứng

Theo yêu cầu ngày 05/10/2026: tiếp tục theo plan, chủ động kiểm chứng kỹ thuật và báo khi cần người dùng xem kết quả. Sau từng task cập nhật evidence/progress, không hỏi duyệt lại scope hoặc yêu cầu đọc toàn bộ code.

## Xác nhận tiếp tục sau mỗi đợt — cập nhật07/10/2026

Người dùng yêu cầu: “mỗi một lần làm là ghi lại lộ trình đã làm và lộ trình tiếp theo để tôi xác nhận tiếp tục”. Vì vậy mỗi đợt triển khai chốt phạm vi trước, tự kiểm chứng các bước trong phạm vi đó, rồi ghi nhật ký trong `docs/implementation/sessions/` và gửi báo cáo cuối đợt. Nhật ký gồm task đã làm/ý nghĩa, evidence/kết quả/giới hạn, task tiếp/phụ thuộc và prompt xác nhận.

**Dừng ở ranh giới đợt để chờ người dùng xác nhận tiếp tục.** Quy tắc07/10 có ưu tiên hơn câu “các việc không phụ thuộc review được tiếp tục” bên dưới. Không yêu cầu duyệt lại từng test hoặc thao tác reversible trong đợt được phép. Xác nhận tiếp tục triển khai khác với nghiệm thu chất lượng model/UI tại các mốc live.

Đợt gần nhất: [PL08-S1/session20](sessions/2026-10-13-20-pl08-s1.md) đạt UI engineering: chat/preferences, current sources/cards và10 browser E2E cases scripted. [Evidence](../evidence/2026-10-13-PL-08-S1.md), [runbook và ảnh review](storefront-ai-ui-runbook.md). Dừng checkpoint20 để người dùng xem bố cục/luồng/controls; nếu muốn preview tương tác, cần đợt demo riêng với fresh testDB. Kế PL09-S1 observability khi xác nhận; chưa live hoặc switch DB/web. Các checkpoint cũ bên dưới là lịch sử.

## Báo cáo sau mỗi task nhỏ

Sau từng task nhỏ hoặc bước có kết quả độc lập, gửi cập nhật ngay trong chat và lưu evidence/progress. Không chỉ báo số tests hoặc đợi hết giai đoạn mới giải thích. Báo cáo gồm:

1. **Task và trạng thái:** hoàn tất, phần nào đã kiểm chứng hoặc đang thiếu điều kiện gì.
2. **Đã làm:** hành vi/file/đầu ra cụ thể, không liệt kê mọi thao tác shell.
3. **Giải thích bước đó:** nằm ở đâu trong luồng, vì sao cần, thuật ngữ mới giải thích bằng ví dụ dự án.
4. **Kết quả kiểm chứng:** phân biệt unit/offline, DB, provider thật và E2E; link evidence/output; nêu lỗi còn lại.
5. **Bước tiếp:** task nào tiếp theo, đầu vào cần thiết và có cần người dùng xem/kiểm chứng không.

Ví dụ: “P01-T1 đã kiểm chứng: schema chung và adapters cho fixture. Schema giúp các agent trao đổi đúng định dạng; adapters cho phép thay fixture bằng Medusa sau này. Đã thử budget/currency/unknown stock, lưu evidence. Tiếp theo provider thật; hiện cần key local, chưa cần bạn audit contracts.”

Khi người dùng hỏi trạng thái, trả lời ngay giai đoạn hiện tại → các task đã làm và ý nghĩa → phần chưa đạt → việc kế tiếp. Một báo cáo trạng thái không tự làm phát sinh thay đổi code hoặc tuyên bố đã chạy lại tests.

## Các mốc cần người dùng xem

| Mốc | Khi báo người dùng | Nội dung cần xem |
|---|---|---|
| P01-T2/T3 | Có output live pilot 10–20 dev cases | Reply đúng nhu cầu/budget/quantity, unknown price/stock, policy citations và điều kiện nhiều lượt. Gửi link review và trace cụ thể |
| P02 | Có live B0/B1 dev traces | Routing đúng nhánh, vai trò/handoff dễ giải thích, lời tư vấn hữu ích; có cải thiện hay regression so B0 |
| P04 | Có UI → provider → Medusa tools E2E trên fixture mới | Mở chat, search/compare/policy/multi-turn, cards/giá/stock/context, loading/error; hướng dẫn browser từng thao tác |
| P05 | Sau freeze và các runs, trước kết luận quality | Audit rubric/ngữ nghĩa/nguồn trên mẫu đã quy định; nếu dùng LLM judge, human audit ít nhất 20% judged samples; ghi bất đồng và hạn chế |
| P06/P07 | Có báo cáo/slide/demo/release candidate | Đối chiếu rubric giảng viên, nội dung đóng góp, kịch bản bảo vệ và khả năng chạy lại |

**Quyết định 06/10/2026:** Người dùng sẽ cài API key sau, đã yêu cầu tiếp tục các phần tiếp theo. Triển khai offline P02 được phép; không dùng offline evidence làm live acceptance.

**Trạng thái cập nhật 07/10/2026:** PL-03-S2 đạt315unit/19Qdrant/23Product/21adapter/4foundation, local E5/CLI10policies/fault/restart; types/lint/backend+Admin build đạt,dev7counts0. [Evidence](../evidence/2026-10-07-PL-03-S2.md), [đợt06](sessions/2026-10-07-06-pl03-s2.md). PL-04 còn benchmark/tuning/fallback. Public product demo/API/UI/provider-live pending; model local không cần LLM key. P03HTTP/module-process/storefront không rerun ở S2; full Docker/backup/restore chưa đạt.

Agent tự kiểm tra contracts/unit tests/schema/lint/typecheck/build/database/runner/failure behavior và lưu evidence. Khi đến mốc human review, thông báo task ID, link output, các trường hợp cần xem và cách phản hồi ngắn. Các việc không phụ thuộc review được tiếp tục; không vượt cổng có credential/acceptance còn thiếu và không báo hoàn thành chỉ từ mock.

## Checkpoints từng agent và ecosystem — 06/10/2026

| Task/mốc | Khi user cần xem | Output review |
|---|---|---|
| AG-01 Product | Có live dev pilot sau Medusa integration | Search/compare/quantity/budget/unknown + tool trace |
| AG-02 Support | Có real retrieval và live policy pilot | Sources hỗ trợ claims, no-source, updated/deleted documents |
| AG-03 Advisor | Có live verified product/combined advice | Helpfulness/grounding và trường hợp thiếu dữ liệu |
| AG-04 Coordinator | Có live graph/multi-turn traces | Branch/condition changes/memory conflict/failure behavior |
| PL-08 / P04 | UI/scripted và live E2E được tách rõ | Walkthrough, memory opt-in/edit/delete, cards/citations/error |
| PL-09/10 / P07 | Trace dashboard + fresh Docker/restore evidence | Cách xem lỗi, setup/restart/backup/restore và giới hạn hosted deployment |
| PL-12 / P05 | Protocol/freeze và final evaluation outputs | Human rubric/audit, fair comparison và giới hạn |

Chưa key: AG engineering có thể đạt và tiếp tục task độc lập, không yêu cầu user kiểm chứng output giả như model thật. Không thêm reviewer agent để thay human semantic review. [Complete pipeline](complete-pipeline.md) và [QA strategy](testing-strategy.md) là nguồn tiêu chí; status chỉ ở progress/evidence.

## Review records và staging

Dùng [review-feedback](review-feedback.md) cho case/trace/config/expected/observed/verdict/reason/reviewer/timestamp. Người dùng xem các live dev outputs đại diện và failures; không duyệt từng unit test hoặc mọi message read-only. [Staging/release](staging-release.md) quy định môi trường riêng và rehearsal/fallback, chưa là môi trường đã triển khai. Feedback không tự đổi runtime prompt/quyền hoặc biến held-out thành tuning set.
