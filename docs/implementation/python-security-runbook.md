# PL07-S1 — Trust/security trước UI

**13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](sessions/2026-10-13-20-pl08-s1.md) [UI evidence](../evidence/2026-10-13-PL-08-S1.md) [UI runbook](storefront-ai-ui-runbook.md).

12/10/2026: **đạt scoped engineering**, dừng checkpoint19 trước P04-T3/PL08. [Session19/prompt UI](sessions/2026-10-12-19-pl07-s1.md), [evidence](../evidence/2026-10-12-PL-07-S1.md), [design](../superpowers/specs/2026-10-12-pl07-s1-trust-design.md), [tasks](../superpowers/plans/2026-10-12-pl07-s1-trust.md). AI Python, Medusa/Next.js TypeScript; một Coordinator + Product/Support/Advisor. Memory/checkpoint mặc định `off`, BM25. Website và migration dev chưa đổi.

Luồng: **input/passage không tin cậy → trusted identity/session → bounded reader → Coordinator/tool allowlist → evidence validator → fresh authority/reservation → atomic commit → public response**.

## Các sửa đổi cụ thể

Session create/read/delete dùng trusted customer sau authenticate. Có Authorization nhưng không có customer được xác thực →401, không trở thành guest. Guest không có Authorization vẫn được dùng capability đúng phiên. Preferences yêu cầu customer trước đọc body. Session collection POST và preferences POST/DELETE không dùng parser mặc định trước auth; reader 16384 bytes/5s, JSON strict UTF-8, application/json (charset=utf-8), không compression. Scope/kênh đang hoạt động/owner/CAS tiếp tục được workflow/service xác minh; với preferences, body được đọc sau customer auth nhưng trước kiểm tra channel trong workflow. Turn vẫn xác minh toàn bộ session/channel trước đọc body như S2.

Session/prefs errors chỉ `{code}` với namespace tương ứng: INVALID_INPUT400, BODY_TOO_LARGE413, UNSUPPORTED_MEDIA415, BODY_TIMEOUT408; unknown INTERNAL_ERROR500; unauthorized401. Lỗi framework trên đúng public AI paths được chuẩn hóa, gồm aliases case-insensitive/trailing slash; các core commerce routes vẫn dùng handler Medusa. `Cache-Control: no-store`. Không gửi validation issue, unknown field name, JWT hoặc raw DB exception. Turn giữ `{code,retryable}` và Retry-After của S2; invalid_output502/retryable=true chỉ cho phép đối soát lại **cùng ID/body**, lần sau có thể409 terminal. Không hứa tự chạy lại.

## Ai kiểm tra ai

| Boundary | Code hiện có | Evidence mới/hồi quy |
|---|---|---|
| Coordinator/Advisor không có tools | `runtime.require_final`, graph/role schemas | 31 adversarial Python cases; 23 public HTTP |
| Product chỉ catalog/quote; Support chỉ retrieval | `agents/product.py`, `agents/support.py`, provider tool allowlist | shell/http/cart_create/order_update/knowledge_attest bị chặn; không side effect/history |
| Query/quantity/variant scope | Product trusted arguments, Medusa lease/workflow/query adapters | Full Python/TS unit +10 bridge HTTP |
| Facts/quotes/refs/citations | `grounding.py`, `validatePythonResult`, policy attestation/current generation | Forged ID/variant/ref/prose/claim/text/source/version denied; 8 policy +22 native |
| Owner/channel/session | JWT/publishable/capability +fresh authority | Public/session HTTP, native intent/scope/receipt/tamper/delete/expiry |
| Long-term memory | Consent/allowlist/subject/CAS/TTL/fresh lock before commit | 19 preferences API +13 native/stateless memory cases |
| Retry/quota/deadline | Durable Medusa reservation +native charge ledger | 15 reservation DB +10 fault +public/native SIGKILL; no reset |
| Service auth/redirect/body/telemetry | Fixed server URLs, trust_env=false/no redirect, bounded readers, metadata allowlist | Direct HTTP auth-before-body +provider/client/tools/API tests, sanitized trace audit |

Model chỉ đề xuất route/tool/selection. Quyền gọi tool và dữ kiện dùng để render do code quyết định; không có Critic agent. Không thêm repair loop trong S1. Retry transport vẫn chung ngân sách gốc.

## Giới hạn cần giữ trong luận văn và UI

Các tests dùng graph/HTTP/DB thật với **scripted model hoặc HTTP provider double**. Không chứng minh model chống mọi prompt injection hoặc hiểu đúng ý khách. Exact source/ref equality bảo vệ provenance, không chứng minh relevance, answer coverage hay sự thật của nguồn. Bài test intentional authorized malicious passage cho thấy nguyên văn vẫn có thể xuất hiện trong reply; hệ thống không thực thi chỉ dẫn đó. Coordinator clarification còn là text model sinh; schema không chứng minh mọi câu clarification là phi sự kiện hoặc không bịa chính sách. Phần này phải được xét trong live rubric/error analysis, không gọi toàn bộ prose là verified facts.

PL08 phải render text bằng escaping mặc định, không raw HTML/unsafe Markdown/URL từ model. Cards và nguồn cần projection có dữ kiện đã xác minh; response hiện chỉ có productIds/citations, không được bịa giá/stock từ prose hoặc gọi IDs là card đã kiểm chứng. Capability/JWT/internal receipt/memory subject không vào client props/localStorage/query/telemetry. Data thật nhập sau cần provenance/license/source review; không dùng regex detector làm chứng minh an toàn nguồn.

## Quyết định vận hành cho PL10

Một edge gateway TLS, internal Python/callbacks ở network riêng; service tokens riêng và rotation. Chỉ trust proxy/subnet đã xác minh; edge ghi lại forwarded headers, ứng dụng không tin header IP người dùng. Production cần shared Redis atomic counters cho session creation/customer/guest/IP/global admission và bounded active-request concurrency, gateway body/header/timeouts trước auth DB; fail closed khi limiter unavailable. Giữ admission process-local 120/min global,20/min principal cho dev cùng quota60 distinct/session và3 native deliveries. Restart/multiple workers/fixed-window bursts/session creation/fleet concurrency chưa được local limiter bảo vệ. Không triển khai Redis/gateway trong S1 khi chưa có target; PL10 cần multi-worker/restart/abuse/concurrency/rotation/restore acceptance riêng.

Không worker routing tùy ý: leases hiện process-local; production cần sticky callback routing về tiến trình sở hữu hoặc thiết kế durable authority trước khi scale Medusa. Shared rate limiter một mình không giải quyết lease affinity. Chưa có production capacity hoặc hosted readiness evidence.

## Reproduce / xem evidence

Xem [command ledger](../evidence/logs/2026-10-12-pl07-s1/check-results.json) để dùng exact commands/cwd/env. `ai:test:pipeline -- public-turn`, `python-memory`, `python-memory-runtime`, `python-checkpoint`, `turn-reservation`, `turn-reservation-runtime`, `python-bridge`, `python-policy` đều dùng runner test DB mới. Tạo evidence dirs trước chạy, XDG_CONFIG_HOME ở /private/tmp, no-dotenv preload; unset PGSERVICE/PGSERVICEFILE. Không chạy integration với arbitrary DATABASE_URL hoặc seed dev.

Medusa agent skills/docs MCP chưa có trong phiên; source Medusa2.19 đã cài được dùng xác minh parser/auth/error ordering. Kết nối Medusa skills/MCP trước batch cần API mới sẽ cải thiện việc tra cứu. Không cần API key/data thật để tái hiện engineering tests này. Provider-live/UI/deployment vẫn là checkpoints riêng.

## Trạng thái PL10-S1 (15/10/2026)

Shared Redis admission (session creation/customer/guest/IP/global + slot đồng thời, fail closed), gateway TLS/timeouts, trusted proxy qua `AI_TRUSTED_PROXIES` và rotation token đã có evidence local ([container-runbook](container-runbook.md)). Giới hạn: fixed-window, nhiều cặp backend+Python cần sticky routing hoặc durable lease authority (chưa thử), Docker Desktop gộp IP client, chưa capacity/hosting.
