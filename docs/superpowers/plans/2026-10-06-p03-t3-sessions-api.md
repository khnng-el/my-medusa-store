# P03-T3 — Sessions HTTP Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans và TDD, triển khai trực tiếp trên checkout hiện tại.

**Goal:** Tạo/đọc phiên qua Medusa Store API với ownership và sales scope đã xác minh.

**Architecture:** File-based routes mỏng gọi workflow. Middleware Medusa authenticate optional customer; workflow/service kiểm tra capability và sales channels từ publishable-key context. Lượt AI/commit HTTP thuộc P04, không expose client nextState/history.

**Tech Stack:** Framework2.19, workflows-sdk, real HTTP/PostgreSQL integration runner.

**Spec:** `docs/implementation/phases/03-rag-conversation.md`, P03-T2 module/contracts.

## Contracts và quyết định

- `POST /store/ai/sessions`: body strict `{sales:{regionId,salesChannelId,currency}}`; configurationB1/prompt `b1-p03-v1` cố định phía server. Region/currency và active channel phải tồn tại; channel thuộc publishable key. Có authenticated customer thì bind customer thực tế, không chấp nhận bodyuserId/customerId.
- Response201 `{session}`; capability chỉ qua response header `x-ai-session-capability` một lần lúc tạo, cho storefront server action nhận ở P04. Header này không được CORS expose ra browser. GET nhận capability qua request header cùng tên, không query/body/URL. Mọi response AI có `Cache-Control: no-store`. Cookie HttpOnly ở storefront P04, không set cross-origin backend cookie sai domain.
- `GET /store/ai/sessions/:id`: xác thực capability+bound identity trước lấy state; kiểm tra stored channel thuộc current key scope và vẫn active. Return DTO/state/revision, không hash/customer/raw token. Unknown/wrong capability/owner/scope→401 cùng safe code; expired authorized→410. Malformed input→400, missingpublishablekey theo framework.
- Không POST/PATCH sửa history/conditions/config từ client. Trusted update chỉ servicecommit từ AI workflow ở P04. Multi-turn HTTP test: commit2turns qua real module, GET phải đọc latest state/revision.
- Workflow xử lý business logic, route chỉ parse/map input/output. Raw capability dùng workflow in-memory synchronous, không cấu hình persistent workflow storage; không log workflow inputs/errors có secret. SessionError mapped safe HTTP response.
- DBdev catalog/region vẫn trống: API không tự tạo/seed để làm demo. HTTP fixtures chỉ region/channel/customer/key cấu hình trên DBtest riêng; không import catalog. Invalid region ở dev trả400 đến khi data/context được chuẩn bị sau.

## Files và bước kiểm chứng

Files: `api/middlewares.ts`, `api/store/ai/{session-http.ts,sessions/route.ts,sessions/[id]/route.ts}`, `workflows/ai-session.ts`, `integration-tests/http/ai-sessions.spec.ts`, guarded runner/script.

- [x] Extend test runner modeHTTP: sinh DBname mới, check cả DB/template chưa tồn tại, set DBenv trước import. Installed medusaIntegrationTestRunner chỉ migrations schema/links, không startermigration scripts; lifecycle snapshot/restore/drop chỉ tên DBtest mới.
- [x] Viết HTTP tests tạo safe session, capability missing/wrong/unknown/session khác, boundowner/other/invalidJWT, keyscope, regioncurrency/channeldisabled, malicioushistory/userId/config, noquerytoken, expiry, latestmulti-turn. ChạyRED404 trước code.
- [x] Implement workflows/middleware/routes theo framework types và docs. Create uses region/sales-channel module services; load through conversation service. Identity chỉ req.auth_context, allowedchannels chỉ req.publishable_key_context. Không tin client identity/state.
- [x] HTTPGREEN, module regression nếu module đổi, backend/evaltypecheck/lint/build. Logs riêng T3; không cần key/model/networkprovider.
- [x] Update evidence/progress/architecture/setup. P03 live DoD chưa đạt; P04 next adapters/workflow/UI, human review khi có UI hoặc livepilot.

Nguồn: [publishable key scope](https://docs.medusajs.com/resources/commerce-modules/sales-channel/publishable-api-keys), [optional customer auth](https://docs.medusajs.com/resources/commerce-modules/order/secure-order-retrieval), installed framework/http authenticate-middleware và test-utils2.19.

## Kết quả thực thi

Đã thực hiện và kiểm chứng các bước trong phạm vi task. Xem docs/evidence/2026-10-06-P03-T3.md và progress; live provider/UI còn pending, không thuộc bằng chứng DB/HTTP này.
