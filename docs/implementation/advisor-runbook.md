# Advisor — AG-03-S1

07/10/2026. [Evidence](../evidence/2026-10-07-AG-03-S1.md), [đợt09 và prompt tiếp](sessions/2026-10-07-09-ag03-s1.md), [plan](../superpowers/plans/2026-10-07-ag03-s1-advisor.md). Engineering đã kiểm chứng; lựa chọn và chất lượng tư vấn của LLM thật chưa nghiệm thu.

## Luồng và trách nhiệm

Coordinator → Product đọc Medusa facts/quotes → Support retrieval-only nếu combined → validated versioned handoff → Advisor chọn evidence → server kiểm tra lựa chọn/nguồn/điều kiện → dựng reply → Coordinator trả ChatResult.

Advisor không có tools. Model chỉ chọn sản phẩm, thứ tự, recommend/compare và trạng thái coverage; server viết tiêu đề, thuộc tính, giá, tồn kho và chính sách từ dữ liệu đã xác minh. Policy-only tiếp tục đi Support, không cần Advisor. BM25 vẫn mặc định; Qdrant/E5 candidate chỉ chạy explicit trong owned tests.

## Contract và cách kiểm tra

[advisor-grounding.ts](../../apps/backend/src/lib/ai/advisor-grounding.ts) khai báo strict `advisor-evidence-v1`; prompt `advisor-v4`:

```text
version: advisor-evidence-v1
mode: recommend | compare
status: selected | no-match | insufficient
products: [{ productId, variantId, factRef, quoteRef }]
policy: { version: support-evidence-v1, status: supported | partial | insufficient,
          claims: [{ text, citation: { passageId, sourceId, version } }] }
```

`selected` cần 1–10 product IDs không trùng và không quá query.limit; `no-match`/`insufficient` không selections. Lựa chọn phải khớp product/variant và toàn bộ factRef/quoteRef gồm sourceId/version/observedAt/demo. Không nhận model fields title/attributes/price/availability/free reply. Model trả tool calls hoặc JSON sai bị từ chối.

Trước model, inputs được parse/copy: conditions/sales, tối đa20facts/20quotes, passages và source consistency. Chặn duplicate facts/variants/quotes, source version/demo xung đột, variant không thuộc fact, quote sai currency/quantity hoặc product ngoài requested IDs. Snapshot copy ngăn caller sửa input trong lúc model sinh; đây là trusted handoff validation, không độc lập xác thực nguồn.

Lựa chọn đối chiếu ngân sách bằng decimal-string/BigInt: `unit`/`total`, `lt`/`lte`, đúng currency và quantity. Thuộc tính nguồn xác định không khớp thì reject; null/missing/blank giữ unknown và đánh dấu yêu cầu chưa đủ dữ liệu đối chiếu. Không suy thuộc tính từ tên hoặc variant ID. `no-match` bị từ chối nếu vẫn có quote đáp ứng kiểm tra điều kiện; `insufficient` có thể dùng để abstain khi có nguồn. Các guard này không chứng minh semantic relevance hay thứ tự tốt nhất.

## Hiển thị đúng nghĩa thương mại

Server dựng tất cả thuộc tính nguồn và các thuộc tính yêu cầu còn thiếu. Quote.amount là tổng giá cho quote.quantity của **một candidate**; comparison giữ từng offer riêng, không cộng thành giỏ hàng hoặc chia tiền bằng model. Giá0 giữ0; null hiển thị chưa có dữ liệu. Tồn kho available/unavailable/unknown nói rõ đủ số lượng/không đủ/chưa xác minh theo nguồn, không bảo đảm đặt hàng.

Combined reuse [Support renderer](support-runbook.md): claim bằng toàn bộ passage đã truy xuất, citation/version đúng, giữ qualifiers/phủ định. Product status và policy coverage độc lập; có thể tư vấn sản phẩm nhưng thiếu chính sách, hoặc trả chính sách khi không có sản phẩm. Abstention qua Coordinator không ép citation giả. Không yêu cầu policy thì không nhận policy claims. Public AssistantAnswer/ChatResult giữ schema, reply≤4000chars; overflow fail-closed, không cắt nguồn âm thầm.

Telemetry allowlist chỉ thêm adviceStatus/selectionCount và supportStatus/claimCount khi combined; không ghi prose, câu hỏi, product text hoặc key. Các trace/counters/handoff vẫn tuân theo budget đã có.

## Chạy kiểm chứng

Từ `apps/backend`, dùng Corepack pnpm10.11.1 và PostgreSQL local reachable; runner tự cấp DB test mới đã kiểm tra namespace/ownership, clear provider key, migrate skip-scripts và cleanup. Không trỏ runner vào dev DB.

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run test:unit -- advisor-acceptance
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- advisor
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- support
```

Advisor suite dùng Medusa adapters/PostgreSQL thật + BM25 fixture policies, scripted agent decisions. Support mode dùng Qdrant test container riêng,16storage/source tests với test-double vectors rồi16real E5CPU/scripted contract cases; không allocate PG. Không tự set target flags/test environment để dùng dịch vụ của người dùng.

## Evidence cần xem

- [15Advisor tests/16records](../evidence/logs/2026-10-07-ag03-s1/advisor-acceptance.json):13success records và3expected errors, gồm hai lượt đổi điều kiện.
- [16Support tests/17records](../evidence/logs/2026-10-07-ag03-s1/support-acceptance.json): combined deleted source abstention và citationv1 trên sourcev2 bị chặn.
- [Real E5 contract summary](../../ai-evals/runs/ag02-support-20261007073741810-fa7621a0/summary.json), [raw records](../../ai-evals/runs/ag02-support-20261007073741810-fa7621a0/records.jsonl), [review](../../ai-evals/runs/ag02-support-20261007073741810-fa7621a0/review.md):16/16, model selection scripted/oracle trong actual retrieved sources.
- [Policy smoke](../../ai-evals/runs/p03-policy-offline-20261007073302502/summary.json):3hard constraints, semantic audit pending.
- [Commands/cwd/exits](../evidence/logs/2026-10-07-ag03-s1/check-results.json), [source hashes](../evidence/logs/2026-10-07-ag03-s1/source-hashes.json), [run-source verification](../evidence/logs/2026-10-07-ag03-s1/run-source-verification.json).

## Live rubric và so sánh công bằng

Khi key local sẵn sàng, chuẩn bị pilot10–20devcases với nguồn đọc độc lập: product-only/compare/combined, đổi nhu cầu nhiều lượt, thiếu giá/tồn kho/thuộc tính, zero, unit/total/strict budget, thiếu và cập nhật/xóa policy. Giữ model/prompt/data/retrieval/versions/budgets, raw failures, usage và latency. Người review chấm đúng nhu cầu, lựa chọn/thứ tự hữu ích, coverage/abstention trung thực, đủ qualifiers, giá/quantity/source đúng, không bịa ưu điểm. Exact provenance và whole-passage equality là kiểm tra code; không thay điểm relevance/helpfulness của model.

Trước P05fair freeze, đề xuất B0 dùng cùng AdvisorEvidenceSchema/renderAdvisorEvidence cho product final và SupportEvidence renderer cho policy, cùng tools/data/provenance/output/budgets; B0 không có Coordinator riêng. B2 cần cùng guardrails. Đây là thiết kế parity **chưa triển khai**, phải chốt với protocol và live/E2E trước freeze. B0 hiện vẫn free prose; không so sánh quality thắng/thua ở S1. Provisional eval manifests stale; không chạy ai:eval validate/offline để regenerate vì split validation đọc held-out.

## Giới hạn và bước tiếp

Facts có thể aggregate thuộc tính nhiều variants; dữ liệu thiếu không xác nhận match variant. observedAt là snapshot, không real-time stock reservation hoặc kiểm tra update sau generation/trước commit. Nội dung độc hại vẫn có thể nằm trong title/attributes/policy trích nguồn; tool/schema permissions đã chặn, content safety/UI escaping/PL-07 còn pending. Nguồn demo không chứng minh chất lượng trên data thật. PG logs có cảnh báo reset/teardown và Jest force-exit; passing tests không là production readiness hoặc leak-free proof.

Tiếp theo **PL-02 LangGraph** sau xác nhận đợt09: giữ1Coordinator/runtime behavior/budgets/public API, kiểm tra graph state/checkpoint authority, không thêm agent. Live acceptance, memory, API/UI, deployment/monitoring và frozen evaluation có gates riêng.
