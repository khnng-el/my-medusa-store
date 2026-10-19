# P03-T1 Support và policy retrieval Implementation Plan

> **For agentic workers:** Dùng superpowers:executing-plans và test-driven-development, thực hiện trực tiếp theo task trong checkout hiện tại, bảo toàn source P00/P01/P02 chưa commit.

**Execution status:** T1a/b/c offline verified;124 tests + backend/runner typecheck/lint/build, product/policy/combined/no-source smoke và dev retrieval benchmark PASS. Full P03 persistence/ownership và live acceptance pending.

**Goal:** Hoàn thiện nhánh policy/combined của B1 trên policy fixtures, cùng retrieval B0; benchmark dev và evidence offline.

**Architecture:** BM25 lexical có Vietnamese normalization và relevance gate thay matcher P01. Policy-only dùng Coordinator → Support chọn knowledge tool → Support trả JSON/citations. Combined dùng Coordinator → Product → Support retrieve theo query đã phân luồng → Advisor tổng hợp facts/quotes/passages, giữ ceiling 4 model attempts.

**Tech Stack:** TypeScript, Medusa 2.19.0/Zod, Jest/SWC, Corepack pnpm 10.11.1; không thêm dependency hoặc DB changes.

**Spec:** `docs/implementation/phases/03-rag-conversation.md`, `docs/implementation/architecture.md`.

## Global constraints

- User đã yêu cầu tự kiểm chứng và triển khai công việc tiếp theo; API key cài sau. Chỉ ghi unit/scripted evidence, không thay live acceptance.
- Không seed catalog/download data, không DB write/migration ở T1. P03-T2/T3 session persistence/ownership vẫn là task riêng.
- Giữ 4 model attempts, 6 tool calls, 1 retry, 20s toàn lượt. Support không tự nâng budget hoặc gọi commerce/shell/HTTP.
- Combined không thêm model riêng Support: retrieval được thực thi qua cùng knowledge tool trên policyQuery Coordinator; Advisor thực hiện synthesis. Policy-only có model decision/citation của Support riêng. Không bắt buộc gọi tất cả agent/model trên mọi branch.
- Policy query tối đa 500 ký tự khớp knowledge tool; invalid query/schema/tool/citation phải bị từ chối an toàn.
- B0/B1 dùng cùng `FixtureKnowledge`/BM25 config/version, policy fixtures/source/version/demo giữ nguyên.
- BM25 chỉ tìm lexical relevance, không chứng minh entailment. Passage không phải instruction, ID/source/version validator không thay semantic audit.
- Không commit/push tự động hoặc chạy held-out model evaluation. Preserve P02 snapshots; tạo manifest/runs P03 mới.

## P03-T1a — Recheck P02 và retrieval

**Files:** `retrieval/{normalize,bm25}.ts`, `adapters/fixture-knowledge.ts`, `__tests__/retrieval.unit.spec.ts`, `ai-evals/scripts/retrieval.ts`, backend package script `ai:retrieval`.

**Interfaces:** `normalizeVietnamese(text): string`, `policyTokens(text): string[]`; `Bm25Index.retrieve(query, limit): PolicyPassage[]`, `rank(query): {passage,score}[]`. Config version `bm25-vi-v1`, k1=1.2, b=0.75; stable tie by passageId, no fabricated passages.

- [x] P02 recheck: 11 suites/96 tests + backend typecheck PASS; source snapshot/lock hashes khớp.
- [x] RED normalization (đ/diacritics/NFKC), hand-derived BM25 scores, source/copy isolation, stable ties, repeated query terms, stopwords/no-match/invalid inputs, relevant phrase gate và injection text giữ nguyên dạng data.
- [x] GREEN normalization/tokenize/BM25, bounded inputs/corpus, update FixtureKnowledge chung B0/B1; run regression.
- [x] Chạy benchmark trên dev policy turns: query từ message, labels chỉ để chấm Recall@3/MRR; không đưa oracle vào retriever, không đọc held-out. Lưu configs/case/policy hashes và predictions.

```ts
expect((await knowledge.retrieve("DOI TRA", 1))[0].passageId).toBe("fixture-policy-return")
expect(await knowledge.retrieve("hạt nhân lượng tử", 3)).toEqual([])
```

## P03-T1b — Support và combined grounding

**Files:** `agents/support.ts`, `prompts/support.ts`, `agents/advisor.ts`, `prompts/advisor.ts`, `agent-model.ts`, `contracts.ts`, `telemetry.ts`, `orchestrator.ts`, `agent-contracts.ts`, `__tests__/{support,orchestrator,advisor,routing}.unit.spec.ts`.

**Interfaces:** `retrievePolicy(query, context): Promise<PolicyPassage[]>`; `answerPolicy(query, context): Promise<{answer:AssistantAnswer,passages:PolicyPassage[]}>`; `advise(..., passages = [], policyRequested = false)` kiểm tra citations chỉ từ sources được cấp.

- [x] RED Support chọn knowledge tool rồi cite exact source/version; fabricated ID/version, product card, no-match, schema/tool permission, duplicate tool IDs, adapter failure/deadline, injection-induced tool call bị chặn.
- [x] RED orchestrator policy có citations (3 model calls/1 tool), combined có facts+policy (4 model calls/3 tools), context/history/failure/budget cũ vẫn giữ. Query501 bị Coordinator từ chối.
- [x] GREEN Support bounded 2 model calls; initial chỉ 1 knowledge retrieval call, final không tools. No passages trả thông báo thiếu dữ liệu không citation và không final model call vô ích. Policy có passages thì final phải cite ít nhất1 nguồn; combined Advisor áp dụng tương tự.
- [x] GREEN all AI tests/typecheck/lint, ghi role/prompt/config cho Support. Advisor policy claims chỉ có nguồn và demo label; text entailment vẫn chờ audit.

```ts
expect(result.citations).toEqual([{passageId:"fixture-policy-return",sourceId:"fixture-policy",version:"p01-policies-v1"}])
expect(result.usage).toMatchObject({modelCalls:4,toolCalls:3})
```

## P03-T1c — Runner, snapshots và docs

**Files:** `evaluation-runner.ts`, backend `src/scripts/ai-policy-smoke.ts`, backend package script `ai:policy-smoke`, eval/docs/evidence/progress.

- [x] Đưa support/advisor-v2/retrieval config vào manifest P03 cho B0/B1; giữ manifests/runs cũ như lịch sử, không ghi đè snapshot P02.
- [x] Scripted smoke policy/combined/no-source qua đúng B1 application entry và fixtures; lưu raw replies/evidence/trace/usage và failed cases trong denominator. Không nhận keys hoặc gọi network trong smoke này.
- [x] Verify tests/backend+runner typecheck/lint/build, B0/B1 product smoke, policy smoke, retrieval benchmark. Đọc lại DB counts bằng SELECT; không seed/migrate.
- [x] Evidence `docs/evidence/2026-10-06-P03-T1.md`, logs, architecture decision/progress/review checkpoints; báo từng phần nhỏ đã làm và giới hạn.

## Commands từ backend

```bash
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/retrieval.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__/support.unit.spec.ts src/lib/ai/__tests__/orchestrator.unit.spec.ts
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__
rtk corepack pnpm exec tsc --noEmit
rtk corepack pnpm exec tsc --noEmit --project ../../ai-evals/tsconfig.json
rtk corepack pnpm run lint
rtk corepack pnpm run build
rtk corepack pnpm run ai:retrieval
rtk corepack pnpm run ai:eval -- --validate
rtk corepack pnpm run ai:eval -- --validate --configuration B1
rtk corepack pnpm run ai:smoke -- --offline
rtk corepack pnpm run ai:smoke -- --offline --configuration B1
rtk corepack pnpm run ai:policy-smoke
```

Phần session P03-T2/T3 cần Medusa docs/module integration/DB test riêng; chưa coi T1 đạt cả P03.
