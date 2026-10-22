# Chuyển AI sang Python — thiết kế được chấp thuận

User chấp thuận kiến trúc Medusa TypeScript + AI service Python ngày07/10/2026: “đúng ý tôi là thế, hãy giúp tôi triển khai bằng ngôn ngữ python như bạn đề xuất”. Đây là thay đổi kiến trúc; triển khai inline từng đợt và giữ checkpoints. Không cần hỏi lại lựa chọn ngôn ngữ/worktree/Git delivery.

## Quyết định

Tạo `apps/ai-service` độc lập bằng Python3.12/FastAPI/Pydantic2/LangGraph Python, uv quản lý dependencies với uv.lock. Giữ Medusa/Next.js TypeScript và source/evidence cũ để đối chiếu; không viết lại commerce platform hoặc xóa AI TypeScript khi chưa parity. Không dùng LangGraph.js cho target mới. Chuyển dần thay vì big-bang switch vì DB adapters/session/API đang phụ thuộc Medusa framework.

Kiến trúc đích: authenticated storefront → Medusa ownership/session/quota/trusted sales context → authenticated internal FastAPI chat → một Coordinator → Product/Support/Advisor Python → structured validation/render → Medusa commit session/response. Python tools gọi internal Medusa read-only workflows (catalog/quotes), không truy SQL commerce trực tiếp; Support Python đọc BM25/Qdrant với manifest/version/scope. Credentials ở runtime context, không trong model messages/graph state/checkpoints.

## PY-01 — đợt triển khai hiện tại

Một service chạy được và graph bốn nhánh có direct tests, tách transport khỏi nghiệp vụ. Pydantic wire fields giữ camelCase với Medusa; Python code snake_case, decimal-string money và exact integer arithmetic. Chuyển Support/Advisor structured guards/render và Coordinator condition merge; Product/Support tools theo protocol async injection. Prompts chuyển nguyên nội dung từ TypeScript với versions giữ nguyên, chưa quality migration acceptance.

Graph sequential/acyclic: START→Coordinator; clarify→finalize, policy→Support→finalize, product→Product→Advisor→finalize, combined→Product→Support retrieval→Advisor→finalize→END. Graph runtime không là agent thứ hai. Shared budget mặc định4model/6tool/1retry/20seconds; retry tiêu hao cùng attempt ceiling, graph recursion limit cố định. Không có checkpoint persistence/resume ở PY01: mỗi request graph context riêng, Medusa vẫn authoritative session; PY04 sẽ chốt owner/expiry/delete/replay trước durable checkpoint.

Internal endpoint `/internal/v1/chat` chỉ nhận message/traceId/sales/state theo versioned wire contract, không nhận provider/URL/tools/facts/checkpoint/owner do client cấp. Service token≥32chars, so constant-time, thiếu token fail-closed; không cấu hình runtime mặc định thì ready503/chat503, health200. No CORS/public chat route. Tests dùng injected scripted provider/tools, không gọi LLM/Medusa/Qdrant network; TestClient là ASGI integration, không live service acceptance. Offline smoke chạy graph thật và lưu raw replies/traces/usage với demo evidence rõ.

## Roadmap chuyển đổi đầy đủ

1. PY01 foundation/contracts/grounding/graph/internal API + offline parity; đợt hiện tại.
2. PY02 Medusa↔Python authenticated read-only tool bridge + ChatResult client/workflow, scoped test DB và HTTP fault integration; chưa switch web mặc định.
3. PY03 provider Python và Support BM25/E5/Qdrant ingestion/freshness migration, service regressions + live10–20dev pilot khi key có; giữ BM25 nếu benchmark không chứng minh vector tốt hơn.
4. PY04 checkpoint authority/memory Coordinator acceptance (thay PL02/PL05/AG04 target JS); restart/expiry/delete/replay tests.
5. PL06/API/UI/security/observability/Docker/CI/fair evaluation/report tiếp tục trên Python target; giữ software/service/live quality gates riêng.

Không giảm phạm vi đồ án hoặc làm lại P00. Estimates cũ là lịch sử; migration thêm effort và phải đo remaining sau PY02. Data thật/key đến sau, không seed dev catalog/đọc held-out/reset/commit/push. Runtime Python riêng, không thay packageManager pnpm của monorepo JS; no hand-edit locks. Python venv/cache ignored; env templates không chứa secrets.

## Acceptance và giới hạn

Pydantic deny extra/coercion, nguồn exact refs/version/demo/observedAt, quantity/currency/variant/budget, policy whole passages/partial/insufficient, unknown/zero/unavailable/overflow. Cross-language golden cases được tạo từ các pure TS functions bằng dev-only hand-authored inputs (không đọc held-out/eval split). Python assert exact output/errorCode; public shape validate phía TypeScript. Graph tests branch/counters/conditions/no-match/abstention/permissions/tool failures/retry/deadline/concurrent context isolation. HTTP tests auth before body errors, no secret/PII in errors, readiness và request validation.

Grounding không chứng minh semantic relevance/helpfulness/source truth. Python strict integer parsing có thể từ chối JSON1.0 dù JS coi đó là integer; wire bridge phải serialize integer. Text bounds cần tính UTF16 để giữ limit của Zod/JavaScript; timestamp giữ raw string, không normalize làm mất exact ref equality. Provider credentials/data URLs không đưa vào request hoặc output. Chưa tuyên bố source-change during generation/commit, stock reservation, full content safety, live E2E hoặc deployment ở PY01.
