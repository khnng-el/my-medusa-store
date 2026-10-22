# UI chat và sở thích — PL08-S1

13/10/2026: UI engineering cục bộ đã có kiểm chứng real Next/Chrome/Medusa/PG/Python với provider scripted. [Session20](sessions/2026-10-13-20-pl08-s1.md), [evidence](../evidence/2026-10-13-PL-08-S1.md), [design](../superpowers/specs/2026-10-13-pl08-s1-ui-design.md), [tasks](../superpowers/plans/2026-10-13-pl08-s1-ui.md). Chưa provider-live, browser productionTLS hoặc nghiệm thu người dùng; không chuyển legacy executor/DB dev.

## Luồng

Browser → Next server action → Medusa phiên/quyền/turn → Python LangGraph → validated atomic commit → response public → Medusa đọc current cards/sources → escaped UI. Một Coordinator +Product/Support/Advisor; AI Python, commerce/UI TypeScript. Trang `/{countryCode}/assistant` layout riêng. Không gọi Python trực tiếp từ trình duyệt.

Next giữ capability và auth fingerprint trong cookie AES256GCM HttpOnly, SameSite Strict, host-only, TTL tối đa7ngày; Secure ở production. Key64hex server-only riêng, không reuse provider/JWT/service key. Action chỉ chấp nhận exact configured Origin; production yêu cầu HTTPS, không tin Host/forwarded headers. Region/currency đọc Medusa, sales channel từ cấu hình server, customer từ `_medusa_jwt`. Client không cung cấp identity hoặc endpoint. SSR loader nằm module server-only, không đăng ký thành browser action; chỉ mutation/read actions có Origin guard được export từ `ai-chat.ts`.

Trình duyệt giữ duy nhất pending `{marker,requestId,expectedRevision,message}` trong sessionStorage của tab. Có nội dung lượt chờ do người dùng nhập; không token/transcript/preferences. Xóa phiên thành công hoặc bỏ lượt lỗi sẽ xóa pending. Khi không lưu được storage, giữ tab mở để retry; close tab có thể mất pending và không chứng minh chưa commit. Không tự sinh ID mới khi mất phản hồi; reload → retry cùng ID/body → replay đã lưu. Bỏ terminal có xác nhận và khóa composer đến khi reload. Mất body sau cookie đã phát → tải lại đọc phiên hiện có.

History tối đa12messages theo API, reload không giữ thẻ cũ như facts hiện tại. Reply là tư vấn; cards chỉ giá/stock do API current scope đọc lại, amount null và stock unknown giữ rõ, tối đa20quotes. Citation phải khớp source/version/passage current channel. HTML và URLs trong text chỉ hiển thị chữ; không Markdown/rawHTML/model links. Không giỏ hàng/thanh toán hoặc cập nhật catalog. Có nhiều báo giá biến thể; UI hiện chưa có ảnh/nhãn chi tiết biến thể.

Preferences chỉ customer, opt-in rõ và TTL1–30ngày; chỉ size/color/category/budget. VersionCAS từ chối ghi đè cạnh tranh, cần tải lại; disable/delete xóa payload. Điều kiện hiện tại ưu tiên hơn sở thích. Thay preference/conditions là snapshot replacement dưới khóa giao dịch: tránh Medusa deep-merge JSON giữ giá trị đã bỏ.

## Cấu hình và ranh giới nâng cấp

Biến được mô tả ở `apps/storefront/.env.template`: `AI_UI_BACKEND_URL`, `AI_UI_ORIGIN`, `AI_UI_SALES_CHANNEL_ID`, `AI_UI_COOKIE_KEY` cùng public backend/publishable key hiện có. Server phải có region cho country và channel hợp lệ, backend public turn phải dùng Python theo cổng migration/switch riêng. Template trống không làm dev tự chạy được: DB dev chưa region/catalog và chưa áp migration S1 hoặc đổi executor. Không copy fixture env/key vào actual.env.

Next15.5.21 dev awaited cookies/headers promise bị serialize trong Flight debug, bypass React taint. `request-context.ts` dùng synchronous compatibility của Next15 và fail-closed nếu bị bỏ; `experimental.taint` bổ sung bảo vệ ordinary props. Đã kiểm tra không có JWT/cookie/key/capability/subject trong DOM/RSC/storage của assistant. Có cảnh báo sync API deprecation; upgrade Next/React bắt buộc chạy privacy E2E, chưa chọn upgrade trong đợt này. Không mở rộng claim tới toàn bộ legacy account/cart.

Full storefront lint có10errors/3warnings baseline ở cart/language-select/checkout/product-actions; scoped AI lint và full types kiểm tra độc lập. Existing build config bỏ qua type/lint nên build không thay các checks đó. Medusa lint báo no issues, CLI tsconfig-paths bootstrap vẫn warning. Nextlint deprecation, SDK PG teardown/Jest forceExit và Node module-type warning giữ evidence.

## Chạy lại kiểm thử riêng

Từ root, có PostgreSQL localhost5432/role của người dùng và Chrome cài sẵn, Python3.12 `.venv` cùng dependencies đã cài; manager `pnpm@10.11.1` qua Corepack. Không cần provider key/data thật.

```bash
rtk corepack pnpm --dir apps/storefront run ai:test:unit
rtk corepack pnpm --dir apps/storefront run ai:test:e2e
```

Wrapper E2E chọn exact evidence root `docs/evidence/logs/2026-10-13-pl08-s1`, fresh preflight random testDB → fixture Medusa → Python scripted graph/tool HTTP → owned temporary Next copy exclude actual.env/outputs → production build → Chrome10cases → teardown/delete ownedDB/copy. Không download Chrome, không trace/video/network snapshots. Test controls chỉ ở harness, không production routes. Screenshots được thay bằng kết quả lần chạy mới; ledger/log thất bại giữ nguyên, session evidence ghi bản đã kiểm chứng.

`ai-check-runner.cjs lint ...` chạy Nextlint trong tempcopy; standalone build runner dùng backend placeholder và không chứng minh page-data build. Build GREEN cần dùng E2E harness với backend fixture đang chạy. Không dùng root `dev` hoặc server test fixture thay deployment. Chạy browser harness cần quyền local TCP/PG/Chrome.

## Người dùng xem kết quả

[Chat desktop](../evidence/logs/2026-10-13-pl08-s1/chat-desktop.png), [chat mobile](../evidence/logs/2026-10-13-pl08-s1/chat-mobile.png), [sở thích](../evidence/logs/2026-10-13-pl08-s1/preferences-desktop.png). Chuỗi HTML/URL trong chính sách là fixture kiểm thử escaping có chủ ý. Quan sát bố cục/luồng/state và ghi yêu cầu UI; ảnh không thay manual walkthrough/live quality.

Checkpoint20 dừng để review. Nếu cần mở preview tương tác lâu hơn, tạo đợt demo riêng với database/port/key fixture mới và cleanup ownership; không tự seed DB dev. Bước kế PL09-S1 metadata observability/Langfuse theo prompt session20; Docker/readiness/CI/live fair B0/B1/B2 evaluation còn kế tiếp.
