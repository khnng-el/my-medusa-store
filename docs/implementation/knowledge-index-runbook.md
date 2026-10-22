# Knowledge index — PL-03

Cập nhật 07/10/2026: S1 storage và S2 local semantic engineering đã kiểm chứng trên policy demo. [S1 evidence](../evidence/2026-10-07-PL-03-S1.md), [S2 evidence](../evidence/2026-10-07-PL-03-S2.md), [nhật ký/prompt tiếp](sessions/2026-10-07-06-pl03-s2.md).

## Luồng

Policy có source/document/version/demo → chunks 600 Unicode codepoints → E5 prefixes/token check → mean pooling/L2 vectors → stage generation → verify count → active manifest → read/filter scope/generation → validate nguồn/version/content hash.

Qdrant lưu kiến thức chính sách. Giá/tồn kho vẫn đọc Medusa; S2 không seed catalog và không nối vector adapter vào chat hiện tại. Caller cấp trusted salesChannelId/locale; scope filtering chưa thay authentication. Manifest có SHA256 tài liệu/passages, embedding/chunker metadata và generation identity. Control points owner/manifest bị loại khỏi passage queries.

## Embedding local thật

[Artifact manifest](../../apps/backend/src/lib/ai/embeddings/e5-artifact.json) pin Transformers.js 3.8.1, ONNX CPU/q8, Xenova/multilingual-e5-small revision 761b726dd34fb83930e26aab4e9ac3899aa1fa78 và SHA256/size của 5 files. Model conversion card tham chiếu base intfloat/multilingual-e5-small/MIT; baseReferenceRevision là nguồn tham khảo đã kiểm tra, không chứng minh commit dùng để convert. Runtime Apache-2.0; card conversion không tuyên bố license riêng. [Nguồn](../evidence/logs/2026-10-07-pl03-s2/sources.json).

Model ID còn ghi precision/runtime/pooling/normalization/prefix/token preprocessing. Prefix mọi ngôn ngữ: `query: ` cho câu hỏi, `passage: ` cho tài liệu. [Provider](../../apps/backend/src/lib/ai/embeddings/e5-local.ts) tokenize không truncation trước inference, từ chối >512 tokens kể cả special tokens/prefix; không coi ký tự là token. Chunks có tối đa 600 codepoints nhưng vẫn có thể vượt token budget; khi đó cả apply thất bại trước staging, không cắt âm thầm. Output đúng384 chiều, finite/nonzero, L2 norm trong 0.001 của1; passage batch tối đa32, infer từng đoạn CPU.

[Cache helper](../../apps/backend/src/lib/ai/embeddings/e5-cache.ts) tải một lần 135392183 bytes (~135.4MB) vào ignored `apps/backend/.cache/ai-models/e5-<revision>`. Download explicit/bounded, verify size/hash rồi promote partial; existing corrupted cache fail closed, không âm thầm thay artifact. Mỗi loader verify cache trước load; inference `allowRemoteModels=false`/`local_files_only=true`. Không gọi LLM API hoặc gửi policy/câu hỏi ra ngoài. Cache được giữ sau tests; deployment cần chuẩn bị lại trên host mới.

## CLI

Từ apps/backend, dùng Corepack pnpm10.11.1:

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:prepare:embedding
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:index:knowledge
```

Prepare có network công khai để tải weights; không inference. Preview default không network/model/store writes: 10 demo documents/passages và metadata semantic dự kiến, `semanticEvidence=false`. Preview không chứng minh model đã chạy.

Khi có Qdrant local service đã xác minh, apply explicit:

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:index:knowledge -- --apply --url http://127.0.0.1:6333 --collection ai_knowledge_demo_policies --channel sc_demo
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:index:knowledge -- --gc --url http://127.0.0.1:6333 --collection ai_knowledge_demo_policies --channel sc_demo
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:index:knowledge -- --gc --apply --url http://127.0.0.1:6333 --collection ai_knowledge_demo_policies --channel sc_demo
```

CLI chỉ nhận --apply/--gc/--url/--collection/--channel; không nhận data path hay remote URL. Loopback HTTP/cổng>=1024, demo namespace bounded, scope ID validated. Env template là candidate cho chat tương lai; CLI không đọc các AI_QDRANT/EMBEDDING env đó, luôn explicit flags/defaults. Chat chưa dùng vector ở S2.

Apply load/verify model trước Qdrant writes; version service phải1.16.3, collection384dim/Cosine. New demo collection nhận owner control point; existing collection thiếu/sai owner bị từ chối, không tự adopt. Marker chỉ là local ownership guard, không là authentication. GC verify ownership nhưng không cần model inference. Apply output gồm generation/activation/cleanupPending. Chạy lại cùng snapshot giữ generation/point IDs, không duplicate documents.

## Writer, activation và GC

[KnowledgeIndex](../../apps/backend/src/lib/ai/knowledge/ingest.ts) apply và [QdrantStore.gc](../../apps/backend/src/lib/ai/knowledge/qdrant-store.ts) cùng dùng [exclusive filesystem lock](../../apps/backend/src/lib/ai/knowledge/writer-lock.ts) theo canonical loopback endpoint/collection/scope. Khóa ở backend `.cache/knowledge-writer-locks`; mọi writer cùng một host phải dùng chung root. localhost/127.0.0.1 được chuẩn hóa. Không có distributed CAS hoặc hỗ trợ nhiều host cùng ghi. Collection owner creation cũng có khóa riêng.

Lock tạo directory exclusive, owner token/PID; action fault vẫn release đúng owner. Crash/stale hoặc owner bị đổi thì fail closed, không auto-expire/delete lock. Khi bị chặn, operator xác minh PID/process/writer đã dừng và đúng key/token trước dọn riêng lock đó. Không prune toàn bộ cache hay bypass lock. SIGKILL/host crash vẫn cần audit thủ công; tests không chứng minh tự cleanup mọi interruption.

Stage tất cả vectors và verify count trước activate. Active manifest lưu Qdrant, đọc lại mỗi request. Nếu activation mất acknowledgment, readback matching manifest cho kết quả `reconciled`; khác/không đọc được thì lỗi, outcome có thể uncertain. Audit active generation và retry cùng version/snapshot idempotently; không suy lỗi mạng đồng nghĩa rollback.

Sau verified activation, generation cũ có `retiredAt` hiện tại. GC chỉ xóa passage cùng scope, khác active generation và retiredAt cũ hơn5phút. Grace tính từ retirement, không từ staging (generation có thể active nhiều ngày). Preview GC chỉ count, --apply mới delete và verify remaining eligible count0. Giữ active/recent/foreign scopes/control points. Empty active snapshot hỗ trợ physical deletion của passages đã retired/expired.

Legacy S1 points, failed-stage orphans và old points thiếu retirement marker được giữ để audit, không auto-delete. Retirement failure không undo verified active; output cleanupPending=true và cần operator reconciliation. GC không tự suy orphan chưa từng active. S2 GC là conservative retired-generation cleanup, không full orphan-recovery service.

Reader [QdrantKnowledge](../../apps/backend/src/lib/ai/adapters/qdrant-knowledge.ts) có response deadline60s, monotonic/expired guard trước query; transport query bound5s. Native CPU inference không interrupt kernel: nếu caller timeout, inference có thể hoàn thành sau đó nhưng không query tiếp. Query đã bắt đầu có thể mất tối đa5s để kết thúc; grace300s giữ old snapshot an toàn trong protocol này, với clock tin cậy và mọi writers dùng cùng lock. Mỗi read có thể hoàn thành trên snapshot cũ vừa đọc; không claim linearizable current-generation reads.

Default threshold0.99 vẫn phục vụ S1 exact-vector probes, không dùng làm semantic default. PL-04 đã hiệu chỉnh candidate0.86 dev-only, xem [retrieval runbook](retrieval-runbook.md). S2 semantic pilot đặt threshold=-1 rõ ràng cho top1 assertion, không có no-answer/relevance benchmark. AG-02-S1 có Support whole-passage claim validation và isolated E5.86 acceptance; chưa nối vector vào chat/default runtime, xem [Support runbook](support-runbook.md).

## Kiểm chứng

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- knowledge
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- knowledge-semantic
```

Knowledge:19 real-Qdrant tests với SHA256384dim test double, chỉ storage/lifecycle evidence. Semantic mode: CLI dry-run/apply/idempotence/GC,10 real embeddings, Vietnamese paraphrase/foreign scope, service-stop fault rồi cùng container restart + new Node client reads cùng generation/count/source. [Actual records](../evidence/logs/2026-10-07-pl03-s2/semantic-acceptance.json), [embedding dimension/norm pilot](../evidence/logs/2026-10-07-pl03-s2/embedding-acceptance.json).

Runner không allocate PostgreSQL cho hai knowledge modes. Image pin Qdrant1.16.3/digest trong [Compose](../../compose.knowledge.yaml). Tests tạo container/name/label/loopback port riêng; semantic test dùng bind storage riêng rồi stop/start, finally verify ID/image/label trước stop/remove và xóa đúng bind path đã tạo. Image/model cache giữ lại. Không start persistent Compose service trong S2. Restart evidence không chứng minh backup/restore, container recreation, Docker host reboot hoặc production deployment; PL-10 còn pending.

[Evidence S2](../evidence/2026-10-07-PL-03-S2.md) ghi315unit/19Qdrant/23Product/21adapter/4foundation, types/lint/backend+Admin build, dev7counts0 và cleanup. PL-04 benchmark/fallback ở [đợt07](sessions/2026-10-07-07-pl04.md)/[runbook](retrieval-runbook.md); AG-02-S1 engineering đã đạt ở [đợt08](sessions/2026-10-07-08-ag02-s1.md), live pending. Không seed catalog/đổi chat adapter tự động.

## PL-04 tiếp nối

[Retrieval runbook](retrieval-runbook.md) ghi48devqueries/real E5 threshold grid và strict snapshot fallback. Mode `ai:test:pipeline -- retrieval` thêm11Qdrant acceptance rồi benchmark, không PG. Candidate0.86 có Recall.8333, BM25.8611; cả hai no-answer12/12. FallbackKnowledge giữ shared writer lock cho toàn lượt đọc và manifest checks, nên semantics stronger đối với cooperating single-host writers so với direct QdrantKnowledge. Concurrent readers fail configuration, total outage không fallback vào snapshot cũ. Không thay kết quả pilot/storage hoặc default chat từ benchmark.

## AG-03-S1 regression tiếp nối

Đợt09 chạy19knowledge lifecycle regression đạt;16Support Qdrant tests/17records +16real E5-scripted cases kiểm tra wiring và combined update/delete qua structured Advisor renderer. [Evidence](../evidence/2026-10-07-AG-03-S1.md), [Advisor runbook](advisor-runbook.md), [final Support raw](../evidence/logs/2026-10-07-ag03-s1/support-acceptance.json). Không đổi ingestion/Qdrant production adapter/ranking/model/cache và không start persistent Compose. LangGraph tiếp theo chờ xác nhận [session09](sessions/2026-10-07-09-ag03-s1.md); source freshness sau generation/commit và model quality còn pending.
