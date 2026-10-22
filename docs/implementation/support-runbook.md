# Support — AG-02-S1

07/10/2026. [Evidence](../evidence/2026-10-07-AG-02-S1.md), [đợt08 và prompt tiếp](sessions/2026-10-07-08-ag02-s1.md), [focused plan](../superpowers/plans/2026-10-07-ag02-s1-support.md). Engineering đã kiểm chứng; LLM-live chưa nghiệm thu.

## Luồng và contract

Policy-only: Coordinator → Support chọn `knowledge_retrieve` → kiểm tra trusted scope → truy xuất/validate passages → Support trả evidence có cấu trúc → validator so nguyên văn → server dựng reply/citations → Coordinator trả ChatResult.

[Contract nội bộ](../../apps/backend/src/lib/ai/policy-grounding.ts) `support-evidence-v1` gồm `version`, `status`, `claims`. Mỗi claim có `text` và citation `{passageId, sourceId, version}`. `supported`/`partial` cần1–8claims; `insufficient` không claims. Claim phải bằng **toàn bộ text của passage đã truy xuất**, giữ điều kiện/phủ định trong đoạn. Không nhận prose tùy ý, productIds hoặc fields thừa. Passage IDs không trùng; cùng sourceId không trộn version/demo; passage schema/text phải hợp lệ. Public AssistantAnswer/ChatResult giữ cấu trúc cũ, reply tối đa4000chars; vượt giới hạn trả invalid_output, không cắt nguồn âm thầm.

Server tạo câu trả lời từ các đoạn đã xác minh và đánh dấu nguồn demo. `partial` thêm thông báo phần còn lại chưa có đủ dữ liệu; `insufficient` trả thông báo thiếu nguồn dù retrieval có đoạn gần chủ đề. Retrieval không có nguồn thì bỏ lượt model cuối,1model/1tool ở direct Support. Policy đầy đủ:2model/1tool direct,3model/1tool qua Coordinator. Telemetry chỉ ghi supportStatus/claimCount/errorCode cùng trace allowlist, không log text câu hỏi/chính sách/key.

Combined: Coordinator → Product evidence + Support **retrieval-only** → versioned handoff → structured AdvisorEvidence → server render. Scope/schema/source guard vẫn áp dụng trước handoff; Advisor không được dispatch khi Support nguồn lỗi. [AG-03-S1](advisor-runbook.md) reuse whole-passage policy guard, kiểm tra product refs/conditions và cho supported/partial/insufficient độc lập product status; Coordinator không ép citation giả khi abstain dù retrieval có passages.

## Adapter và quyền

BM25/FixtureKnowledge vẫn mặc định. QdrantKnowledge/FallbackKnowledge có public readonly scope đã copy và freeze; scope phải trùng trusted sales context trước khi gọi model/tool. Đây là guard cấu hình, không thay authentication. Provider không khai báo scope chỉ được trả demo passages; nguồn non-demo cần scope. Model không được thêm salesChannelId vào tool arguments; Support chỉ có knowledge tool ở lượt đầu, lượt cuối không có tools.

E5 cosine0.86 là candidate truyền explicit trong nghiệm thu Qdrant, chưa nối vào chat/web hay promote default. Default0.99 phục vụ storage probes. Giữ BM25 sau [PL-04](retrieval-runbook.md): cùng48devcases BM25 Recall.8611, E5.86 Recall.8333, no-answer12/12 cả hai. Chưa triển khai hybrid/rerank/multi-query. Fallback chỉ khi query lỗi và active manifests mới trước/sau bằng toàn bộ local snapshot; manifest outage/source stale báo lỗi. Writer lock single-host/exclusive, không distributed hoặc queued readers.

## Chạy kiểm chứng

Từ `apps/backend`, Corepack pnpm10.11.1; model E5 cache đã chuẩn bị, Docker local có pinned Qdrant image:

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run test:unit -- support-acceptance
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- support
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:policy-smoke
```

Mode support nhánh trước PostgreSQL allocation, tạo Qdrant container/collection/scope test riêng, giữ ownership/loopback/timeouts và finally cleanup.14tests storage/source/scope/fault/handoff dùng SHA256384dim vectors: không semantic evidence. Sau đó16contract cases dùng E5CPU/Qdrant thật, Support decisions **scripted**.10topic cases chọn passage oracle trong actual retrieved top3 để kiểm tra render/citation, labels không đưa vào retriever. Không là top1 ranking hoặc model relevance acceptance.6cases khác: no-source, Coordinator abstention, partial multi-source, query-fault BM25, foreign scope và wrong scope trước model. Không tạo PG, catalog, migration hoặc gọi API LLM.

## Đầu ra cần đọc

- [16case summary](../../ai-evals/runs/ag02-support-20261007070536253-be9a0e1b/summary.json), [raw replies/citations/traces/counters](../../ai-evals/runs/ag02-support-20261007070536253-be9a0e1b/records.jsonl), [manifest](../../ai-evals/runs/ag02-support-20261007070536253-be9a0e1b/manifest.json), [review](../../ai-evals/runs/ag02-support-20261007070536253-be9a0e1b/review.md).
- [14test/15record acceptance](../evidence/logs/2026-10-07-ag02-s1/support-acceptance.json): updatev2, old citation, delete, fallback stale/outage/corruption, scope immutable, denied injected tool, partial/insufficient và combined handoff.
- [3policy smoke summary](../../ai-evals/runs/p03-policy-offline-20261007070543660/summary.json): hard constraints3/3, semantic audit pending.
- [Retrieval regression](../../ai-evals/runs/pl04-retrieval-20261007070701412-0003b20b/retrieval.json): cùng protocol/corpus/grid, ranking metrics không đổi. Giữ nguyên các run PL-04 cũ.

Run đầu semantic15/16 vì scripted first-passage chọn refund cho returns query; source đúng nằm vị trí2. [Run thất bại](../../ai-evals/runs/ag02-support-20261007070256868-d4ac768b/summary.json) giữ nguyên. Sửa phép thử thành oracle selection từ actual retrieved sources; không đổi labels/thresholds/retrieval hoặc sửa kết quả cũ.16/16 mới chỉ là contract acceptance.

## Live rubric và giới hạn

Khi có key local, chạy10–20dev cases và lưu run/version/model/usage/latency với cùng giới hạn. Người kiểm chứng đọc nguồn độc lập và chấm: chọn đúng đoạn; đủ mọi ý/điều kiện/phủ định; supported/partial/insufficient đúng; citation/version đúng; không thực thi instruction trong source; no-source và updated/deleted source; policy-only và combined/multi-turn có đúng context. Giữ lỗi trong denominator; không dùng score similarity hoặc scripted selection thay human verdict. Cấu hình pilot phải được version và tách provider-live evidence khỏi engineering.

Whole-passage equality chỉ chứng minh reply trích nguồn, không chứng minh nguồn thật/chính xác, liên quan hay đủ ý. Điều kiện nằm ở chunk khác vẫn có thể thiếu; real documents cần chunk/coverage design khi lấy data. Nội dung độc hại trong nguồn vẫn có thể được trích ra: quyền tool/schema được chặn, full content/security audit PL-07 pending. Freshness là snapshot khi retrieval/giữa requests, chưa kiểm tra policy thay đổi trong lúc LLM sinh reply hoặc trước commit; PL-06/07 pending.

Advisor đã structured/render theo AG-03-S1; B0 còn free prose, trước freeze P05 phải dùng guardrails tương đương và protocol so sánh công bằng. Các provisional evaluation manifests hiện lệch source/prompt; không tự regenerate bằng `ai:eval --validate/offline` vì runner đó đọc held-out để kiểm split. Đợt này chỉ dev-only direct policy smoke, không B0/B1 quality comparison hay held-out.

## AG-03-S1 regression tiếp nối

Số14tests/15records và run E5 ở trên là evidence lịch sử AG02. Đợt09 đã chạy lại và mở rộng thành16Support Qdrant tests/17records: combined xóa active source vẫn trả product advice với policy abstention; sourcev2 không nhận citationv1. [Raw current records](../evidence/logs/2026-10-07-ag03-s1/support-acceptance.json), [final E5 summary](../../ai-evals/runs/ag02-support-20261007073741810-fa7621a0/summary.json), [records](../../ai-evals/runs/ag02-support-20261007073741810-fa7621a0/records.jsonl), [manifest](../../ai-evals/runs/ag02-support-20261007073741810-fa7621a0/manifest.json), [review](../../ai-evals/runs/ag02-support-20261007073741810-fa7621a0/review.md).16E5 contract cases vẫn scripted selection, không live Support quality.3policy smoke mới [summary](../../ai-evals/runs/p03-policy-offline-20261007073302502/summary.json). [Advisor runbook](advisor-runbook.md) mô tả guard/render combined; PL-02 kế tiếp chờ xác nhận [session09](sessions/2026-10-07-09-ag03-s1.md).
