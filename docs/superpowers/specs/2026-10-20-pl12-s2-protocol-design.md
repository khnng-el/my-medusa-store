# PL12-S2 — Design và task plan: evaluation protocol và freeze tooling

Ngày 20/10/2026. Trạng thái: **đã implement T0-T6, xem [evidence](../../evidence/2026-10-20-PL-12-S2.md).** Nguồn: [đề cương mục 6](../../do-an-ai-multi-agent.md), [master plan PL-12](../plans/2026-10-06-complete-pipeline.md), [review-rubric](../../implementation/review-rubric.md).

## Phạm vi

Trong S2: tài liệu protocol (B0/B1/B2 công bằng, metric và mẫu số, thống kê theo cụm family, retrieval study và memory study tách riêng, quy trình freeze); manifest máy đọc ở trạng thái draft; công cụ `ai:protocol check|freeze` có test; smoke trong CI.

Ngoài S2: chạy live, implement B2 trong runner, chọn model/generation/ceilings/pricing, tạo memory-study cases, thực sự freeze, chạy held-out, P05/P06.

## Quyết định

- **Một khối `shared` cho mọi thứ phải giống nhau giữa B0/B1/B2**; chỉ prompt khác theo cấu hình. Tính công bằng được bảo đảm bằng schema chặt, không bằng quy ước.
- **Ablation duy nhất** là bỏ `advisor-agent` ở B2; validator luôn được giữ (schema literal).
- **Không tự điền giá trị chưa xác minh**: model, generation, ceilings, pricing, tool contract version, prompt versions, audit seed, memory cases, readiness đều là `null`/`false` và được liệt kê là pending. Một giá trị tool-contract tự đặt ban đầu đã bị bỏ vì source không có định danh đó.
- **Freeze chỉ ghi file mới** khi `check` sạch và hết pending; hash nội dung bỏ phần ghi thời điểm để ổn định; sửa sau freeze lệch hash.

## Task plan và kết quả

| Task | Nội dung | Kết quả |
|---|---|---|
| T0 | Preflight | đĩa 16 GiB, Docker 16/9/8/7, git sạch |
| T1 | Test RED cho check/freeze | thiếu module (đúng) |
| T2 | Schema + check + freeze | 8 test xanh |
| T3 | Manifest draft + doc protocol | check sạch, 14 mục pending |
| T4 | CLI `ai:protocol` + smoke CI | freeze bị từ chối, không có file frozen |
| T5 | Hồi quy | 509 test/43 suites, tsc, lint, Python 418, raw 109 file không đổi |
| T6 | Docs, audit, commit/push, CI | xem evidence |
