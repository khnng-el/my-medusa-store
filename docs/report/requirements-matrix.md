# Phụ lục: ma trận yêu cầu và bằng chứng

Bản nháp 20/10/2026, ánh xạ từ [requirements](../implementation/requirements.md). Nhãn: **đạt (phạm vi)** = đã kiểm bằng test, chạy cục bộ hoặc CI và có evidence, **không** có nghĩa là đã nghiệm thu với model live hay trên dữ liệu thật; **chờ** = chưa làm hoặc thiếu điều kiện. Chưa có rubric của trường nên chưa có cột tiêu chí giảng viên.

| ID | Yêu cầu (tóm tắt) | Trạng thái | Bằng chứng | Còn thiếu |
|---|---|---|---|---|
| R01 | Starter riêng, DB mới chưa seed | đạt (phạm vi) | [P00-T1](../evidence/2026-10-05-P00-T1.md), [T2](../evidence/2026-10-05-P00-T2.md), [T3](../evidence/2026-10-05-P00-T3.md) | không |
| R02 | Hợp đồng độc lập dataset, fixture có nhãn | đạt (phạm vi) | [P01-T1](../evidence/2026-10-05-P01-T1.md), [T2](../evidence/2026-10-05-P01-T2.md) | không |
| R03 | Một provider thật, JSON schema, usage, timeout, lỗi | đạt (phạm vi) | [P01-T3](../evidence/2026-10-05-P01-T3.md), [PL-12-S9](../evidence/2026-10-20-PL-12-S9.md) (smoke 3/3 qua gateway) | pricing chưa xác minh |
| R04 | B0 cùng tool/dữ liệu như B1 | đạt (phạm vi) | [protocol](evaluation-protocol.md), [b2-ablation](../implementation/b2-ablation.md) | so sánh công bằng cần freeze |
| R05 | Coordinator/Product/Advisor, quyền riêng, handoff | đạt (phạm vi) | [P02-T3](../evidence/2026-10-06-P02-T3.md), [PL-01-S3](../evidence/2026-10-06-PL-01-S3.md) | live traces mới ở pilot dev |
| R06 | Support/RAG có nguồn | đạt (phạm vi) | [P03-T1](../evidence/2026-10-06-P03-T1.md), [PL-04](../evidence/2026-10-07-PL-04.md) | độ hữu ích và entailment với model live |
| R07 | Hội thoại server-side, chống truy cập chéo | đạt (phạm vi) | [P03-T3](../evidence/2026-10-06-P03-T3.md), [PL-06-S2](../evidence/2026-10-11-PL-06-S2.md) | live E2E |
| R08 | Giá/tồn kho/region/channel đúng ngữ cảnh | đạt (phạm vi) | [P04-T1-S2](../evidence/2026-10-07-P04-T1-S2.md), [S3](../evidence/2026-10-07-P04-T1-S3.md); catalog thật 600 sản phẩm qua Medusa ([runbook](../implementation/real-catalog-runbook.md)) | tồn kho thật (hiện tổng hợp) |
| R09 | UI chat có thẻ, nguồn, lỗi; publishable key đúng scope | đạt (phạm vi) | [PL-08-S1](../evidence/2026-10-13-PL-08-S1.md) (E2E trình duyệt scripted) | live E2E, review UI của người |
| R10 | Validator, quota, deadline, trace đã làm sạch | đạt (phạm vi) | [PL-07-S1](../evidence/2026-10-12-PL-07-S1.md), [PL-09-S1](../evidence/2026-10-13-PL-09-S1.md) | production gateway/limiter |
| R11 | 120 case, B0/B1/B2, tối thiểu 2 run held-out | một phần | protocol đã freeze; [S14](../evidence/2026-10-22-PL-12-S14.md), [results](results.md) | **1 run** mỗi cấu hình (protocol cần 2; dừng theo giới hạn chi phí của chủ dự án, backlog) |
| R12 | Metric chất lượng, citation, nhiều lượt, độ trễ/chi phí, phân tích lỗi | một phần | [results](results.md) (ràng buộc cứng, Wilson, bootstrap theo family, loại lỗi, độ trễ, token) | chất lượng/citation do người chấm trên held-out; chi phí tiền (giá chưa xác minh) |
| R13 | Báo cáo phân biệt starter, sơ đồ, runbook, slide, demo | đạt (phạm vi) | [outline](outline.md), [results](results.md), [conclusion](conclusion.md), [related-work](related-work.md) | rà soát cuối của chủ dự án; slide/demo theo [script](../demo/script.md) |
| R14 | Tái lập từ checkout sạch, regression, snapshot cuối | một phần | [PL-11-S1](../evidence/2026-10-19-PL-11-S1.md), [S2](../evidence/2026-10-20-PL-11-S2.md) (CI thật) | P07 fresh-environment, snapshot cuối |
| R15 | Một điểm điều hướng, đồ thị giới hạn, handoff kiểu, phiên/checkpoint | đạt (phạm vi) | [PY-04-T2](../evidence/2026-10-09-PY-04-T2.md), [PL-12-S8](../evidence/2026-10-20-PL-12-S8.md) | live routing |
| R16 | Ingestion/Qdrant có phiên bản/phạm vi, so BM25 | đạt (phạm vi) | [PL-03-S2](../evidence/2026-10-07-PL-03-S2.md), [PL-04](../evidence/2026-10-07-PL-04.md); catalog thật: [runbook](../implementation/real-catalog-runbook.md), [results](results.md) 6.6 | chất lượng câu trả lời của agent trên catalog thật |
| R17 | Bộ nhớ ngắn/dài/chia sẻ, opt-in, retention | đạt (phạm vi) | [PY-04-T3](../evidence/2026-10-09-PY-04-T3.md), [PL-12-S4](../evidence/2026-10-20-PL-12-S4.md), [S5](../evidence/2026-10-20-PL-12-S5.md), [S6](../evidence/2026-10-20-PL-12-S6.md) | tác động xếp hạng chưa chấm (BL-11) |
| R18 | Reservation/replay/deadline, không claim exactly-once | đạt (phạm vi) | [PL-06-S1](../evidence/2026-10-11-PL-06-S1.md), [S2](../evidence/2026-10-11-PL-06-S2.md) | kiểm sự cố trên hosting thật |
| R19 | Langfuse trace sạch, dashboard, lỗi | đạt (phạm vi) | [PL-09-S1](../evidence/2026-10-13-PL-09-S1.md) | model live |
| R20 | Docker Compose, readiness, sao lưu/khôi phục | đạt (phạm vi) | [PL-10-S1](../evidence/2026-10-15-PL-10-S1.md), [S2](../evidence/2026-10-15-PL-10-S2.md) | fresh-environment P07, hosting |
| R21 | CI, runner an toàn, manifest phiên bản | đạt (phạm vi) | [PL-11-S1](../evidence/2026-10-19-PL-11-S1.md), [S2](../evidence/2026-10-20-PL-11-S2.md), [S3](../evidence/2026-10-20-PL-11-S3.md) | Playwright, Langfuse/Docker chưa trong CI |
| R22 | Bốn agent: cổng engineering và live riêng | một phần | [AG-02-S1](../evidence/2026-10-07-AG-02-S1.md), [AG-03-S1](../evidence/2026-10-07-AG-03-S1.md); pilot dev | nghiệm thu live theo vai trò |
| R23 | Ma trận QA và E2E UI/lỗi | một phần | [testing-strategy](../implementation/testing-strategy.md) | QA-08 cần held-out |
| R24 | Semantic layer thương mại | đạt (phạm vi) | [PL-01-S1](../evidence/2026-10-06-PL-01-S1.md), [S2](../evidence/2026-10-06-PL-01-S2.md) | không |
| R25 | 1 Coordinator + 3 chuyên viên, agent cards, handoff | đạt (phạm vi) | [PL-01-S3](../evidence/2026-10-06-PL-01-S3.md), [agent-cards](../implementation/agent-cards.md) | không |
| R26 | Review verdict của người, feedback có kiểm soát | một phần | [PL-12-S1](../evidence/2026-10-20-PL-12-S1.md), [S10](../evidence/2026-10-20-PL-12-S10.md); 33 record llm-judge + 9 record `human` (xác nhận, không mù) trên dev | review người trên held-out |
| R27 | Staging, quy trách nhiệm lỗi, rollback/fallback có nhãn | đạt (phạm vi) | [PL-10-S2](../evidence/2026-10-15-PL-10-S2.md), [PL-09-S1](../evidence/2026-10-13-PL-09-S1.md) | hosting thật |

Bổ sung 26/10/2026 (ngoài danh sách yêu cầu ban đầu): agent tư vấn sản phẩm của bản demo trên catalog thật, **đạt (phạm vi)** theo nghĩa trên: test của từng luật, CI, và các lần chạy thật ở [results](results.md) 6.7 (bộ câu của nhóm, chấm ràng buộc cứng); còn thiếu một lần chạy trọn bộ trên phiên bản cuối, bộ câu của người ngoài và người chấm chất lượng.

Cập nhật khi đóng backlog hoặc có kết quả P05. Mỗi dòng "chờ" hoặc "một phần" đã có mục tương ứng trong [backlog](../implementation/backlog.md).
