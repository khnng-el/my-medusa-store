# Luồng xử lý và hợp đồng triển khai

**13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](sessions/2026-10-13-20-pl08-s1.md) [UI evidence](../evidence/2026-10-13-PL-08-S1.md) [UI runbook](storefront-ai-ui-runbook.md).

**11/10/2026: PL06-S1 durable Medusa reservation đạt engineering cục bộ**; PY04-T3 preferences và native resume giữ nguyên. Memory/checkpoint mặc định `off`, BM25. Đợt tiếp **PL06-S2/P04-T2-S1 public Python turn API**, chưa đổi website; full native+vector+memory/UI/model-live/operations còn riêng. AI Python, Medusa/Next.js TypeScript; một Coordinator + Product/Support/Advisor. [Reservation flow](python-turn-reservation-runbook.md), [session17](sessions/2026-10-11-17-pl06-s1.md). Các sections TS và cập nhật cũ bên dưới là baseline/history.

> Cập nhật scope 06/10/2026: đọc [complete-pipeline](complete-pipeline.md) và [master plan](../superpowers/plans/2026-10-06-complete-pipeline.md) cho kiến trúc đích LangGraph/Qdrant/memory/Langfuse/Docker/QA. Phần bên dưới mô tả core/contracts và các snapshot đã triển khai; chưa có các dependencies/services mới. Nếu quyết định ban đầu khác scope mở rộng, quyết định 06/10/2026 có ưu tiên.

Tài liệu này xác định trách nhiệm và tên giao diện dự kiến cho P01–P04. P01 chốt schema/code tương ứng, kiểm chứng với test; nếu thay tên hoặc shape phải cập nhật mọi caller, runbook và eval manifest. Medusa API nội bộ phải tra docs đúng 2.19.0 trước khi viết integration.

## Một điểm điều hướng chính

B1 gồm **1 Coordinator +3 chuyên viên Product/Support/Advisor**. Coordinator core đã có, tiếp tục điều hướng xuyên các task; AG-04 hoàn thiện/nghiệm thu sau đó. Workflow/LangGraph xác thực plan và thực thi conditional edges/budget, không thêm LLM orchestrator. Quyền công cụ/identity/validator nằm trong code. Runtime sau auth/context luôn qua Coordinator để chọn clarify/product/policy/combined; policy-only không bắt gọi Advisor, clarify không gọi specialists, combined Advisor tổng hợp verified evidence.

## Luồng tổng thể

```mermaid
sequenceDiagram
  participant U as Storefront
  participant H as Store endpoint
  participant S as Session service
  participant W as Medusa workflow
  participant C as Coordinator
  participant P as Product specialist
  participant T as Catalog/commerce tools
  participant K as Support/knowledge
  participant A as Advisor
  U->>H: Message + session capability + region/channel
  H->>S: Verify owner, load trusted history
  H->>W: Request + server-resolved context
  W->>C: Intent, conditions, routing
  alt Search/compare/advice
    C->>P: Structured task
    P->>T: Bounded tool calls
    T-->>P: Candidates, quote, provenance
    P->>A: Verified candidates + needs
    A-->>W: Advice + allowed IDs
  else Policy
    C->>K: Policy question
    K-->>W: Answer + source passages
  else Missing information/greeting
    C-->>W: Clarifying question or greeting
  end
  W->>W: Validate IDs/source/schema and budget
  W->>S: Persist result and turn state
  W-->>H: Response + trace ID
  H-->>U: Reply, cards, citations
```

Với câu hỏi kết hợp, coordinator chọn cả nhánh product và policy; advisor tổng hợp facts/citations đã kiểm tra. Không bắt buộc tất cả nhánh cho mỗi lượt. Route kiểm tra/quota và gọi workflow; orchestrator/agent/tool không tự đọc request hoặc global cookie.

## Cấu trúc file dự kiến

```text
apps/backend/src/
  api/store/ai/chat/route.ts
  api/store/ai/sessions/route.ts
  api/middlewares.ts
  workflows/ai-chat.ts
  workflows/steps/ai-chat-steps.ts
  lib/ai/
    contracts.ts
    provider.ts
    budget.ts
    telemetry.ts
    validation.ts
    baseline.ts
    orchestrator.ts
    agents/{coordinator,product,advisor,support}.ts
    prompts/{baseline,coordinator,product,advisor,support}.ts
    tools/{catalog,commerce,knowledge}.ts
    adapters/{fixture-catalog,fixture-commerce,fixture-knowledge,medusa-catalog,medusa-commerce}.ts
    retrieval/{normalize,bm25}.ts
    fixtures/{products,policies}.json
    __tests__/*.unit.spec.ts
  modules/ai-conversation/
    index.ts
    service.ts
    models/{conversation,message}.ts
    migrations/                       # sinh bằng Medusa CLI, không tự đoán tên
    __tests__/                       # integration module
  scripts/{ai-smoke,seed-ai-smoke}.ts
  integration-tests/http/ai-chat.spec.ts
  integration-tests/http/ai-sessions.spec.ts

apps/storefront/src/
  lib/data/ai-chat.ts
  modules/chat/components/ai-chat/index.tsx
  app/[countryCode]/(main)/layout.tsx   # chèn component tối thiểu

ai-evals/
  cases/{dev,held-out}.jsonl
  manifests/
  runs/
  scripts/{run,score,summarize}.ts
  README.md
```

`ai-evals` không tự thành một package workspace. Runner dùng runtime/devDependency của backend và script khai báo ở backend khi P01 chốt công cụ. Nếu cần thêm task Turbo, phải khai báo outputs. Không scaffold tất cả file trước; tạo khi task sử dụng tới.

## Hợp đồng tên gọi

Đây là interface ứng dụng do đồ án thiết kế, không phải chữ ký Medusa SDK đã được xác nhận. `contracts.ts` P01 là nguồn sự thật sau khi triển khai.

```ts
type SalesContext = {
  regionId: string
  salesChannelId: string
  currency: string
}
type ProductQuery = {
  terms: string[]
  attributes: Record<string, string[]>
  maxBudget: { amount: string; currency: string } | null
  productIds: string[]
  limit: number
}
type EvidenceRef = {
  sourceId: string
  version: string
  observedAt: string
  demo: boolean
}
type ProductFact = {
  productId: string
  variantIds: string[]
  title: string
  attributes: Record<string, string | null>
  evidence: EvidenceRef
}
type VariantQuote = {
  productId: string
  variantId: string
  amount: string | null
  currency: string
  quantity: number
  availability: "available" | "unavailable" | "unknown"
  evidence: EvidenceRef
}
type PolicyPassage = {
  sourceId: string
  version: string
  passageId: string
  text: string
  demo: boolean
}
interface CatalogProvider {
  search(query: ProductQuery, context: SalesContext): Promise<ProductFact[]>
  getProducts(ids: string[], context: SalesContext): Promise<ProductFact[]>
}
interface CommerceProvider {
  quote(ids: string[], context: SalesContext, quantity: number): Promise<VariantQuote[]>
}
interface KnowledgeProvider {
  retrieve(query: string, limit: number): Promise<PolicyPassage[]>
}
```

`amount` là chuỗi thập phân theo major currency unit trong hợp đồng AI; adapter chuyển từ giá framework theo docs đúng version. So sánh/tính toán bằng decimal utility xác định, không dùng floating point trực tiếp hoặc LLM. Thiếu giá là null. Budget tiền tệ khác context phải hỏi lại, không tự đổi tỷ giá.

`quote(ids)` nhận variant IDs. Product specialist lấy variant IDs từ ProductFact, không dùng ID LLM tự tạo. Quote kết quả chỉ gồm IDs đã yêu cầu trong scope server. `attributes` linh hoạt, không quy định nam/nữ hoặc S/M/L/XL cho toàn hệ thống.

Chốt P01-T1 (historical): `VariantQuote.amount` là tổng cho quantity, chưa gồm shipping/tax/discount; fixture offer là giá một đơn vị. PL-01-S2 đã mở rộng catalog budget thành scope unit/total, operator lt/lte và quantity lưu trong conditions; legacy giữ unit/lte/1. So tiền bằng BigInt trực tiếp trên tích để tránh overflow ở intermediate decimal string. Total theo candidate variant×quantity, không giỏ nhiều loại. P04 adapters giữ [semantics v2](business-semantics.md), không đổi basis ngầm.

## Hội thoại và routing

- `RunContext`: trace ID, configuration ID (`B0`, `B1`, `B2`), trusted conversation state, SalesContext, provider/tools, Budget và telemetry.
- `runBaseline(message, context)` và `runMultiAgent(message, context)` cùng trả `ChatResult`: reply, productIds, citations, nextState, traceId và usage summary.
- `coordinate(message, context)` trả branch `clarify`, `product`, `policy` hoặc `combined` và ProductQuery/policy query có schema.
- `runProductTask(plan, context)` trả facts/quotes từ tool cùng IDs được phép.
- `advise(message, verifiedFacts, context)` trả reply/IDs và citation references được cấp nếu có.
- `answerPolicy(query, context)` trả reply/citations từ passage được retrieve.
- `validateChatResult(result, allowedFacts, allowedPassages)` kiểm tra shape/ID/source; không tuyên bố kiểm chứng mọi ngữ nghĩa văn bản.

Agent chỉ được gọi tool allowlist cho vai trò. Tool thực thi từ dispatcher có schema, scope và budget; không eval code, chạy shell, đọc filesystem hoặc network URL do model tự đề xuất.

## Session và quyền

MVP hỗ trợ guest session: server sinh ID cùng capability ngẫu nhiên đủ mạnh, chỉ lưu hash capability phía server. Session ID đơn lẻ không đủ quyền. Storefront giữ capability trong cookie HttpOnly/SameSite, server action chuyển bằng kênh server-to-server; không để token vào transcript/log/public response. HTTP request phải kiểm tra capability trước khi đọc lịch sử/gọi LLM. Có customer auth thì bind identity đã xác thực ở server; không nhận user ID tùy ý.

Conversation lưu trusted conditions, message role/content đã giới hạn, cấu hình/prompt version và timestamps. Không lưu raw auth headers/provider secret; không tin client gửi đầy đủ history. P03 đã chốt retention tuyệt đối 7 ngày, tối đa 60 turns/120 messages và state history 12 messages. Hourly job xóa hẳn tối đa 100 phiên hết hạn cùng messages. Request ID + revision + row lock trong transaction giữ nguyên một lượt hỏi/đáp; retry input giống nhau trả original result, input khác cùng ID hoặc revision cũ bị conflict. P04 cần lookup replay trước model; P03 mới bảo đảm committed storage không ghi trùng.

P03 API phải kiểm chứng cookie/header/Medusa middleware đúng phiên bản. Nếu môi trường deployment yêu cầu khác guest capability, thay bằng cơ chế server-authenticated tương đương và cập nhật ownership tests; không bỏ ownership để tiết kiệm thời gian.

## Provider, ngân sách và telemetry

Adapter nhận messages/tool schemas và trả structured result, finish reason, model ID, usage và error type đã làm sạch. Một provider thật; test provider riêng để unit/eval offline. Chọn SDK sau kiểm tra docs/provider hiện tại. Structured output phải validate cả khi provider chỉ hỗ trợ JSON mode.

Mức khởi điểm cần pilot: tối đa 4 lượt LLM, 6 tool calls/turn, tổng deadline 20 giây; một retry cho lỗi mạng/rate limit trong deadline và budget, không retry auth/schema vô hạn. B0/B1/B2 có cùng ceiling. Mục tiêu p95 tìm thông thường <=12 giây được đo riêng. Các ceiling/model/prompt phải có manifest phiên bản, không thay giữa một run.

Trace events gồm stage, tool name, thời gian, trạng thái, model/prompt version và usage; không gồm secret/cookie/raw PII. Unknown cost để null đến khi pricing được xác minh; không báo 0 như không có chi phí. UI chỉ nhận trace ID và error code thân thiện.

## Các quyết định ban đầu

| Quyết định | Lý do | Kiểm chứng ở |
|---|---|---|
| TypeScript trong Medusa | Tận dụng commerce và một runtime | P00/P04 |
| State machine có giới hạn | Routing/handoff rõ, dễ trace và eval | P02 |
| FixtureAdapter trước | Data thật chưa chọn, không khóa dataset | P01 |
| Lexical/BM25 policy retrieval ban đầu | Kho policy nhỏ, nguồn rõ, ít vận hành | P03; đo retrieval trước khi quyết định embedding |
| Conversation module service | Theo Medusa, có migration và kiểm tra quyền | P03 |
| B0/B1/B2 cùng tools/context | Đánh giá đóng góp kiến trúc công bằng | P05 |

Thay đổi được ghi thành một mục quyết định có ngày, lý do, phương án bỏ, tác động tests/eval và file liên quan. Không nâng version Medusa hoặc thêm service bên ngoài như một thay đổi ngầm.

## Triển khai P02 đã kiểm chứng offline — 06/10/2026

`runMultiAgent(message, context)` chỉ nhận B1 và trả cùng ChatResult như B0. Luồng product sử dụng 1 model call Coordinator, tối đa 2 model calls Product để chọn tools, 1 model call Advisor. Không thêm model lượt cuối cho Product báo done: dữ liệu handoff lấy trực tiếp từ dispatcher. Cả B0/B1 vẫn có ceiling 4 model attempts/6 tools/1 retry/20s; retry có thể khiến hết budget trước Advisor và phải fail an toàn.

Coordinator model output là `branch`, `conditionsUpdate`, `resetConditions`, `quantity`, `policyQuery`, `clarification`. Patch merge từng field với server state; attribute null xóa key, maxBudget null bỏ ngân sách, terms/productIds thay toàn bộ. Chỉ user history được dùng để hiểu yêu cầu, không lấy lời assistant làm điều kiện. Quantity được kiểm tra từng plan; state P02 chỉ giữ ProductQuery/history, chưa có persistence/session ownership P03. Khả năng hiểu đúng quantity/patch từ ngữ cảnh phải được đo live.

Product chỉ có catalog/commerce permissions. Search arguments phải bằng query đã chốt, không tự nới điều kiện. Get chỉ dùng với ID-only query không filters/budget để tránh bypass; quote chỉ IDs từ facts, quantity đúng plan và currency đúng sales context. Empty/unknown được giữ nguyên. Advisor không tool permission, nhận evidence dưới role user và trả IDs/quotes được validator kiểm tra.

Ở snapshot P02, policy branch trả Support pending; combined xử lý sản phẩm kèm thông báo policy pending. Đây là B1 P02 gồm ba agent, **chưa phải cấu hình bốn agent dùng cho kết luận P05**. Support và combined policy grounding được hoàn thiện ở P03 trước freeze. B1 prompt bundle `b1-p02-v1`, các role versions `coordinator-v1`, `product-v1`, `advisor-v1`; metadata nằm trong trace/run manifest. Xem [evidence P02](../evidence/2026-10-06-P02-T3.md).


## Triển khai P03-T1 đã kiểm chứng offline — 06/10/2026

KnowledgeProvider chung B0/B1 chuyển sang BM25 `bm25-vi-v1` (k1=1.2,b=0.75), Vietnamese normalization `vi-policy-v1`, meaningful phrase gate và tie theo passageId. Fixtures/source/version/demo giữ nguyên. Benchmark dev12 policy turns/2families có Recall@3/MRR@3=1; đây là fixture retrieval evidence, chưa đo LLM usefulness/entailment/generalization.

Policy-only: Coordinator1 model → Support chọn1 knowledge tool1 model → Support final/citations1 model; tổng3 model/1 tool. Không có passages thì trả thiếu nguồn, không thêm model final. Support chỉ knowledge tool, không commerce/cards và không thực hiện chỉ dẫn trong passage.

Combined: Coordinator1 → Product tối đa2 model decisions → Support `retrievePolicy` trên query Coordinator (1 tool, không model riêng) → Advisor1 model tổng hợp facts/quotes/passages. Tổng4 model/3tools, cùng ceiling B0. Support có model quyết định riêng trên policy-only; không bắt buộc mọi branch gọi model của cả4 agent. Nhánh này thay policy-pending behavior trong snapshot P02.

Citations chỉ từ exact passageId/sourceId/version đã retrieve; policy/combined có nguồn thì ít nhất1 citation. Không nguồn citations rỗng. Passage dưới role tool/user; validator không chứng minh tất cả text claims hoặc chống mọi prompt injection. Prompt bundle `b1-p03-v1`, Advisorv2/Supportv1; policyQuery tối đa500 ký tự khớp knowledge tool.

Manifests/runs P03 riêng giữ snapshots P01/P02. [T1 evidence](../evidence/2026-10-06-P03-T1.md) có 124 tests và scripted smoke. [T2/T3](../evidence/2026-10-06-P03-T3.md) bổ sung Medusa module/migration/session API; 17 module/process + 12 HTTP tests. Key/provider-live và UI E2E pending.

## P03-T2/T3 — Persistence và session transport

`ai_conversation` là module identifier, `ai-conversation` là folder. AiConversation/AiMessage models sinh migration bằng CLI; FK cascade, unique request-role và sequence indexes. Service transaction dùng ORM được framework inject, không raw SQL/client. History derive từ saved state + message/reply, không lấy provider/client history ghi đè. Schema migration đã vào DB dev `_clean` bằng `--skip-scripts`, catalog/region/AI records vẫn 0.

`POST /store/ai/sessions` chỉ nhận SalesContext. Workflow kiểm tra region/currency/active channel thuộc publishable key; B1/prompt bundle cố định server. Optional customer phải có JWT/session cookie được Medusa xác thực và tồn tại trong module customer. Bound session yêu cầu capability và đúng authenticated customer; guest vẫn cần capability và sales scope.

Capability được chuyển một lần qua response header `x-ai-session-capability` lúc tạo, cho storefront server action nhận ở P04; JSON/UI không chứa nó. GET dùng request header, reject query parameters, no-store responses, không CORS expose capability header. Đây là ngoại lệ transport lúc cấp capability, không phải lưu vào transcript/public JSON. Storefront sẽ giữ HttpOnly/SameSite cookie ở P04. Hai workflows synchronous `store:false`, tests xác nhận không tạo execution records chứa secret. Không public endpoint nhận client nextState/history/userId để update; AI chat workflow ở P04 sẽ commit trusted result.

## Quyết định mở rộng 06/10/2026

Hoàn thiện từng agent Product → Support → Advisor → Coordinator rồi nghiệm thu full pipeline; runtime vẫn Coordinator đứng đầu. State machine tự viết hiện có được chuyển sang LangGraph ở PL-02 với tests compatibility, giữ session PostgreSQL authoritative và same budgets. Qdrant/embedding ở PL-03/04 là target bắt buộc, BM25 giữ làm baseline/fallback có corpus/version tương đương; giá/tồn kho vẫn từ commerce.

PL-05 bổ sung preference opt-in và shared run state có scope; PL-06 request reservation/replay trước model; PL-07 trust/security; PL-08 UI/error/memory controls; PL-09 Langfuse; PL-10 Compose/readiness/restore; PL-11 CI; PL-12 evaluation. Implementation/prompt/files/QA xem master plan, trạng thái xem progress. Không thêm agent phản biện hoặc microservice/message bus trong scope này. Không seed catalog DB dev từ quyết định lập kế hoạch.

## Semantic layer và tổ chức roles sau source review

[Agent cards](agent-cards.md) chọn hierarchical/cooperative, in-process typed handoff. [Business semantics](business-semantics.md) tách nghĩa unit/total budget, variant/quote/unknown/current request; schema hiện thiếu operator/budgetScope nên PL-01 chốt compatibility/tests. Governance là permission/validator/audit code, không thêm LLM agent. [Feedback](review-feedback.md) kiểm soát thay đổi trên dev; [staging/release](staging-release.md) định nghĩa failure attribution/rollback. Article chọn lọc ở [research review](../research/mastering-da-multi-agent-review.md); không coi examples BI là requirement hạ tầng hoặc bằng chứng performance.

## Python provider/retrieval hiện tại — PY03-S1

Đợt12 đã có DeepSeek bounded HTTP port, Support BM25/scoped snapshots, authenticated Medusa policy attest/citation/freshness commit và explicit production factory.8policy service tests dùng HTTPproviderdouble đạt, chưa provider-live; web vẫn TS. Python E5/Qdrant/ingestion/lifecycle còn PY03-S2, checkpoint/memory PY04. [Runbook](python-provider-policy-runbook.md), [evidence](../evidence/2026-10-07-PY-03-S1.md), [session12/prompt](sessions/2026-10-07-12-py03-s1.md).
