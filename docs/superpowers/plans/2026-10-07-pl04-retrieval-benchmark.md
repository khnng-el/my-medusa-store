# PL-04 — benchmark dev và fallback an toàn

User đã cho tiếp tục sau đợt06. Chỉ thực hiện PL-04, dừng trước AG-02; giữ checkout hiện tại và catalog dev trống.

Luồng: policyDocuments → buildSnapshot chars600-v1 → cùng passages cho BM25/E5-Qdrant → oracle dev ánh xạ document IDs sang passage IDs → Recall@3/MRR@3/no-answer/latency → chọn cấu hình dev → fault/freshness acceptance.

## PL04-T1 — parity và acceptance contracts

Files: `retrieval/bm25.ts`, `retrieval/benchmark.ts`, `adapters/qdrant-knowledge.ts`, `adapters/fallback-knowledge.ts`, unit `retrieval-acceptance.unit.spec.ts` và integration `retrieval.spec.ts`.

- BM25 nhận đủ500passages theo snapshot; giữ behavior/IDs fixture legacy. Ranked vector cung cấp score đã validate để benchmark threshold có thể audit.
- Fallback xây snapshot phòng mutation. Dùng cùng exclusive writer lock với ingest/GC trong toàn lượt đọc; không đọc stale generation trong khoảng writer hoạt động. Đây là serialization single-host, readers cạnh tranh lock fail closed, không giải pháp distributed.
- Chỉ fallback khi transient upstream/network/timeout xảy ra sau manifest read và manifest reread khớp hoàn toàn snapshot local. Missing/empty → no-source; changed/deleted/scope/model mismatch → không fallback; invalid payload/config/input → không che lỗi. Total outage không xác minh được active → fail closed.
- DoD: unit red/green và Qdrant thật chứng minh query fault, update/delete/version/scope/citations/invalid output, lock collision và manifest fault.

## PL04-T2 — protocol và dev-only benchmark

Files: `ai-evals/cases/retrieval-dev.json`, `ai-evals/manifests/retrieval/protocol-v1.json`, `ai-evals/scripts/retrieval-benchmark.ts`, existing `retrieval.ts` giữ legacy default, thêm `--benchmark` duy nhất; runner mode `retrieval` owned Qdrant không PG.

-24positive dev cases (10topics × exact/paraphrase +4multi-source),12negative cases kể cả near-domain không có nguồn; cộng12legacy dev policy turns bằng mapping document→chunk IDs. Không mở held-out.
- Corpus/snapshot/model/runtime/source/config/chunk hashes; oracle không đi vào retrieval. k3, cosine thresholds -1/.80/.82/.84/.86/.88/.90/.92/.94/.96/.99; giữ mọi raw score, mọi failures trong denominator.
- Quy tắc chọn khai báo trước: no-answer rejection=1 và recall>=.8; sort recall rồi MRR rồi threshold tăng. Không config đạt → quality gate pending, không tự đổi labels/grid để làm đẹp kết quả.
- Vector score threshold sweep là offline replay của cùng raw top3, latency ghi real unfiltered vector call (manifest+embedding+Qdrant), không giả latency cho replay. Model load, ingestion, warmup tách riêng. BM25 time cùng query/chunks, không network authority cost. Một lượt warm/dev, chưa CI/stress/production latency.
- Hybrid/rerank chỉ đề xuất từ error analysis; không triển khai tự phát ở batch này. Kết quả không chứng minh vector hơn BM25 hoặc LLM answer quality.

## PL04-T3 — verification/evidence/checkpoint

- Unit baseline→focused red→green→full regression; knowledge19 + retrieval integration; real E5/Qdrant benchmark; legacy lexical command; backend/eval typecheck, lint, build.
- Dọn chỉ container test sở hữu, giữ model/image cache. Audit dev7counts0; lưu ledger/logs/hashes/report/link QA.
- Cập nhật progress/master/ROADMAP/testing/runbook/README/session đợt07: completed→evidence/limits→next→prompt. Stop trước AG-02 để user xác nhận.

Commands từ backend: `rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run test:unit`; `ai:test:pipeline -- knowledge`; `ai:test:pipeline -- retrieval`; `ai:retrieval -- --benchmark` chạy qua safe runner; legacy `ai:retrieval`; `exec tsc --noEmit`; `exec tsc --project ../../ai-evals/tsconfig.json`; `run lint`; `run build`. Docker/local DB checks cần quyền local service; không seed.

## Kết quả thực hiện

PL04-T1/T2/T3 đạt mức engineering single-host và real dev calibration ngày07/10: [evidence](../../evidence/2026-10-07-PL-04.md), [session/prompt AG-02](../../implementation/sessions/2026-10-07-07-pl04.md).322unit/11retrieval/19knowledge; types/lint/build. Dev grid0.86 đạt target, BM25 Recall vẫn cao hơn. Giữ defaults/chưa hybrid, không đọc held-out. Dừng trước AG-02 đúng scope.
