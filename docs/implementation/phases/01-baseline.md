# P01 — Hợp đồng dữ liệu, fixtures và baseline một agent

> Scope/lịch cập nhật 06/10/2026: dùng [ROADMAP](../../../ROADMAP.md), [complete pipeline](../complete-pipeline.md), [master plan](../../superpowers/plans/2026-10-06-complete-pipeline.md) và [QA strategy](../testing-strategy.md). Lịch/quỹ giờ ghi dưới đây là kế hoạch ban đầu; evidence/tasks core được giữ, task mở rộng và agent gates theo master plan.

Lịch: ngày 4–7 / tuần 2–3. Quỹ: 30 giờ. Đầu vào: P00 có evidence; chưa cần catalog trong DB. Đầu ra: B0 một agent dùng tool trên fixture, provider pilot thật và eval runner dev.

Thực hiện ngày 05/10/2026: [T1 verified](../../evidence/2026-10-05-P01-T1.md), [T2 offline/live pending](../../evidence/2026-10-05-P01-T2.md), [T3 offline/live pending](../../evidence/2026-10-05-P01-T3.md). Kế hoạch thao tác: [P01 plan](../../superpowers/plans/2026-10-05-p01-baseline.md). [AI runbook](../../../ai-evals/README.md) có commands thực tế. Cổng P01 chưa đạt vì chưa có key/pilot thật; không tự chuyển P02.

## Luồng và interfaces

Yêu cầu tiếng Việt → `runBaseline(message, RunContext)` → provider lập tool calls có schema → dispatcher thực thi CatalogProvider/CommerceProvider/KnowledgeProvider → provider tạo ChatResult → validator → trace/usage.

B0 là một vai trò LLM, có thể có nhiều lượt tool/model trong budget; không hạn chế thành một lượt gọi khiến so sánh với B1 thiếu công bằng. Fixtures nằm trong source kiểm thử, không seed vào DB. Names và types dùng [architecture](../architecture.md); chốt schema TypeScript/Zod trong `contracts.ts` trước khi làm caller.

## Task và file

| Task | File tạo/sửa | Deliverable |
|---|---|---|
| P01-T1 | `apps/backend/src/lib/ai/contracts.ts`, `fixtures/products.json`, `fixtures/policies.json`, `adapters/fixture-{catalog,commerce,knowledge}.ts`, `__tests__/contracts.unit.spec.ts`, `__tests__/fixture-adapters.unit.spec.ts` | Hợp đồng/null/provenance và fixtures 20–30 products, 8–12 passages |
| P01-T2 | `provider.ts`, `budget.ts`, `telemetry.ts`, `__tests__/provider.unit.spec.ts`, backend `.env.template`, dependency ở backend nếu cần | Structured output, live pilot, usage/error đã làm sạch |
| P01-T3 | `tools/{catalog,commerce,knowledge}.ts`, `baseline.ts`, `prompts/baseline.ts`, `validation.ts`, `__tests__/baseline.unit.spec.ts`, `scripts/ai-smoke.ts`, `ai-evals/scripts/run.ts`, `ai-evals/cases/{dev,held-out}.jsonl`, `ai-evals/README.md`, backend `package.json` | B0 + runner, split/case manifest, dev pilot |

Các task này là hướng dẫn thực hiện, không scaffold toàn bộ upfront. Trước từng task viết kế hoạch nhỏ với test cụ thể và chữ ký đầy đủ từ contracts đã chốt; không hỏi lại scope đã duyệt. Chưa có MedusaAdapter nên không gọi mock là kết nối commerce thật.

## Thứ tự làm

1. Chốt schema cho SalesContext, ProductQuery, ProductFact, VariantQuote, PolicyPassage, ChatResult, RunContext. Quantity là số nguyên dương; limit và attribute lengths có trần.
2. Test invalid budget, unknown attribute/null, sai currency, ID trùng và fixture provenance trước khi implement adapters. Unknown stock giữ unknown; không coi bằng 0.
3. Fixture search/filter deterministic; quote scope theo channel/region; policy tool trả đoạn/source rõ. Chọn decimal utility khi chốt amount contract, không dùng LLM tính tiền.
4. Chọn một provider/model bằng live pilot 10–20 dev cases; kiểm tra model thực sự hỗ trợ JSON/tools và usage. Secret chỉ local; biến trong template không có giá trị thật.
5. Implement provider abstraction/dispatcher, lỗi auth/network/JSON/truncated response và timeout. Không serialize upstream raw error/header.
6. Implement B0 loop có Budget và trace; model không có quyền shell/filesystem/arbitrary HTTP. Test loop vượt budget bị dừng.
7. Làm runner dev qua cùng entry point application, config ID `B0`, dữ liệu fixture có phiên bản. Backend script dùng runtime/devDependency đã chọn; không tạo thêm lockfile/workspace ngoài kế hoạch.
8. Tạo đủ 120 scenarios có oracle, 60 dev/60 held-out theo scenario family. Nhãn có allowed IDs, constraints, policy source khi cần. Version/hash split; không chạy hoặc chỉnh prompt từ held-out ở P01. Hoàn thiện đánh giá/run manifests ở P05.

Ví dụ một oracle dev để hiện thực hóa schema case, không khóa format nếu contracts yêu cầu thêm trường:

```json
{
  "id": "dev-search-001",
  "family": "budget-basic",
  "split": "dev",
  "context": {"regionId":"fixture-region","salesChannelId":"fixture-channel","currency":"USD"},
  "turns": [{"message":"Tìm sản phẩm dưới 30 USD"}],
  "expected": {"mustUseCatalogTool":true,"maxBudget":{"amount":"30","currency":"USD"},"allowUnknownPrice":false},
  "demo": true
}
```

IDs trong oracle phải tham chiếu fixtures hiện có và có ground truth; không đo task success chỉ bằng câu trả lời chứa từ khóa. Policy retrieval bước này dùng fixture matcher đơn giản, P03 thay retrieval thực sự và cập nhật cả B0/B1.

## Kiểm chứng và DoD

Từ backend, khi tests đã được tạo:

```bash
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/contracts.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/fixture-adapters.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/provider.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/baseline.unit.spec.ts
rtk corepack pnpm run lint
rtk corepack pnpm exec tsc --noEmit
```

Chốt lệnh runner/smoke thực tế ở `ai-evals/README.md`, chạy pilot thật và lưu evidence riêng; chưa có script thì tạo script theo task, không ghi lệnh giả đã chạy.

- [x] Contracts/adapters có unit tests meaningful, không chỉ lặp implementation.
- [x] Fixture IDs/provenance/null và currency/channel behavior đúng.
- [ ] Provider thật thành công, usage được ghi; schema/lỗi không lộ key.
- [ ] B0 thật gọi tool và chọn ID từ kết quả, không chỉ nhét toàn bộ catalog vào prompt.
- [x] Runner dev dùng cùng contracts và trả raw metrics/trace đã làm sạch (scripted offline smoke; live pending).
- [x] 120 cases/split version hóa, held-out chưa dùng để tuning (structural checks; semantic family audit thuộc P05).
- [ ] Pricing xác minh hoặc cost giữ unknown; budget pilot được ghi.
- [ ] Evidence/progress có cả mock và live provider, chưa báo Medusa E2E.

## Prompt thực hiện

```text
Thực hiện P01 theo docs/implementation/phases/01-baseline.md.
Đọc docs/README.md, ROADMAP.md, architecture.md, requirements.md và progress.md.
Kiểm tra cổng P00 bằng evidence/source. Thực hiện P01-T1 đến T3, tạo kế hoạch task
với interfaces và test cụ thể trước khi viết code; bảo toàn dirty changes.
Chốt contracts trước caller. Fixtures chỉ trong source/test, không seed DB hoặc tải data thật.
Làm một provider thật và baseline B0 có tool loop/budget/trace; không tạo multi-agent ở P01.
Case dev/held-out tách theo family; không chạy/tuning bằng held-out.
Tra docs provider/Medusa đúng phiên bản; không đoán tên model, currency units hay API.
Kiểm chứng unit/schema/failure và pilot provider thật; ghi usage/cost đúng mức xác minh.
Cập nhật ai-evals/README.md với lệnh thực sự chạy được, evidence và progress sau mỗi task.
Kết thúc bằng cổng P01 và bước P02; không tự chạy P02.
```
