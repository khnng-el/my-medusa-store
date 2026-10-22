# Đối chiếu bài Multi-Agent System với dự án Medusa

Ngày đọc: 06/10/2026. Nguồn: [Multi-Agent System là gì? Kiến trúc AI Agent phân tán và ứng dụng trong BI](https://www.mastering-da.com/multi-agent-system-la-gi), tác giả hiển thị Minh Tuấn, Mastering Data Analytics. Trang hiển thị ngày 21 thg 8, không suy ra năm đăng từ ngày/tháng đó.

## Cách đọc và độ tin cậy

Đọc trực tiếp nội dung trong tab Chrome người dùng đã mở qua native accessibility. Browser extension không đọc được inventory do thiếu phiên xác thực; web fetch bài viết cũng không truy cập được. Native Chrome hiển thị đúng URL/title và các phần đầu, giữa, cuối, gồm mục triển khai, best practices, FAQ và nguồn tham khảo. Đã đọc phần mở đầu sau scroll lên đầu, phần giữa hiển thị 76–176 items và phần cuối hiển thị 170–270/270 items; nội dung chồng lấn giúp đối chiếu toàn bộ các mục chính. Không đăng nhập, gửi form, mở quảng cáo hoặc sao chép toàn văn vào repository.

Đây là bài tổng quan thiên về Business Intelligence, dùng để gợi ý thiết kế. Chưa kiểm chứng độc lập các số liệu năng suất/chi phí hoặc case study doanh nghiệp trong bài; không dùng chúng làm kết quả của đồ án. Hai tài liệu được bài liệt kê chưa được đọc nguyên bản trong lượt này, nên chưa coi là academic evidence đã xác minh.

Đối chiếu thêm tài liệu chính thức đã đọc:

- [LangGraph JavaScript overview](https://docs.langchain.com/oss/javascript/langgraph/overview): có runtime JavaScript cho orchestration stateful; không cần đổi backend sang Python.
- [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture): giao thức host/client/server để cung cấp context/tools, không tự điều phối bốn vai trò hoặc chứng minh multi-agent.

Các nội dung bên dưới là phân tích/thiết kế của dự án sau khi tham khảo, không phải bản dịch hoặc trích toàn bộ bài.

## Ý được chọn lọc

| Gợi ý từ bài | Áp dụng cho Medusa | Task |
|---|---|---|
| Bài toán trước công nghệ | Trợ lý tìm/so sánh/tư vấn/chính sách, có oracle và giới hạn đọc | PL-01 / AG gates |
| Chuyên môn hóa và phát triển từng agent | Hoàn thiện Product → Support → Advisor → Coordinator | AG-01…04 |
| Kiến trúc nhiều lớp | Role layer, typed communication, LangGraph orchestration, Medusa/DB/index environment | PL-01/02 và các provider |
| Semantic layer | Từ điển nghiệp vụ và quy tắc tính/diễn giải giá, variant, availability, policy | PL-01-S1/S2 |
| Hồ sơ trách nhiệm và quyền | Agent cards + handoff schema và tiêu chí thành công | PL-01-S3 |
| Human-in-the-loop | Review live output, phản hồi có verdict, cập nhật dev cases có version | PL-12-S1 |
| Theo dõi/bảo trì/dự phòng | Failure taxonomy, trace, runbook, staging và rollback | PL-09-S1, PL-10-S1/S2 |

## Những suy luận phải điều chỉnh

1. Nhiều agent không tự bảo đảm nhanh hơn hoặc chính xác hơn. Kết quả phải từ B0/B1/B2 cùng model/tools/data/budget; song song chỉ có lợi khi nhánh độc lập và không tăng lỗi/quota.
2. Một agent lỗi vẫn có thể làm toàn pipeline hỏng nếu nó nằm trên critical path. Cần failure policy/fault tests; isolation không đến từ việc chia tên agent.
3. Governance không nhất thiết là một LLM agent. Quyền, schema, validation, audit và retention nằm trong code; model không được tự quyết định cấp quyền.
4. Semantic layer giúp các thành phần hiểu cùng một nghĩa nhưng không tự loại hallucination. Cần evidence grounding, deterministic validation và semantic rubric.
5. MCP không thay LangGraph và không bắt buộc để các vai trò trong cùng backend trao đổi. Typed in-process handoff đủ cho phạm vi hiện tại; MCP chỉ là adapter option khi có external tool consumer cụ thể.
6. Ví dụ BI về ingestion/cleaning/calculation/dashboard không được chuyển thành các LLM agents bắt buộc cho trợ lý mua sắm. Các bước xác định giữ thành tools/jobs/services.

Không chọn AutoGen/CrewAI/Airflow/Prefect, Power BI/dbt, Kafka/RabbitMQ/API gateway riêng hoặc nhiều agent BI cho scope này. Lý do: Medusa/TypeScript và LangGraph đã có trách nhiệm tương ứng; các công cụ đó cần use case/deployment/data khác. Không ghi rằng chúng là công nghệ sai, chỉ không có dependency cần thiết trong bài toán hiện tại.

## Bổ sung được chấp thuận trong lượt này

- [Business semantics](../implementation/business-semantics.md): quy tắc có thể test trước khi nối commerce thật.
- [Agent cards](../implementation/agent-cards.md): decision/permission/evidence/failure riêng cho bốn vai trò.
- [Review và feedback](../implementation/review-feedback.md): human review → dev regression → version → rerun, không online self-modification.
- [Staging/release checklist](../implementation/staging-release.md): môi trường demo riêng, smoke/fault/restore/rollback và phương án dự phòng.
- Task con và QA tương ứng được thêm vào [master plan](../superpowers/plans/2026-10-06-complete-pipeline.md); [ROADMAP](../../ROADMAP.md) giữ lịch 10 tuần/30 ngày và thứ tự từng agent.

Không tăng số agent. Bổ sung khoảng 10 giờ danh nghĩa cho các yêu cầu chấp nhận này, PL estimate 100 →110, tổng scope danh nghĩa 214+110=324 giờ; không là giờ còn lại. Thiết kế/schema docs hoàn tất không đồng nghĩa implementation hoặc quality đã đạt.
