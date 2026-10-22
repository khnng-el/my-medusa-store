# P05 — Freeze và thực nghiệm B0/B1/B2

> Scope/lịch cập nhật 06/10/2026: dùng [ROADMAP](../../../ROADMAP.md), [complete pipeline](../complete-pipeline.md), [master plan](../../superpowers/plans/2026-10-06-complete-pipeline.md) và [QA strategy](../testing-strategy.md). Lịch/quỹ giờ ghi dưới đây là kế hoạch ban đầu; evidence/tasks core được giữ, task mở rộng và agent gates theo master plan.

Lịch: ngày 21–24 / tuần 8. Quỹ: 28 giờ. Đầu vào: PL-12 protocol, AG live gates, PL engineering/QA áp dụng và P04 full E2E/dev regression đạt, cases/split từ P01 và đủ labels/oracle. Đây là đánh giá đồ án, không thay thế tests quyền/commerce.

## Luồng

Chốt protocol/rubric → validate cases/split → freeze manifest → chạy configurations trên cùng môi trường → raw results → automatic scoring/manual rubric → metrics/uncertainty → error analysis. Không tuning prompt trên held-out.

## Tasks/files

| Task | Files | Deliverable |
|---|---|---|
| P05-T1 | `ai-evals/README.md`, `cases/{dev,held-out}.jsonl`, `manifests/`, `docs/report/evaluation-protocol.md` | Freeze hash/config/split, rubric và ceilings |
| P05-T2 | `ai-evals/scripts/{run,score}.ts`, run metadata/raw results, config B2 trong AI code | Tối thiểu 360 scenario runs cho 3 configs × 60 held-out × 2 repeats |
| P05-T3 | `scripts/summarize.ts`, summaries/plots, `docs/report/results.md`, `docs/report/error-analysis.md` | Metrics, biến thiên/khoảng tin cậy và kết luận có giới hạn |

B2 chốt trước khi xem held-out: bỏ Advisor riêng, Product specialist trả final answer qua cùng validator; nhánh policy không thay. Báo cáo theo nhóm product/policy/combined vì ablation không tác động mọi nhánh như nhau. Không bỏ scope/permission/validator khỏi server.

## Protocol thực hiện

1. Validate đủ 120 scenario families/cases, 60/60 split; multi-turn/near duplicates cùng split. Cases tham chiếu fixtures/Medusa smoke IDs qua mapping ổn định, không có oracle ID không tồn tại.
2. Chốt retrieval corpus/version, model/version, prompt hashes, tool versions, generation settings, memory policy/state reset, embedding/index versions, tổng ceilings và adapter. B0/B1/B2 cùng dữ liệu/tool/context; không so B0 fixture với B1 Medusa như một phép so kiến trúc.
3. Giữ benchmark chuẩn trên fixture có oracle tái lập. Chạy integration smoke Medusa riêng để kiểm chứng adapter; nếu thêm benchmark Medusa phải báo riêng cùng snapshot, không trộn metric không tương đương.
4. Freeze commit/dirty patch hash, dataset hash, runner/version, environment, config/pricing snapshot. Không tự commit thay đổi khác của người dùng.
5. Randomize/counterbalance thứ tự configs, reset session giữa scenario; multi-turn trong scenario giữ cùng state. Tôn trọng provider limits, không chạy concurrency cao khiến lỗi rate limit thành chất lượng agent.
6. Tối thiểu hai repeats/config trên held-out: 360 scenario runs, số model turns có thể lớn hơn. Lưu failure/timeouts trong denominator; có retry phải ghi retry budget và usage.
7. Score hard constraints/ID với oracle; semantic helpfulness/grounding/citation bằng rubric. Nếu LLM judge, human audit ít nhất 20% judged samples và ghi bất đồng/giới hạn; không để model tự chấm là kết luận duy nhất.
8. Grounding mini-study trên 20 dev policy questions public/synthetic: cùng agent/model, có context và không cấp context, cùng quyền an toàn. Chạy offline và báo riêng; mục tiêu khảo sát ảnh hưởng context, không thay held-out comparison.
9. Tổng hợp theo config/task family: task success, constraint, grounding, citation, multi-turn, p50/p95, tokens/tool calls và verified cost. Unknown cost giữ null.
10. Báo cáo số mẫu, repeat variability; bootstrap theo scenario khi có đủ sample cho interval, không coi turns cùng scenario là samples độc lập. Phân tích ít nhất một nhóm lỗi có ví dụ cụ thể mỗi branch.

## Raw result tối thiểu

Mỗi record có runId, caseId, configurationId, repeat, hashes, adapter, result/allowed source references đã làm sạch, tool/LLM counts, input/output tokens, wall latency, verified cost hoặc null, errors, hard score và rubric score. Không lưu session capability, API key, cookie/headers hoặc raw PII.

Tạo command thực tế trong `ai-evals/README.md` cho validate/freeze/run/score/summarize. Runner phải kiểm tra freeze manifest trước mỗi run và từ chối config/hash khác; không ghi tên script chưa tồn tại như đã chạy thành công.

## DoD

- [ ] Manifest khóa cấu hình/split/provenance; held-out không dùng để tuning.
- [ ] B0/B1/B2 có cùng cơ sở so sánh và tối thiểu hai repeats.
- [ ] Raw results gồm cả failures; rubric/oracle nguồn rõ, human audit khi cần.
- [ ] Báo cáo metrics, uncertainty, cost/latency trade-off và failure cases.
- [ ] Mini-study context báo riêng, không làm lộ data thật hoặc tắt guardrails server.
- [ ] Kết luận trung thực, kể cả multi-agent không tốt hơn B0.
- [ ] Tests/regression bị ảnh hưởng bởi B2 được chạy trước freeze; evidence/progress cập nhật.

## Prompt thực hiện

```text
Thực hiện P05 theo docs/implementation/phases/05-evaluation.md.
Đọc spec, architecture, requirements, progress/evidence và ai-evals code/cases hiện tại.
Đọc PL-12 và QA-08; các AG live/engineering gates áp dụng phải có evidence.
Chốt B2 bỏ Advisor riêng, protocol/rubric/ceilings/pricing trước held-out.
Kiểm tra leakage/family split/oracle mapping, freeze commit/config/prompt/tool/data hashes.
Chạy B0/B1/B2 cùng model/tools/data/context, tối thiểu 2 repeats × 60 held-out;
lưu failures/timeout và usage, không chỉ giữ kết quả đẹp. Session reset giữa scenarios.
Chấm hard constraints tự động, semantic/citation bằng rubric; audit bằng người khi dùng judge.
Làm grounding mini-study offline riêng trên dev policies, giữ quyền an toàn.
Tổng hợp metrics/uncertainty/task-family/error examples, không bịa cost hoặc kết quả thắng.
Không sửa prompt theo held-out; nếu cần sửa phải ghi protocol change và dùng tập mới cho kết luận độc lập.
Cập nhật scripts/commands thực tế, raw-result policy, report/evidence/progress.
Kết thúc với DoD P05 và các giới hạn; không tự chuyển P06.
```
