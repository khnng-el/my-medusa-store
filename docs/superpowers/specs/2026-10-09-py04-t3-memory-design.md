# PY04-T3 — sở thích mua sắm opt-in

Scope được xác nhận bằng “tiếp tục” sau session15. Chỉ triển khai T3; kết thúc ở session16 để người dùng xem và xác nhận đợt sau. Giữ AI Python, Medusa/Next.js TypeScript, một Coordinator +Product/Support/Advisor. Không key/model-live/held-out/catalog seed/reset/deploy/webswitch/worktree/subagents/commit/push.

## Chọn cách lưu

1. **Medusa lưu consent và sở thích; Python nhận context theo lượt**: chọn cách này. Cùng module conversation quản lý giao dịch khóa phiên + phiên bản sở thích trước commit. Không phải đồng bộ hai bản dữ liệu cá nhân.
2. Python giữ một preference DB riêng: cần xử lý consent/outbox hai hệ thống; chưa cần khi dữ liệu chỉ là vài trường có schema.
3. Qdrant lưu user profile: không phù hợp dữ liệu preference chính xác/phiên bản/CAS và quyền khách hàng; Qdrant tiếp tục chỉ knowledge index.

```mermaid
flowchart LR
  U[Khách đăng nhập bật hoặc sửa sở thích] --> M[Medusa consent + version + TTL]
  M --> B[Snapshot theo customer/channel từ quyền server]
  B --> P[Python fresh authorization]
  P --> A[Advisor xếp hạng lựa chọn đã hợp lệ]
  A --> C[Medusa khóa và kiểm tra version trước commit]
  M --> D[Disable/delete/expiry xóa preference payload]
```

## Quyền, schema và lifecycle

`AI_PYTHON_MEMORY_MODE=off|medusa`, mặc định off. Chế độ medusa cần `AI_MEMORY_SUBJECT_KEY` ổn định, >=32 ASCII, khác service/tool/checkpoint keys; key chỉ tại Medusa, không gửi Python/browser/model. Subject là HMAC purpose/customer/channel; row preference không lưu customer ID/email/capability. Sales channel ID không phải dữ liệu cá nhân. Key rotation cần migration/purge vận hành riêng, không âm thầm tái gán chủ sở hữu.

Thêm model `AiPreference` trong module hiện tại và migration mới do `medusa db:generate ai_conversation` tạo qua project tạm không có dotenv. Không sửa migrations/model commerce đã có hoặc checkpoint SQL001/002. PostgreSQL test mới được verify trước dùng; không migrate/seed dev database trong batch.

Khách chưa opt-in có row tối thiểu disabled/version0 để khóa đồng thời và chống reset version. Row dùng ID server-derived, version tăng đơn điệu; DELETE/disable/expiry clear payload/provenance/expiry/consent, giữ pseudonymous ID/version tối thiểu để stale snapshot không sống lại. Consent và prefs có cùng revision. GET không bật consent hoặc gia hạn TTL. Enable cần `consent:true`; replace chỉ khi consent còn hiệu lực; CAS expectedVersion bắt buộc. TTL default7 ngày, 1–30 ngày kể từ explicit save. Expiry từ chối dùng ngay; read/cleanup service clear expired payload, job cleanup định kỳ. Backup retention/scheduler vận hành có gate riêng, không claim physical backup erasure.

Allowlist v1: sizes XS/S/M/L/XL/XXL; colors black/white/blue/red/green/yellow/pink/purple/brown/gray/beige; categories shirt/t-shirt/trousers/jeans/dress/skirt/jacket/shoes/accessories; optional budget `{amount,currency}` với decimal string dương, currency VND/USD/EUR/GBP. Arrays unique/bounded; không text tự do. Đây là vocabulary thời trang v1 có thể đổi bằng schema migration khi chốt domain/data. Budget là sở thích chi tiêu, không phải giá sản phẩm, không chuyển đổi tiền tệ.

Provenance chỉ authenticated customer settings, event UUID do server cấp, schema/consent version, recordedAt/consentedAt; sourceTurn=null vì không lấy từ chat. Không bịa một turn đã chấp thuận. Không tự trích raw chat, PII, sensitive traits, facts/price/stock/policy/answer. Không endpoint AI/model tự cấp consent.

Public API `/store/ai/preferences/:salesChannelId`: GET xem; POST enable/replace/disable; DELETE clear. Customer JWT/session bắt buộc, publishable-key channel scope và active channel được kiểm tra; customer/subject IDs từ body/query bị từ chối. no-store, body strict/bounded, safe errors. Account preferences và conversation delete là hai lifecycle riêng: xóa hội thoại không tự rút consent của tài khoản.

## Context và ưu tiên yêu cầu hiện tại

Bridge có versioned memory envelope ở mode medusa, snapshot=null cho guest. Medusa derive subject từ customer thật của phiên và channel; không dùng ID model/browser. Không tự gắn customer preferences vào guest session dù request đã đăng nhập.

**Advisor nhận preference như gợi ý xếp hạng trong tập lựa chọn đã thỏa điều kiện hiện tại.** Coordinator/Product/Support không nhận preferences; không tự merge vào query, conditions, history hoặc answer. Grounding đã có tiếp tục chặn selection trái conditions/budget/currency/quantity. Điều này giữ current input/conditions ưu tiên bằng code và tránh copy preference sang conversation state. Sở thích không bảo đảm catalog tìm đủ kết quả; live-model ranking quality phải đo sau.

Python context nhận snapshot đã validate; prompt chỉ chứa preferences allowlist, không subject/provenance/ownership. Medusa callback kiểm tra fresh session/consent/revision/TTL/scope trước dispatch; authority controls không consume tool budget. Native execution callback cũng kiểm tra memory hiện tại. Memory envelope được bind vào native intent inputDigest; khi off giữ digest v2 cũ. Snapshot/version/consent đổi thì native resume và commit bị deny; không reset ngân sách/cursor. API/factory mode mismatch fail closed.

Commit khóa session và preference row, re-check snapshot trước khi ghi kết quả; mutation và commit không vượt qua nhau với context cũ. Committed replay là lịch sử Medusa có quyền xem, không phải model call mới; không rerun để đổi nội dung khi preferences thay đổi. Session/checkpoint delete-pending giữ semantics T2; preference không được persist ở Python nên không có preference cleanup outbox thứ hai.

## Kiểm chứng và giới hạn

TDD strict schemas/config/prompt isolation/current conditions; real Medusa/PGtest/API/HTTP Python tests cho enable/off/withdraw/guest/cross-customer/channel/forgery/CAS/TTL/delete/expiry/no-reset/commit races/restart. Model/HTTP doubles chỉ engineering. Giữ offline TCP/DNS guard. Chạy các regression PY02/PY03/PY04 phù hợp, unit/static/package/hash/dev7counts/owned DB-PID/docs QA; raw RED/failures giữ. No extra role/dependency/distributed quota/UI switch. T3 không hoàn thành PL06, AG quality, UI/DEV/UAT, physical backup erasure hoặc whole pipeline.
