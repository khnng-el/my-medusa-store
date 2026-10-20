# AI evals P01–PL-01

Runner dev dùng trực tiếp `runBaseline(message, RunContext)` cho B0 hoặc `runMultiAgent` cho B1. Catalog/commerce/knowledge là fixture adapters; không seed Medusa hoặc dùng data cũ. B1 có Coordinator/Product/Advisor/Support, BM25 và PL-01 versioned handoff/semantics. Session persistence/ownership đã kiểm chứng riêng qua DB/HTTP P03/S2; runner này dùng state in-memory. Chưa có B2 hoặc chat UI.

## Chạy từ apps/backend

```bash
rtk corepack pnpm run ai:eval -- --validate
rtk corepack pnpm run ai:smoke -- --offline
rtk corepack pnpm run ai:eval -- --validate --configuration B1
rtk corepack pnpm run ai:smoke -- --offline --configuration B1
rtk corepack pnpm run ai:retrieval
rtk corepack pnpm run ai:policy-smoke
```

`ai:eval -- --validate --configuration B0/B1` kiểm tra120cases/schema/oracle/split và viết manifest riêng `pl01-b0-split-v1.json` / `pl01-b1-split-v1.json`, không gọi model. Manifest có prompt/retrieval/semantics hashes và B1 handoff hash/version; P01/P02/P03 manifests/runs được giữ nguyên. B0 mặc định, chỉ `B0|B1` được chấp nhận. `ai:eval -- --offline-smoke --configuration B0/B1` đã kiểm chứng với **một scenario dev/scripted provider**, tools/validator/runner thật; không chất lượng LLM. Held-out model flag bị từ chối.

Backend tests và typecheck runner:

```bash
rtk corepack pnpm run test:unit -- src/lib/ai/__tests__
rtk corepack pnpm exec tsc --noEmit
rtk corepack pnpm exec tsc --noEmit --project ../../ai-evals/tsconfig.json
rtk corepack pnpm run lint
```

Runner sử dụng ts-node có sẵn ở backend, chỉ định `--project tsconfig.json` vì entrypoint ở ngoài app; không thêm workspace/lockfile/dependency. Native fetch tại Node đáp ứng provider transport.

## Live checkpoint hoãn theo yêu cầu người dùng 06/10/2026

Người dùng cài API key sau và đã yêu cầu tiếp tục công việc offline độc lập. Không dùng scripted output để thay live acceptance.

Ứng viên đang chuẩn bị: DeepSeek, request model `deepseek-flash`, thinking disabled, temperature 0.2, max output 1536 tokens. Tên này lấy từ official docs đọc trong phiên thực hiện; **chưa xác nhận bằng live response/account/pilot**, chưa chốt acceptance. `trace.model` lưu reported model của response hợp lệ; manifest ghi requested model.

Đặt các biến sau **trong backend `.env` local**, dùng key lấy từ tài khoản provider; không gửi key trong chat hoặc copy từ backup:

```dotenv
AI_PROVIDER=deepseek
AI_MODEL=deepseek-flash
DEEPSEEK_API_KEY=<đặt key local>
```

Template chỉ có biến mẫu, chưa tự thêm credential vào `.env`. Nếu người dùng chọn provider khác, phải cập nhật adapter/docs/pilot rõ ràng trước khi gọi; không đổi base URL từ output model. Live smoke hiện đã được thử và **dừng an toàn ở configuration vì thiếu key**, không tạo một live run giả.

Khi key đã hợp lệ, thứ tự kiểm chứng tiếp:

```bash
rtk corepack pnpm run ai:smoke
rtk corepack pnpm run ai:eval -- --limit 20
rtk corepack pnpm run ai:smoke -- --configuration B1
rtk corepack pnpm run ai:eval -- --configuration B1 --limit 20
```

Đây là commands có implementation nhưng **live thành công chưa được kiểm chứng**. Dev cases được xếp xen kẽ 10 families; 20 cases đầu phủ 2 samples/family. Mỗi turn tối đa 4 model attempts (kể cả retry), 6 tools, 1 retry và 20 giây. Retry auth/schema không được phép. Không tự tăng ceiling khi timeout; báo lỗi/pilot evidence rồi mới chốt thay đổi có phiên bản.

B1 có policy-only (Coordinator → Support decision/tool → Support final:3model/1tool) và combined (Coordinator → Product2 turns → Support retrieval không model → Advisor:4model/3tools). Không có nguồn thì trả thiếu dữ liệu/citations rỗng. Không loại failure khỏi denominator hoặc lấy scripted runs làm quality comparison cuối. Session/ownership P03-T2/T3 engineering đã kiểm chứng riêng; freeze/ablation P05 chưa hoàn tất. Retry tiêu model attempt: B1 product bình thường4calls nên retry có thể khiến budget_exceeded; ghi lỗi, không tăng ceiling.

## Cases và ground truth

120 synthetic scenarios = 60 dev / 60 held-out, 10 families mỗi split, mỗi family 6 biến thể. Multi-turn cùng một scenario giữ state, giữa scenarios reset. Mọi record có demo label, sales context, turns và oracle IDs/budget/quantity/quote/policy source. Multi-turn có oracle riêng mỗi turn.

- Dev: budget áo trắng, jeans/material, so sánh túi, stock áo, đổi trả, thời gian shipping, quantity tất, currency cần hỏi lại, outlet và nhiều lượt quần short.
- Held-out: các nhóm nghiệp vụ khác được lưu riêng; không đưa oracle/content vào prompts hoặc tuning. Validation có thể đọc labels để kiểm tra references/split, không gọi model.

Schema kiểm tra family không giao nhau, duplicate scenario fingerprint, IDs/reference/context/quote đúng fixture. Detector không chứng minh mọi semantic near-duplicate đã được loại; cần human review theo family tại P05 freeze. Các paraphrases trong cùng family không phải 120 mẫu độc lập; phải báo variation và clustering khi phân tích P05. Fixture benchmark không chứng minh hiệu quả trên khách/catalog thật.

`ExpectedSchema`/`EvalCaseSchema` trong backend `evaluation.ts` là nguồn sự thật. Oracle IDs/minProducts/expectedQuotes/citations/tool flags kiểm tra evidence; **không chấm task success bằng từ khóa reply**. `maxBudget` oracle120cases vẫn là trần quote.total cho quantity được chỉ định, không sửa labels để khớp code. Catalog v2 hỗ trợ scope unit/total và operator lt/lte; legacy unit/lte. New semantics có separate dev/unit regressions; chưa thêm held-out labels hoặc claim model quality. Xem [semantics](../docs/implementation/business-semantics.md).

## Output và review

Mỗi run có thư mục riêng `ai-evals/runs/<runId>/`:

| File | Nội dung |
|---|---|
| `manifest.json` | Requested model, prompt/fixture/split/lock/source hashes, runtime, ceilings và case IDs |
| `records.jsonl` | Mọi case/turn, reply, IDs, fixture evidence, trace, usage và safe error code |
| `summary.json` | Case denominator gồm failures, hard constraint counts, semantic acceptance/cost còn null |
| `review.md` | Kết quả và hướng dẫn human audit |

Raw output chỉ chứa cases/fixtures synthetic; không auth header/API key/capability/PII. Failure/timeout không bị xóa khỏi denominator. Turn sau lỗi không được giả thành đã chạy: record ghi scheduled/attempted turns. Nếu có errorCases runner exit 1, vẫn giữ raw results; hard constraint failure có thể exit 0 để giữ kết quả thực nghiệm, phải xem summary/records, không suy ra chất lượng từ exit code.

Cost hiện null: pricing có cache/time-of-day, chưa có live/billing snapshot đủ. Usage không biết giữ null, không coi failed call là miễn phí. Chỉ có hard constraints tự động; `overallTaskSuccess` còn null đến khi có rubric/human audit. Chưa có semantic scoring, latency/cost report, freeze B0/B1/B2 hoặc held-out repeat runs của P05.

`--validate` cập nhật manifest provisional. Runner từ chối fixture/prompt/split/lock/retrieval/semantics/handoff hash lệch manifest; source hashes đầy đủ lưu ở từng run. **Không phải full freeze gate P05**; P05 bổ sung commit/config/prompt/tool/pricing protocol và kiểm tra mọi hash trước held-out.

## Retrieval và policy smoke

`ai:retrieval` không flags chỉ đọc dev policy turns và fixture passages, không model/key/held-out; PL-04 thêm --benchmark qua safe runner, xem mục cuối. Source labels chấm Recall@3/MRR@3 sau retrieval, không đi vào retriever. Output `retrieval.json` lưu query/predicted/required IDs, config/source/data hashes. Corpus demo nhỏ và paraphrases theo family; không suy ra chất lượng LLM từ metric này.

`ai:policy-smoke` luôn offline, không đọc credential hoặc hỗ trợ live flag. Chạy1 dev policy case và2 additional smoke-only cases (combined/no-source), không thêm vào120 benchmark cases. Dùng đúng runScenario/runMultiAgent/tools; ghi manifest/raw records/review/summary và fail denominator. Script exit1 nếu hard constraints fail.

## Kết quả đã có

- [P01 historical offline smoke](runs/p01-offline-20261005065441545/review.md): 1 case, 3 scripted model turns, 2 tool calls, no errors; tokens/cost unknown, chưa có LLM thật.
- [B1 P02 smoke](runs/p02-b1-offline-20261006034757700/review.md): 1 case pass, Coordinator → Product → Product → Advisor, 4 scripted calls/2 fixture tools; chưa LLM thật.
- [B0 regression smoke](runs/p01-offline-20261006034818109/review.md): 1 case pass, 3 scripted calls/2 tools; metadata B0/b0-v1.
- [P03 policy/combined/no-source smoke](runs/p03-policy-offline-20261006040633840/review.md):3 cases pass/0errors; scripts không model thật.
- [P03 B0 product smoke](runs/p03-b0-offline-20261006040632529/review.md) và [B1 product smoke](runs/p03-b1-offline-20261006040633193/review.md): cùng retrieval config/hash/ceilings.
- [P03 retrieval report](runs/p03-retrieval-20261006040124521/retrieval.json):12 dev turns/2families, Recall@3=1/MRR@3=1,0model calls.
- [P03-T1 evidence](../docs/evidence/2026-10-06-P03-T1.md):124 tests/backend checks, snapshots và DB catalog empty.
- [P02 evidence](../docs/evidence/2026-10-06-P02-T3.md): 11 suites/96 tests, backend lint/build/typecheck, runner typecheck và DB empty check.
- [Evidence T1](../docs/evidence/2026-10-05-P01-T1.md), [T2](../docs/evidence/2026-10-05-P01-T2.md), [tiến độ](../docs/implementation/progress.md).

Human checkpoint kế tiếp: **live dev pilot 10–20 cases**. Khi có output, xem reply có đáp ứng nhu cầu/budget không, unknown price/stock có bị suy diễn không, policy claim có được citation hỗ trợ không, follow-up có giữ/sửa đúng điều kiện không. Không yêu cầu bạn audit nội bộ contracts/Jest trước khi tiếp tục.

## AG-02-S1 Support acceptance — 07/10/2026

[Runbook](../docs/implementation/support-runbook.md), [evidence](../docs/evidence/2026-10-07-AG-02-S1.md), [đợt08/prompt AG-03](../docs/implementation/sessions/2026-10-07-08-ag02-s1.md). Support policy-only dùng support-v2/support-evidence-v1: whole-passage exact claims, deterministic public reply/citations, supported/partial/insufficient và no-source. Combined Support vẫn retrieval-only; Advisor prose chưa dùng guard này.

Từ backend: `rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- support` chạy14owned-Qdrant tests với double vectors rồi16contract cases dùng E5 thật/scripted Support; không PG/LLM/held-out/catalog seed. [16case summary](runs/ag02-support-20261007070536253-be9a0e1b/summary.json), [raw replies/traces](runs/ag02-support-20261007070536253-be9a0e1b/records.jsonl), [failed first probe](runs/ag02-support-20261007070256868-d4ac768b/summary.json). Oracle chọn nguồn mong đợi trong actual retrieved top3 cho10topic cases;16/16 kiểm contract/rendering, không model relevance/coverage hay top1 ranking. Live rubric10–20devcases pending key.

`ai:policy-smoke` direct dev-only3cases đạt hard constraints; [smoke](runs/p03-policy-offline-20261007070543660/summary.json) semantic audit pending. B0/Advisor free prose chưa có parity với Support guard; trước P05fair freeze cần guardrails tương đương. Existing provisional eval manifests lệch source/prompt; không tự chạy `ai:eval --validate/offline` để regenerate vì runner vẫn đọc held-out khi kiểm split. Engineering batch này không quality comparison.

## PL-04 real local retrieval dev benchmark

Từ backend chạy `rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline -- retrieval`. Runner tạo/dọn Qdrant test sở hữu,11source/fallback tests rồi `ai:retrieval --benchmark` bằng cache E5 pinned thật; không PG/LLM/held-out. Direct benchmark đòi test env allowlist, không caller URL/collection flags. Legacy command giữ nguyên.

[Protocol](manifests/retrieval/protocol-v1.json), [dedicated dev cases](cases/retrieval-dev.json), [final run](runs/pl04-retrieval-20261007060504927-bb17766f/retrieval.json), [error analysis](runs/pl04-retrieval-20261007060504927-bb17766f/error-analysis.json), [runbook](../docs/implementation/retrieval-runbook.md), [evidence](../docs/evidence/2026-10-07-PL-04.md).48devcases=24positive dedicated+12legacy policy+12negative, shared10policy/chunks/scope/versions. Manifest/chunks/source/model/config/data hashes +raw records +all11thresholds/review; startup failure giữ attempted/scheduled counts, per-query failures giữ metric denominator. Runs mới không ghi đè cũ.

BM25 Recall@3=.8611/MRR=.8472; E5 cosine.86 Recall=.8333/MRR=.8750, no-answer12/12 cả hai. Raw vector không threshold Recall1 nhưng no-answer0. Selection dev-only không chứng minh vector tốt hơn; giữ BM25 default, vector candidate opt-in.4paraphrases và half-evidence4multi-source questions bị .86filter. Latency đo vector unfiltered một lượt rồi replay grid, BM25 rank-only không manifest/lock/network; load/ingest/warmup riêng. Không benchmark độc lập held-out/LLM-answer quality hoặc production SLO; Support integration/whole-passage validation đã có AG-02-S1 engineering evidence ở mục trên, LLM-live còn pending.

## AG-03-S1 — structured Advisor và giới hạn evaluation

[Advisor runbook](../docs/implementation/advisor-runbook.md), [evidence](../docs/evidence/2026-10-07-AG-03-S1.md), [session09/prompt PL-02](../docs/implementation/sessions/2026-10-07-09-ag03-s1.md). B1 Advisor final dùng advisor-evidence-v1/advisor-v4: selected product/variant/factRef/quoteRef + policy support-evidence-v1; server render nguồn sau guards, không free reply. Public ChatResult giữ schema; scripted B1 finals đã migrate, B0 free-prose final giữ nguyên. Đây là engineering change, không B0/B1/B2 quality comparison.

375unit/15Advisor PG/23Product/21adapter/4foundation/16Support Qdrant/19knowledge đạt; [16real E5-scripted contract summary](runs/ag02-support-20261007073741810-fa7621a0/summary.json), [records](runs/ag02-support-20261007073741810-fa7621a0/records.jsonl), [policy smoke3cases](runs/p03-policy-offline-20261007073302502/summary.json). Model quyết định scripted/oracle, không semantic quality. BM25 default; PL04 historical benchmark không rerun AG03 vì ranking source unchanged.

Trước P05freeze phải triển khai/chốt B0/B2 equivalent/shared structured rendering, cùng tools/data/provenance/ceilings, live10–20dev pilot và E2E gates. Thiết kế parity trong runbook chưa code. Provisional manifests stale theo prompt/source; không chạy ai:eval validate/offline để regenerate trong batch vì split validation đọc held-out. Không gọi LLM API/key, đọc/đổi actual .env hoặc seed catalog.

## Python target — PY01 tiếp nối

Theo user07/10, AI target chuyểnPython/FastAPI/Pydantic/LangGraph Python ở [app](../apps/ai-service/README.md), [runbook](../docs/implementation/python-ai-runbook.md), [evidence](../docs/evidence/2026-10-07-PY-01.md). ExistingTSruns/prompt/source manifests giữ làm lịch sử, không tự chuyển labels/scores thành Python evidence.90Python tests/32TSgolden probes/4branchsmoke +375TSregression đạt offline. Python service/provider/Medusa/Qdrant integration chưa nối; graph khôngdurablecheckpoint/memory ởPY01.

[Python smoke](../docs/evidence/logs/2026-10-07-py01/python-smoke-release.json) là explicit scripted model/test-double tools vớiLangGraph thật, không LLMquality. Target fairB0/B1/B2 phải chuyển chungPython guardrails/tools/retrieval/memory/budgets vàfreeze sauPY02–04/live/E2E; chưa dùng existingTSprotocol đểclaimso sánhngôn ngữ. Noevalsplit/heldout reads trongPY01;goldenfixturesexporter chỉhand-authoreddevdata/pureTSfunctions. BM25 default giữ đến Python retrieval benchmark;32probes khôngfullsemantic/APIparity.

## Review (PL-12-S1)

`pnpm run ai:review -- validate|join|audit-sample|candidate` từ `apps/backend` (chỉ đọc). Schema, rubric và giới hạn: [review-rubric](../docs/implementation/review-rubric.md). Không ghi `runs/` hay `cases/`.

## B2 (PL-12-S3)

`--configuration B2` chạy B1 không có Advisor riêng (code composer). Xem [b2-ablation](../docs/implementation/b2-ablation.md). Manifest `pl12-b2-split-v1.json` do `--validate` sinh; manifest B0/B1 cũ đã lệch hash với source hiện tại.

## Memory study (PL-12-S4)

`cases/memory-dev.jsonl` (23 dev case, `memory-dev-v1`) và `pnpm run ai:memory-cases` (từ `apps/backend`, chỉ đọc). Xem [memory-study](../docs/implementation/memory-study.md).

Harness stack thật cho memory: `pnpm run ai:test:pipeline -- memory-cases` (từ `apps/backend`, cần Postgres cục bộ; có trong job DB của CI).

Memory qua lượt Python thật: `pnpm run ai:test:pipeline -- memory-python` (cần `apps/ai-service/.venv`; có trong job CI `db-python`).

Từ PL-12 mọi cấu hình (B0/B1/B2) viết manifest `pl12-<config>-split-v1.json` và run `pl12-<config>-...`; các manifest `pl01-*` giữ nguyên làm lịch sử (hash đã lệch so với source hiện tại, runner không dùng chúng).
