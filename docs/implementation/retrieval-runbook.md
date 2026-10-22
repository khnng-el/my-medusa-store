# Retrieval — PL-04

07/10/2026. [Evidence](../evidence/2026-10-07-PL-04.md), [đợt07/prompt tiếp](sessions/2026-10-07-07-pl04.md), [ingestion/model/lifecycle](knowledge-index-runbook.md).

## Corpus và protocol

[Protocol dev v1](../../ai-evals/manifests/retrieval/protocol-v1.json) khai báo trước grid11thresholds/k3, target no-answer=1/Recall≥.8/0failures và sort Recall→MRR→threshold tăng. [Dedicated dev cases](../../ai-evals/cases/retrieval-dev.json):24positive và12negative. Runner thêm12legacy policy turns từ dev.jsonl: tổng36positive/12negative. Legacy policy topics return/shipping có6variations, không36mẫu độc lập. Không đọc held-out/không tuning hay claim quality từ file labels.

10policy demo → buildSnapshot cùng source/document/version/chars600/model/scope → hashed chunk IDs dùng cho cả Bm25Index và E5/Qdrant. Oracle document IDs ánh xạ sang toàn bộ chunks tài liệu; hiện mỗi tài liệu chỉ1chunk. Các tài liệu dài cần oracle chunk phù hợp trước study khác. FixtureKnowledge legacy giữ IDs để không đổi baseline/tool validation hiện tại. Không đổi contract agent trong PL-04.

[Final manifest](../../ai-evals/runs/pl04-retrieval-20261007060504927-bb17766f/manifest.json), [chunks](../../ai-evals/runs/pl04-retrieval-20261007060504927-bb17766f/chunks.json), [raw scores/queries](../../ai-evals/runs/pl04-retrieval-20261007060504927-bb17766f/records.jsonl), [mọi cấu hình](../../ai-evals/runs/pl04-retrieval-20261007060504927-bb17766f/retrieval.json), [error analysis](../../ai-evals/runs/pl04-retrieval-20261007060504927-bb17766f/error-analysis.json), [review](../../ai-evals/runs/pl04-retrieval-20261007060504927-bb17766f/review.md). Manifest pin model/runtime/source/lock/config/data/protocol hashes và actual local target. [Run trước](../../ai-evals/runs/pl04-retrieval-20261007055932640-8a7ce202/retrieval.json) giữ nguyên; final source sửa startup failure evidence, kết quả ranking/threshold giống nhau.

## Chạy

Từ apps/backend, packageManager pnpm10.11.1/Corepack; Docker có image pin và model cache chuẩn bị theo knowledge runbook:

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- retrieval
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:retrieval
```

Mode retrieval tạo Qdrant container test sở hữu, loopback port/name/label riêng →11integration cases bằng test-double vectors → chạy ai:retrieval --benchmark bằng E5 local thật → finally validate ownership/dọn container. Không PostgreSQL. DEEPSEEK key/DATABASE_URL được clear trong runner, không gọi API. Collection và user services khác giữ nguyên, model/image cache giữ lại. Chỉ hỗ trợ mode allowlisted, không target flags tuỳ ý.

`ai:retrieval` không flags vẫn legacy lexical12devturns. `--benchmark` là flag mới duy nhất, đòi environment test hợp lệ từ safe runner; thiếu env hoặc flags khác fail trước writes. Không tự điền AI_QDRANT_TEST env để trỏ collection của người dùng. Mỗi benchmark tạo thư mục run mới, không ghi đè. Manifest/chunks lưu trước model load; lỗi startup giữ scheduled/attempted=0 và safe errorCode trong failure.json, không giả các lượt chưa chạy. Per-query errors nằm trong raw/metric denominator; runner exit1 cho failures, quality gate không đạt vẫn lưu kết quả đầy đủ/status pending.

## Ranked retrieval và fallback

[QdrantKnowledge](../../apps/backend/src/lib/ai/adapters/qdrant-knowledge.ts) có retrieveRanked trả passage/score đã xác minh với active manifest; retrieve giữ contract passages. BM25 max500 theo snapshot, query≤500chars/limit1–8. Cosine0.99 default vẫn là storage exact-vector probe, không semantic default. Candidate0.86 được truyền explicit ở Support isolated acceptance, chưa nối chat/default runtime.

[FallbackKnowledge](../../apps/backend/src/lib/ai/adapters/fallback-knowledge.ts) nhận store/embedding/trusted scope/documents/threshold. Snapshot local defensive copy; scope copy trước cả vector/lexical. retrieveWithStatus trả mode vector/bm25-fallback/no-source, generation và transient cause; retrieve chỉ passages.

Luồng: cùng writerKey/shared lock root → fresh active manifest → vector query → nếu upstream/network/timeout thì reread manifest → before/after đều deep-equal local snapshot → lexical fallback. Equality gồm scope/model/chunker/generation/document/chunk/source/version/demo/hash. Missing/empty scope trả[]; local snapshot cũ sau update hoặc khác non-empty scope không được fallback. Invalid output/config/input không fallback. Total outage không đọc manifest được → lỗi, không dùng RAM cũ. Empty vector result giữ[]; không tự mở rộng nguồn bằng fallback.

Lock là exclusive filesystem dùng chung single-host với ingest/GC, giữ cả lượt đọc. Reader cạnh tranh/writer đang chạy/stale lock fail configuration, không waiting queue/distributed CAS. Lock không chặn writer bên ngoài protocol hoặc host khác; không claim freshness với các writer đó. Qdrant active snapshot có thể đổi ngay sau release; review trên trusted request snapshot, không đảm bảo policy không đổi trong lúc LLM tạo reply. AG-02/PL-06/07 phải xác định freshness ở handoff/commit. Scope filter không thay authentication.

## Kết quả dev và quyết định

| Config | Recall@3 | MRR@3 | No-answer đúng/12 |
|---|---|---|---|
| BM25 |.8611|.8472|12|
| E5 không threshold |1|.9861|0|
| E50.82 |1|.9861|11|
| E50.84 |.9583|.9583|11|
| E50.86 (selected) |.8333|.8750|12|
| E50.88 |.4861|.4861|12|
| E50.99 |0|0|12|

Grid còn các configs khác trong retrieval.json.0.86 là selection dev đạt tiêu chí, không khẳng định tốt hơn BM25. Raw E5 top3 có đúng nguồn nhưng confidence gate lọc4paraphrases và một nửa nguồn ở4multi-source queries. BM25 baseline có Recall cao hơn tại no-answer=1. Giữ BM25 current default; AG-02 có thể thử intent-aware hybrid/multi-query/rerank nếu cần trong protocol dev version mới, chưa tự triển khai ở PL-04. Similarity không chứng minh một claim có nội dung hỗ trợ; Support/rubric phải xét answerability/coverage.

Final latency: BM25 rank-only p50~.107ms/p95~.184ms; vector manifest+embedding+Qdrant p50~103.17ms/p95~109.54ms. Model load~660ms, ingestion~163ms, warmup~93ms riêng. Vector query chạy một lần không threshold rồi replay scores của top3 cho mọi ngưỡng; không11requests/query và không threshold-specific latency. BM25 không gồm lock/manifest/network authority checks của fallback. Một warm run, không stress/E2E/production SLO hoặc live answer quality.

## Evidence và task tiếp

322unit/25suites,11retrieval test-double Qdrant acceptance,19knowledge lifecycle regression, real local E5 benchmark/fallback query-fault probe, backend/eval types/lint/build đạt. Query faults được inject tại fetch boundary503, các manifest reads còn đi Qdrant thật. Total outage ở PL-04 mô phỏng transport; S2 đã có service-stop/restart proof riêng. Chưa chạy lại Medusa Product DB suites vì source commerce unchanged; evidence đợt06 là lịch sử. Dev7counts0, test resources sạch; DB/catalog không được ghi từ benchmark.

AG-02-S1 tiếp nối đã nghiệm thu engineering: [Support runbook](support-runbook.md), [evidence](../evidence/2026-10-07-AG-02-S1.md).14Qdrant tests/16real E5-scripted contracts; adapters có public readonly copied/frozen scope. Retrieval regression11tests và [48case run mới](../../ai-evals/runs/pl04-retrieval-20261007070701412-0003b20b/retrieval.json) giữ metrics/config, old raw runs không đổi. Whole-passage claims ở policy-only, không thay relevance/coverage review. Đó là checkpoint lịch sử đợt08; AG-03-S1 đã tiếp nối bên dưới. LLM-live/held-out/UI/LangGraph/memory/deployment giữ gates riêng.

## AG-03-S1 tiếp nối

[Advisor runbook](advisor-runbook.md), [evidence](../evidence/2026-10-07-AG-03-S1.md) và [đợt09](sessions/2026-10-07-09-ag03-s1.md): product-only/combined structured selection/render đã có engineering acceptance.16Support Qdrant tests/17records và16E5 scripted cases chạy lại, gồm combined deleted source/old citation guards. Production retrieval/ranking adapters unchanged hashes; không rerun48devbenchmark trong AG03, các metrics PL04/AG02 trên là lịch sử. BM25 default, vector candidate chưa nối chat; PL-02 kế tiếp chờ xác nhận, live/held-out pending.
