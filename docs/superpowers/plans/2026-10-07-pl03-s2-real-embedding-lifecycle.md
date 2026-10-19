# PL-03-S2 — real local embedding và index lifecycle

> Use executing-plans/TDD inline. User đã xác nhận “ok triển khai đi”. Không subagents/worktree/commit/push; giữ dirty checkout của dự án.

**Goal:** Chạy policy demo qua embedding semantic local thật, CLI offline apply được kiểm chứng, single-host writer/GC guard, activation reconciliation và owned-container persistence/fault tests.

**Architecture:** Transformers.js 3.8.1/ONNX Runtime CPU, Xenova/multilingual-e5-small revision 761b726dd34fb83930e26aab4e9ac3899aa1fa78, q8 artifact/checksums cố định. Model chuẩn bị một lần vào backend .cache, inference local_files_only + allowRemoteModels=false. E5 prefixes/mean pooling/L2 normalize; tokenize không truncation trước inference, reject >512 tokens kể cả special/prefix. Giữ manifest contract S1; source model ID bao gồm artifact revision/precision/runtime/preprocessing. CLI default preview không tải model/network. Apply dùng demo namespace/verified Qdrant pin, model cache verified và filesystem exclusive scope lock. Retrieval bounded 60s; GC chỉ xóa old scoped passages có retiredAt <= now-5min, giữ active và scopes khác. No distributed CAS; crash lock fail closed/manual audit.

**Tech Stack:** Node24.19.0/Corepack pnpm10.11.1/Medusa2.19.0; Qdrant1.16.3 pinned digest S1; Transformers.js3.8.1/ONNX CPU. Package manager cập nhật lockfile; không hand-edit.

**Spec:** [S1 approved continuation](../../implementation/sessions/2026-10-07-05-pl03-s1.md), [master PL-03](2026-10-06-complete-pipeline.md), [testing strategy](../../implementation/testing-strategy.md).

## Constraints

- Chỉ 10 policy fixtures đã có; DB dev không seed và không gọi LLM API.
- Tải model công khai ~136MB vào ignored .cache; pin model license/base/conversion source/checksum, ghi cache thực tế và không commit weights.
- Public CLI target chỉ ai_knowledge_demo_<slug>, explicit --apply/--gc, HTTP loopback; dry-run không kết nối model/store. Test collection của runner vẫn riêng.
- Khóa theo canonical loopback endpoint/collection/scope, shared directory trên một host. Mọi index writes/GC qua coordinator lifecycle; low-level store không là public writer protocol.
- Lock không tự expire/reclaim. GC grace >=300s; metadata stagedAt/retiredAt bổ sung optional để đọc S1; grace tính từ lúc phiên bản ngừng active, legacy/orphan points thiếu retiredAt không auto-delete. Physical delete lỗi không sửa active manifest.
- Bounded retrieval 60s để tránh old-snapshot readers vượt GC grace. Local model inference không interrupt được CPU kernel, timeout chặn query tiếp sau; không claim hard process cancellation.
- Activation lost-response: đọc lại manifest; matching coi là applied/reconciled; unreadable/different trả failure với outcome có thể không chắc chắn, retry idempotent sau audit.
- Restart/persistence test dùng owned ephemeral container volume riêng và giữ ID/label/image; không khởi động/xóa service/volume của user.
- S2 engineering semantic pilot không là PL-04 benchmark/threshold tuning hoặc AG-02/live acceptance.

## Tasks và verification

### S2-T1 — local E5 provider/model preparation

Files: embeddings/e5-artifact.json, e5-local.ts, e5-cache.ts; scripts/ai-prepare-embedding.ts; __tests__/e5-local.unit.spec.ts; integration-tests/ai-pipeline/knowledge-semantic-probe.ts.

- [x] Pin runtime/artifact/license sources, prepare helper download bounded/maxsize/checksum vào dedicated cache, verify trước inference. Test bad checksum/missing files fail before runtime.
- [x] RED for empty/count/kind/prefix/token overflow/wrong dimension/nonfinite/norm; create provider async loader, batch one passage CPU, validate normalized 384 vectors. Fake runtime chỉ unit boundary, real model pilot độc lập.
- [x] Run real model: finite/count/dimension/L2 norm, determinism, Vietnamese paraphrase vs unrelated, token boundary rejection. Log config/cache hashes/timing, không claim corpus benchmark.

### S2-T2 — safe writer/lifecycle

Files: knowledge/writer-lock.ts; modify ingest.ts, manifest.ts, qdrant-store.ts, adapters/qdrant-knowledge.ts; unit knowledge-lifecycle.unit.spec.ts, integration knowledge.spec.ts.

- [x] RED for exclusive lock/finally-release/scoped ownership, lost activation response reconciliation, bounded read, dry-run GC and active/other-scope retention.
- [x] Lock exclusive directory, canonical endpoint identity, release only own token; failures sanitized. Staging timestamp/retirement sau activation; readback reconcile activation error; count/filter/delete bounded by active scope and grace.
- [x] Real Qdrant tests: old expired points removed physically, active/recent/foreign points retained, empty snapshot GC, interrupted staging manifest intact, lost ack after real commit reconciliation. Fault unavailable/recovery and same-container restart volume evidence in owned runner.

### S2-T3 — CLI and real pipeline

Files: scripts/ai-index-knowledge.ts, lib/ai/knowledge/cli.ts; scripts/package.json/env.template; integration-tests/ai-knowledge-runner.cjs, ai-knowledge-safety.cjs; knowledge semantic probe CJS/TS child process.

- [x] RED argument/default preview behavior. Preview has real config metadata, writes/modelCalls0; prepare explicit command separate, apply/gc validate target and model/owner before writes, no arbitrary documents.
- [x] Apply 10 existing policies with real E5 to owned test service under demo collection; rerun idempotently, read paraphrase with explicit probe threshold (not tuned), run preview/GC. Direct current adapters do not switch chat runtime until PL-04/AG-02.
- [x] Knowledge runner preserves existing nonsemantic suite and runs semantic probe as explicit mode only; no PG allocation. Owned resource stopped/removed after finally/ID-label-image audit; cache retained.

### S2-T4 — regression/evidence/checkpoint

- [x] Full unit/types/lint and S1 Qdrant suite. Product/adapters/foundation regression only if shared runner behavior changes. Read-only dev7counts0 and owned-resource audit.
- [x] Save exact logs/exits/config/sources/model hashes/pilot outputs and source-hash comparisons vs S1; docs links/whitespace QA.
- [x] Update progress/roadmap/runbook/session completed→limits→next prompt; stop before PL-04/Support.

## Commands

From apps/backend (all prefixed rtk):

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run test:unit
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm exec tsc --noEmit
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run lint
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:prepare:embedding
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- knowledge
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- knowledge-semantic
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:index:knowledge
```

Semantic mode/prepare commands chỉ dùng sau khi scripts được thêm; Docker socket/model download cần approved local/network execution. No production demo startup from command existence.

## DoD

Real local vectors + trusted metadata/checksums/token/norm evidence, real-Qdrant semantic policy pilot/CLI idempotence, physical scoped GC, writer guard/reconciliation and owned-container restart/fault proof; no fabricated live/quality benchmark. PL-04 remains next confirmed batch.

Completed engineering 07/10: [evidence](../../evidence/2026-10-07-PL-03-S2.md), [session/next PL-04](../../implementation/sessions/2026-10-07-06-pl03-s2.md). Final implementation keeps lifecycle in KnowledgeIndex + QdrantStore, no extra wrapper. Retirement grace (not stage age), conservative orphan retention/manual audit and shared single-host lock constraints documented.
