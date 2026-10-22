# P06 — Báo cáo, runbook và hồ sơ bảo vệ

> Scope/lịch cập nhật 06/10/2026: dùng [ROADMAP](../../../ROADMAP.md), [complete pipeline](../complete-pipeline.md), [master plan](../../superpowers/plans/2026-10-06-complete-pipeline.md) và [QA strategy](../testing-strategy.md). Lịch/quỹ giờ ghi dưới đây là kế hoạch ban đầu; evidence/tasks core được giữ, task mở rộng và agent gates theo master plan.

Lịch: ngày 25–27 / tuần 9. Quỹ: 20 giờ ngoài phần tài liệu đã viết trong các giai đoạn trước. Phụ thuộc P05 có kết quả thật. Không tự dựng kết quả mới để điền báo cáo.

## Tasks/files

| Task | Files | Deliverable |
|---|---|---|
| P06-T1 | `docs/report/{outline,introduction,related-work,design,implementation,results,error-analysis,conclusion}.md`, requirement matrix | Báo cáo có trích nguồn thực và liên kết evidence |
| P06-T2 | `docs/implementation/local-setup.md`, `docs/demo/{script,slide-outline}.md`, `docs/report/limitations.md`, `ai-evals/README.md` | Runbook, demo, slide outline và giới hạn |

## Cách làm

1. Đối chiếu rubric giảng viên nếu đã có; nếu chưa có, ghi hồ sơ kỹ thuật đề xuất và phần hình thức chưa xác nhận. Không tự nhận đáp ứng mọi quy định trường.
2. Khảo sát nghiên cứu liên quan bằng nguồn đọc thực sự; lưu tên, năm, URL/DOI và phần liên quan. Không bịa paper/citation. Phân biệt agent orchestration, tool grounding, RAG và deterministic commerce logic.
3. Viết vấn đề/mục tiêu/use cases, method, diagrams, contracts, integration và implementation contributions. Nêu rõ catalog/checkout/auth nền là Medusa, không tính là code đồ án tự viết.
4. Results lấy từ P05 raw summaries/manifest; mỗi bảng/biểu đồ có sample count/config/data/provider version. Không dùng mục tiêu 85%/90%/12s như số đã đạt.
5. Giải thích hạn chế fixture/policy demo, model/provider, human rubric, sample size và production limits. Không suy ra business lift, personalization hoặc generalization trên data thật chưa có.
6. Runbook có setup fresh checkout, dependency/DB mới/config mẫu/migrations/fixture apply đúng scope, commands unit/integration/eval/UI và troubleshooting. Không chứa secret.
7. Demo 8–12 phút: kiến trúc ngắn, tìm/hỏi tiếp/so sánh, policy citation, failure case, trace, bảng B0/B1/B2 và kết luận. Chuẩn bị câu hỏi về lý do chọn agent, fairness, leakage, latency/cost và giới hạn.
8. Tạo slide outline và notes; deck/Word/PDF chính thức theo mẫu trường khi có yêu cầu, dùng skill chuyên dụng tương ứng. Không cài tool làm tài liệu không cần thiết trong lượt chỉ viết Markdown.

## DoD

- [ ] Báo cáo nhất quán với code và số liệu đã đo, citation có nguồn thật.
- [ ] Requirement matrix dẫn tới evidence và giới hạn chưa đạt.
- [ ] Sơ đồ khớp execution traces; không báo mọi request chạy mọi agent.
- [ ] Runbook có command thực tế, fresh setup rõ và không chứa secret.
- [ ] Slide outline/demo script đủ trình bày và có failure/limitations.
- [ ] Evidence/progress cập nhật; chưa tuyên bố tái lập trước P07.

## Prompt thực hiện

```text
Thực hiện P06 theo docs/implementation/phases/06-delivery.md.
Đọc source/diagrams hiện tại, requirement matrix, raw results/manifests và evidence P00–P05.
Hoàn thiện báo cáo đồ án bằng tiếng Việt, related work có nguồn thực,
method/implementation/results/error analysis/limitations và hồ sơ bảo vệ.
Phân biệt starter Medusa với đóng góp sinh viên; không bịa citation, benchmark hoặc độ chính xác.
Mọi bảng/biểu đồ dẫn tới run manifest và số mẫu; mục tiêu chưa đạt phải ghi rõ.
Viết runbook commands thực tế, demo script 8–12 phút và slide outline/notes.
Nếu chưa có rubric trường, ghi phần chưa xác nhận và vẫn hoàn thiện hồ sơ kỹ thuật độc lập.
Không tạo deck/docx/pdf hoặc gọi dịch vụ xuất bản khi chưa được yêu cầu.
Cập nhật links/evidence/progress; kết thúc với DoD P06, không tự thực hiện P07.
```

## Hồ sơ mở rộng

Báo cáo bao gồm ba pipeline, LangGraph state/session authority, memory policy, ingestion/Qdrant, trust, Langfuse, Docker/CI/restore và QA-01…08; link evidence AG/PL, phân biệt chức năng starter và đóng góp AI. Rubric tốt nghiệp của trường cần mapping khi được cung cấp.
