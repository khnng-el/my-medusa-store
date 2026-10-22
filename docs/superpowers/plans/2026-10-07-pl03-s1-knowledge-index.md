# PL-03-S1 — versioned knowledge ingestion và Qdrant

> Use executing-plans/TDD inline. User đã cho tiếp tục plan sau S3. Không reset/commit/push/subagents, không seed dev, không chuyển PL-04.

**Goal:** Ingest policy fixtures có nguồn/version vào Qdrant thật và kiểm chứng activation/scope/retrieval/update/delete với embedding test double rõ nhãn.

**Architecture:** Deterministic chunker600Unicode codepoints; snapshot manifest content/model/scope hash. Chunks ghi vào generation riêng, count verify rồi upsert một control point làm active manifest của scope. Retrieval đọc active manifest từ Qdrant mỗi lần và filter scope/generation/kind, validate payload against manifest. Qdrant REST via Node fetch, không thêm SDK/dependencies. Dry-run không gọi embed/store; apply chỉ local namespace test/demo.

**Stack:** Node24.19.0/pnpm10.11.1/Medusa2.19/Jest; Docker29.3.1/Compose5.1.1; Qdrant1.16.3 pinned image digest sau pull. Official OpenAPI tag1.16.3 đã đọc. Candidate real model multilingual-e5-small (384dims,512tokens, query/passage prefixes) cần model revision/runtime/license verification trước triển khai; chưa có real embedding trong S1. Test double384dims chỉ storage/contract evidence, không semantic quality.

**Spec:** [master PL-03](2026-10-06-complete-pipeline.md), [S3 session](../../implementation/sessions/2026-10-07-04-p04-t1-s3.md), [QA](../../implementation/testing-strategy.md).

## Constraints và giới hạn

- Local loopback HTTP; collection ai_knowledge_test_<UTC14>_<8hex> hoặc ai_knowledge_demo_<slug>. Không nhận remote/path/userinfo/query; errors sanitized; response/timeout bounded.
- Source/doc IDs/version/schema validated; same version khác content bị từ chối. Empty snapshot logical-delete mọi documents trong scope. Old generations retained nhưng không truy xuất; physical GC và concurrent-writer protocol thuộc S2. S1 single writer, không claim CAS/transactions nhiều replicas.
- Active manifest lưu Qdrant control point, không chỉ RAM. Failed embedding/staging không kích hoạt; response mất sau commit có thể là outcome không chắc chắn, không claim atomic rollback mọi lỗi mạng.
- Query returns PolicyPassage; không là nguồn giá/stock hoặc authentication. Trusted salesChannelId/locale được caller cấp; API ownership thuộc P04.
- Test containers/image labels được xác minh trước stop; không chạm container user. Persistent demo Compose chỉ cấu hình/validate ở S1, không khởi động demo/seed sản phẩm.

## Files và API

- embeddings/provider.ts: EmbeddingModelSchema, EmbeddingProvider {model,embed(texts,kind)}, validateEmbeddings exact count/dimension/finite/nonzero.
- knowledge/manifest.ts: scope/doc/manifest/chunk payload schemas, buildSnapshot, pointId.
- knowledge/ingest.ts: KnowledgeIndex(store,embedding,scope).ingest(documents,apply=false), active manifest activation sau verify.
- knowledge/qdrant-store.ts: guarded local config, request/ensure/read/upsert/count/query/activate; no raw errors.
- adapters/qdrant-knowledge.ts: QdrantKnowledge implements KnowledgeProvider, active manifest/scope/version validation, bounded query/limit.
- Unit knowledge-ingest.unit.spec.ts, integration knowledge.spec.ts, test helper embedding-double.ts; ai-knowledge-{safety,runner}.cjs and pipeline registered knowledge mode.
- scripts/ai-index-knowledge.ts default dry-run requires externally provided provider for apply (no shipped fake production embedding); package ai:index:knowledge dry-run script, env template/compose.knowledge.yaml/docs.

## Execution/checks

- [x] Baseline231unit/hash S3; read OpenAPI QueryRequest/PointStruct/CreateCollection/filter/read/count.
- [x] Unit RED: deterministic chunk IDs/order/hash changes, Unicode chunk cap, duplicate IDs, finite/count/dimension/zero vector, dry-run no network, fail before activation, wrong version content; guard URLs/names and safe runner CLI effects.
- [x] Minimal manifest/embedding/ingest/store implementation → unit GREEN. Store boundary mock only for controlled failure cases; real Qdrant integration remains necessary.
- [x] Register knowledge only after suite exists; pipeline knowledge delegates owned Docker runner before PG allocation. Runner clears keys, allocates loopback port/container labels/test collection, readiness/version checks, Jest timeout, finally verifies ownership and stops only created container.
- [x] Real integration: ingest/count/active/query, idempotent apply, new instance manifest persistence, scope isolation, update/delete/empty snapshot, dimension mismatch/failed staging before activation, corrupt payload và guarded target; staging/transport failure được injected ở boundary, real service-stop/restart fault thuộc S2. Tests use SHA256 test-double384 embeddings with threshold.99; no retrieval-quality claim.
- [x] Default dry-run fixture CLI and Compose config; full unit/types/lint, existing Product/adapter/foundation regression when runner changes; fresh dev counts0 and Docker/test cleanup audit.
- [x] Evidence logs/exit ledger/hashes, docs links, self-review; update progress/session/next prompt and stop. Keep PL-03 overall in_progress for GC/failure/concurrency/real embedding/S2 and PL-04 semantic benchmark.

Completion07/10: [evidence](../../evidence/2026-10-07-PL-03-S1.md), [đợt05](../../implementation/sessions/2026-10-07-05-pl03-s1.md). Generation identity còn gồm passage refs/content hashes sau bug tái hiện trên Qdrant. CLI apply với real provider chưa làm ở S1; source/evidence phân biệt rõ.

## DoD S1

Real Qdrant reads/writes/scope/version/manifest with independently asserted fixtures; safe owned-resource runner; dry-run does no writes; source/evidence labels accurate. Public catalog/data import, hosted deployment, full Docker app/backup, real embedding and AG-02/live acceptance remain pending.
