# PY04-T3 — Sở thích mua sắm có đồng ý

**13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](sessions/2026-10-13-20-pl08-s1.md) [UI evidence](../evidence/2026-10-13-PL-08-S1.md) [UI runbook](storefront-ai-ui-runbook.md).

**11/10/2026: PL06-S1 durable Medusa reservation đạt engineering cục bộ**; PY04-T3 preferences và native resume giữ nguyên. Memory/checkpoint mặc định `off`, BM25. Đợt tiếp **PL06-S2/P04-T2-S1 public Python turn API**, chưa đổi website; full native+vector+memory/UI/model-live/operations còn riêng. [Reservation runbook](python-turn-reservation-runbook.md), [session17](sessions/2026-10-11-17-pl06-s1.md), [evidence](../evidence/2026-10-11-PL-06-S1.md). T3 lifecycle/commands dưới đây giữ nguyên.

Luồng: khách đã đăng nhập bật/lưu sở thích → Medusa xác thực customer và sales channel → lưu consent/revision/TTL → Python nhận snapshot tạm trong lượt → chỉ Advisor dùng gợi ý xếp hạng → Medusa kiểm tra lại và khóa dòng sở thích khi commit. Một Coordinator + Product/Support/Advisor; AI vẫn Python, Medusa/Next.js TypeScript.

[Thiết kế](../superpowers/specs/2026-10-09-py04-t3-memory-design.md), [task plan](../superpowers/plans/2026-10-09-py04-t3-memory.md), [evidence](../evidence/2026-10-09-PY-04-T3.md), [session16 và prompt tiếp](sessions/2026-10-09-16-py04-t3.md). Kiểm thử service dùng PostgreSQL/Medusa/Uvicorn thật và HTTP model double; chưa chứng minh chất lượng model thật, UI hoặc deployment.

## Nơi lưu và quyền sử dụng

- Medusa lưu bảng `ai_preference` trong module `ai_conversation` đã có. Không tạo một hệ thống identity thứ hai. Migration mới `Migration20261009132538.ts` được CLI sinh ở project/DB test riêng; migration và hai model conversation/message cũ giữ nguyên.
- ID `aipref_<64hex>` là HMAC có purpose, customer và channel; bảng không lưu customer ID/email/JWT/capability. Mã này là định danh giả danh, vẫn phải bảo vệ quyền truy cập. Khóa tạo subject chỉ nằm ở Medusa và cần ổn định.
- Row mới disabled/revision0. Enable phải có `consent:true`; replace cần consent còn hiệu lực. CAS (`expectedVersion`) giúp chỉ một request đồng thời sửa thành công. Disable/delete/expiry xóa payload và tăng revision, giữ tombstone ID/revision để ngăn ghi cũ phục hồi dữ liệu.
- Provenance ghi sự kiện do server tạo, `customer-settings`, `shopping-consent-v1`, thời điểm đồng ý/lưu. `sourceTurn:null` vì sở thích nhập qua cài đặt; chưa tự trích từ chat.
- Python nhận `shopping-memory-v1` theo lượt, không mirror preferences/provenance vào checkpoint DB hoặc Qdrant. Qdrant vẫn chỉ knowledge index. Checkpoint giữ cursor/counters và hash intent; history vẫn Medusa bounded.
- Guest snapshot luôn null, kể cả người gọi đã đăng nhập nhưng đang dùng capability của một phiên guest. Không dùng owner/customer/thread/run ID do browser/model gửi để cấp memory.

## Schema v1

| Trường | Giá trị cho phép |
|---|---|
| sizes | XS, S, M, L, XL, XXL |
| colors | black, white, blue, red, green, yellow, pink, purple, brown, gray, beige |
| categories | shirt, t-shirt, trousers, jeans, dress, skirt, jacket, shoes, accessories |
| budget | `amount` decimal string dương; currency VND/USD/EUR/GBP |

Các trường đều tùy chọn. Mỗi list có 1–6 giá trị không trùng; không nhận free text/PII, fields lạ, số tiền JSON number hay consent do model tạo. Vocabulary là enum wire cho demo; nhãn Việt và mapping catalog thật thuộc bước data/UI sau.

TTL mặc định7 ngày; lưu rõ ràng cho phép1–30 ngày. GET không gia hạn. Expiry từ chối dùng ngay; GET/cleanup xóa payload trong transaction. Job `ai-preference-cleanup` chạy mỗi5 phút, tối đa100 rows/lần; backlog có thể cần nhiều lượt. Việc job chạy trên deployment và thời hạn bản backup cần nghiệm thu vận hành riêng. Không hứa xóa bản backup chỉ từ test CRUD.

## API settings

`/store/ai/preferences/:salesChannelId`, yêu cầu customer session/JWT và publishable API key có channel tương ứng; channel phải hoạt động. GET trả `{memory:{version,snapshot}}`, header `Cache-Control:no-store`.

```json
{"operation":"enable","expectedVersion":0,"consent":true,"preferences":{"sizes":["L"],"colors":["blue"]},"ttlDays":7}
```

POST replace: `operation:"replace"`, `expectedVersion` lấy từ GET hiện tại, `preferences` là toàn bộ giá trị mới, `ttlDays` tùy chọn. POST disable: `{"operation":"disable","expectedVersion":1}`. DELETE body: `{"expectedVersion":1}`. Không gửi customerId/subject hoặc credential nội bộ trong body. Nếu409, GET lại rồi người dùng quyết định lưu lại; không tự đổi version và xác nhận consent thay khách.

| Status/code | Ý nghĩa |
|---|---|
| 400 / MEMORY_INVALID_INPUT | Schema sai; response không echo giá trị/field nhập sai |
| 401 / MEMORY_UNAUTHORIZED | Customer/channel không được phép; framework auth cũng có thể trả401 trước workflow |
| 409 / MEMORY_CONFLICT | expectedVersion cũ |
| 409 / MEMORY_CONSENT_REQUIRED | Replace khi chưa có consent |
| 503 / MEMORY_UNAVAILABLE | Memory off/chưa cấu hình hoặc storage snapshot không hợp lệ |

Body POST/DELETE giới hạn16kb. Workflow và module sở hữu business logic; route chỉ trusted identity và HTTP response. API này đã có backend engineering; UI settings sẽ làm ở PL-08.

## Runtime và stale context

`AI_PYTHON_MEMORY_MODE=off|medusa`, mặc định off ở hai `.env.template`; không có implicit dotenv trong Python. Khi bật medusa, cấu hình `AI_MEMORY_SUBJECT_KEY` chỉ cho Medusa, ít nhất32 ASCII không khoảng trắng, khác service/tool/checkpoint keys. Không đưa key vào browser/model; không ghi key thật vào repo. Thay key làm đổi subject và cần kế hoạch migration/retirement, không tự rotate khi restart. Deployment phải quản lý backup/key/retention riêng.

Chọn memory/model/retrieval settings **trước** chạy `python -m medusa_ai.checkpoints.cli fingerprint`; mode memory là một phần runtime fingerprint. Nếu checkpoint postgres, Medusa và Python phải dùng fingerprint và authority key tương ứng. Chuyển mode/source trong lúc có run cũ có thể bị từ chối vì incompatibility; không chỉnh hash để lách guard. Không tự migrate DB phát triển hoặc bật web executor từ tài liệu này.

Medusa gắn snapshot vào lease và inputDigest native. Off giữ digest cũ; on đổi inputDigest khi consent/revision/payload đổi, requestKey vẫn cùng namespace nên không reset ngân sách. Python kiểm tra mode và snapshot; callback `memory-authority` xác nhận lease/trace/memory digest với quyền hiện tại. Callback này không tiêu thụ tool sequence. Native callback `execution-authority` cũng kiểm tra memory trước open/reserve/load/finalize; stateless gọi kiểm tra trước mỗi model/tool/retry reserve.

Advisor chỉ thấy values dưới `shoppingPreferences`, không thấy subject/provenance/customer. Gợi ý chỉ xếp hạng offer đã hợp lệ, không đổi Coordinator conditions, không đi vào Product/Support, không tạo giá/tồn kho/policy. Điều kiện hiện tại được ưu tiên; test sizeM hiện tại với preferenceL vẫn giữM. Hiệu quả cá nhân hóa trên live model cần rubric riêng.

Trước commit, workflow kiểm tra lại quyền và module khóa cả session lẫn preference row, so snapshot/revision/TTL rồi mới ghi message/state. Test real PG quan sát `wait_event_type=Lock`: withdrawal diễn ra khi commit đang chờ thì commit bị từ chối và revision phiên giữ0. Kiểm tra trước dispatch không thu hồi một HTTP request đã gửi; không gọi đây là tức thời hủy mọi tác vụ bên ngoài.

Preference account/channel delete và conversation delete là hai thao tác riêng. Xóa conversation giữ account preferences; checkpoint cleanup pending vẫn khiến phiên không thể dùng tiếp. Committed replay trả kết quả đã lưu theo quyền phiên, không gọi model hoặc đọc lại preference để sinh đáp án mới.

## Kiểm chứng và chạy lại

Từ root, package manager `pnpm@10.11.1` qua Corepack. Các runner mới tự tạo tên DB test có timestamp/random, verify chưa tồn tại, credentials tạm và chặn SDK dotenv bằng preload trước startup. Không chạy các suite này với DB phát triển. Python pytest giữ TCP/DNS guard; test real DB/HTTP chạy runner riêng.

```bash
rtk proxy env XDG_CONFIG_HOME=/private/tmp/medusa-py04-t3-config AI_PYTHON_TEST_EVIDENCE_DIR="$PWD/docs/evidence/logs/2026-10-09-py04-t3" corepack pnpm --dir apps/backend run ai:test:pipeline -- python-memory
rtk proxy env XDG_CONFIG_HOME=/private/tmp/medusa-py04-t3-config AI_PYTHON_TEST_EVIDENCE_DIR="$PWD/docs/evidence/logs/2026-10-09-py04-t3" corepack pnpm --dir apps/backend run ai:test:pipeline -- python-memory-runtime
```

Suite memory API kiểm tra auth/CAS/lifecycle/expiry/cleanup/reload/race. Suite runtime kiểm tra native/stateless/guest/withdrawal/cross-scope/tamper/SIGKILL/no-reset và cleanup pending. Gói wheel/sdist/offline source hashes, regression T2/PY02/PY03-S1 và audit resources xem ledger/evidence. Native+vector+memory cùng full app, scheduler/backup và model-live/UI vẫn còn cổng riêng.

## Bước tiếp theo

PL06-S1 đã kiểm chứng reservation/commit recovery ở Medusa, conservative ambiguity/quota; đợt tiếp PL06-S2/P04-T2-S1 public Python API; sau đó reliability API/security, UI/E2E, Langfuse/Docker/restore/CI, data/model-live và B0/B1/B2 fair studies/report. Giữ lịch10tuần và30ngày tập trung, không biến thời gian chạy test thành effort đồ án. Dừng ở session17 để người dùng xác nhận đợt tiếp.
