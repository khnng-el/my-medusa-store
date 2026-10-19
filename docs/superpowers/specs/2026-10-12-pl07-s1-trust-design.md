# PL07-S1 — Trust/security trước UI

User “tiếp tục” authorize prompt session18, thực hiện inline trong checkout hiện có, không worktree/subagents/commit/push. AI Python 3.12/FastAPI/LangGraph, Medusa/Next.js TypeScript; một Coordinator + Product/Support/Advisor. Không actual.env/key/held-out/provider-live/seed/import/reset/dev migration/deploy/web switch, không dependency/schema mới.

Luồng: **input không tin cậy → quyền phiên/kênh/owner → body có giới hạn → Coordinator → tool allowlist → evidence validator → fresh authority + reservation → atomic commit → public response**.

## Thiết kế được chọn

Giữ validators hiện có, sửa gaps ở HTTP entrypoints; dùng scripted adversarial outputs để chứng minh hành vi code. Không detector regex để phán đoán mọi prompt injection, không LLM Critic. Chỉ thêm cảnh báo trong prompt sẽ không sửa lỗi xác thực/body parser; đổi toàn bộ framework auth hoặc thêm gateway ngay sẽ vượt scope.

1. Session collection/item: dùng authenticate allowUnauthenticated rồi guard từ trusted context; có Authorization mà không có customer thì 401, không downgrade guest. Body parser false; POST collection dùng reader 16 KiB/5s/strict UTF-8/JSON sau guard. GET/DELETE không cần body. Session validation trả code cố định, không echo unknown keys/values.
2. Preferences: authenticate rồi require customer; body parser false; POST/DELETE reader có cùng giới hạn sau auth, schema/CAS/consent giữ nguyên. Lỗi transport dùng namespace MEMORY, không trả raw input.
3. Framework error handler chỉ mở rộng tới các public AI paths được sở hữu (sessions, item, turns, preferences/channel; case-insensitive + slash). Publishable validation chạy trước custom middleware; map lỗi auth ở đây. Không thay response của commerce/core routes. Unknown session/prefs faults thành generic 500; turn giữ retry policy S2.
4. Attack fixtures nằm trong tests: user/tool/passage chứa chỉ dẫn gọi write/HTTP/shell, model cố gọi tool cấm hoặc giả IDs/refs/claims. Assert denied trước side effect hoặc commit, trace metadata không có payload/token. Whole-passage equality có thể trả nguyên nội dung độc hại từ nguồn đã được cấp quyền: không chứng minh relevance/truth/content safety; ingestion provenance/manual review và UI text escaping là gate riêng.

## Threat matrix / acceptance

| Threat | Enforcement | Verification |
|---|---|---|
| User/retrieved instructions đổi role/tool | Strict outputs, per-role allowlist, trusted arguments | Real graph + scripted attacks; HTTP forbidden tools không history |
| Forged IDs/quotes/citations/provenance | Exact refs/qualifiers/source versions, scoped Medusa tools/attestation | Grounding/provider/bridge tests và HTTP failure |
| Cross customer/channel/session/memory | Capability, trusted JWT/channel, fresh lease/consent, native binding | Public + memory API/runtime + native DB/HTTP |
| Invalid bearer guest downgrade | New session guard | RED→GREEN unit + real session create/read/delete HTTP |
| Auth/parser/error privacy | Auth trước bounded reader, scoped generic errors | RED→GREEN raw malformed/oversize/invalid UTF-8/body canary HTTP |
| Retry reset quota/deadline | Original durable reservation/native budget | Public/S1 fault/native SIGKILL regressions |
| Redirect/token egress | Fixed server URLs, redirect error, trust_env false | Existing provider/client/tools tests |

## Production decision (PL10, chưa deploy)

Một edge gateway kết thúc TLS; internal Python/callbacks trên mạng riêng với token riêng, không public ingress. `trust proxy` chỉ các proxy/subnet đã xác minh, edge xóa/ghi lại forwarded headers; ứng dụng không dùng client IP header trực tiếp. Giữ process-local turn admission cho dev; production cần shared Redis counters với atomic admission cho session creation, customer/guest/IP và global quota, bounded active-request concurrency, body/header/timeouts ở gateway trước auth DB. Fleet/restart/fixed-window bursts chưa được bảo vệ bởi admission local. Không thêm Redis runtime chỉ để tick box khi chưa có deployment target. PL10 phải kiểm thử multi-worker/restart/abuse/limiter unavailable (fail closed), TLS/redirect, retention/restore và secrets rotation. Chưa có rate limit session create hoặc durable fleet concurrency hiện tại.

## Definition of Done

Design/tasks, actual RED→GREEN, scoped security + relevant regressions/static/source-wheel/storage, owned cleanup và dev 7 catalog counts read-only, sanitized evidence/ledger, self-review/docs QA, session19/progress/ROADMAP/master/runbooks + prompt PL08. Không đóng whole PL07/QA05/model-live/deployment từ deterministic checks.
