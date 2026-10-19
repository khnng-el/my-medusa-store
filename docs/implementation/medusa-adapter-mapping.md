# Mapping Medusa → công cụ AI — P04-T1-S2

Ngày07/10/2026, Medusa/framework/test-utils2.19.0. [Evidence](../evidence/2026-10-07-P04-T1-S2.md). Đây là adapter đọc dữ liệu; wiring Product/workflow/API/UI thuộc các task tiếp.

## Luồng dữ liệu

SalesContext + yêu cầu đã qua schema → kiểm tra region/currency/channel đang hoạt động → lấy trang ID sản phẩm published → tra liên kết product_sales_channel trong trang → đọc sản phẩm/biến thể và calculated_price theo region/currency/quantity → lọc thuộc tính cùng biến thể → trả ProductFact hoặc VariantQuote có provenance.

Quote luôn tra lại sản phẩm cha và publication/channel cho variant ID. Caller không thể dùng ID của draft/kênh khác để vượt scope. Quyền publishable key đối với channel vẫn phải được workflow/API xác minh ở P04-T2; adapter chưa cung cấp authentication.

`query.graph` trên Product không nhận trực tiếp `sales_channel_id` ở bản2.19: lỗi thực nghiệm “Trying to query by not existing property Product.sales_channel_id”. Store API dùng middleware giải liên kết trước. Adapter áp dụng candidate → link → priced rows và recheck published khi đọc chi tiết. Không truy vấn toàn bộ catalog hoặc dùng raw SQL trong application.

## Quy tắc mapping

| Trường | Nguồn và cách hiểu |
|---|---|
| Giá đơn vị | `variants.calculated_price` với `QueryContext({region_id,currency_code,quantity})`. Medusa major units, không chia100. Ưu tiên raw_calculated_amount.value, BigNumber.toFixed rồi kiểm tra AmountSchema: tối đa12 chữ số nguyên/4 thập phân, không làm tròn. |
| Tổng quote | Giá đơn vị của bậc số lượng × quantity bằng decimal exact. USD12.34×3=37.02; VND250000×2=500000; KWD1.234×3=3.702. |
| Thiếu giá/thuế | Thiếu giá → null. Giá inclusive-tax → null vì contract hiện không bao gồm thuế. Giá0 thật vẫn là0. Chưa hỗ trợ customer-group discounts, shipping, thuế hay checkout total. |
| Budget | So currency, operator lt/lte, scope unit/total và quantity qua semantics v2. Giá chưa biết bị loại khi có budget; vẫn được trả khi không có budget. |
| Thuộc tính | Chỉ `metadata.ai_attributes` hợp lệ và variant options title/value; chuẩn hóa khóa/text không dấu. Mọi điều kiện size/color phải đúng trên cùng variant. Không đoán từ description. Fact chỉ chứa variants phù hợp, thuộc tính xung đột giữa các variants → null. |
| Availability | Official getVariantAvailability: stock-reserved, required_quantity, location thuộc channel, lấy khả năng thấp nhất của các item bắt buộc. Đủ tracked stock → available; thiếu và không backorder → unavailable; unmanaged/missing/nonfinite hoặc thiếu stock nhưng được backorder → unknown. Không reserve tồn kho. |
| Provenance | sourceId riêng product/variant, version SHA256 của nội dung được công bố/context, observedAt ISO. demo chỉ khi ai_source=ai-smoke-fixture. Version không đại diện toàn bộ row DB; stock đổi nhưng availability không đổi có thể giữ cùng quote version. |
| Errors | Schema/context sai → invalid_input; currency khác region/budget → currency_mismatch; dữ liệu không hợp contract → invalid_output; vượt scan → budget_exceeded; lỗi dịch vụ chưa biết → upstream đã bỏ chi tiết nội bộ. |

## Giới hạn có chủ đích

Search trang50, tối đa200 **published candidates trên catalog trước lọc channel**, thêm1 candidate probe. Đủ limit thì dừng; nếu hết200 nhưng còn candidate và chưa đủ limit, báo budget_exceeded, không báo kết quả rỗng hoặc hoàn tất giả. Catalog lớn cần search/index task sau; cap không bảo đảm tìm hết sản phẩm channel. Product/variant IDs tối đa20; fact có hơn20 eligible variants bị từ chối theo contract. Không cache kết quả; context/publication được kiểm tra mỗi lời gọi. Các lời đọc không phải snapshot giao dịch: quote là quan sát tại thời điểm đọc, không bảo đảm checkout.

## Nguồn API đã đọc

Các đường dẫn dưới đây tương đối với package `dist/` được cài trong node_modules; đây là nguồn official2.19, không giả định API của latest:

- `@medusajs/medusa`: `api/store/products/route.js`, `api/store/products/middlewares.js`; `api/utils/middlewares/products/filter-by-valid-sales-channels.js`, `set-pricing-context.js`, `variant-inventory-quantity.js`.
- `@medusajs/utils`: `product/get-variant-availability.js` và `.d.ts`, `totals/big-number.d.ts`.
- `@medusajs/types`: `pricing/common/price-set.d.ts`, `money-amount.d.ts`, pricing service addPrices signature.
- `@medusajs/pricing`: `services/pricing-module.js` calculated/raw/tier pricing.
- `@medusajs/core-flows`: `product/workflows/create-products.js`, `create-product-variants.js`, `pricing/steps/create-price-sets.js`, `cart/steps/get-variant-price-sets.js`.

Region price rules được fixture tạo qua pricing module `addPrices`; CreateMoneyAmountDTO trong create-product workflow không nhận rules. Fixture dùng module services/workflows/links; guard chỉ cho DB test mới, không có public seed command.

## Kiểm chứng và việc tiếp

[Mapping tests](../../apps/backend/src/lib/ai/__tests__/medusa-mapping.unit.spec.ts):20 case. [Reader tests](../../apps/backend/src/lib/ai/__tests__/medusa-reader.unit.spec.ts):7 case thay query/service boundary, kiểm tra scan/error/contract thật. [DB tests](../../apps/backend/integration-tests/ai-pipeline/adapters.spec.ts):21 case với [fixture](../../apps/backend/integration-tests/ai-pipeline/adapter-fixtures.ts) gồm5 sản phẩm đánh dấu demo trên DB test riêng. Đây là integration dữ liệu tổng hợp, chưa chứng minh model quality, dataset thật, deployment hay UI.

Tiếp theo [S3 / AG-01 engineering](sessions/2026-10-07-03-p04-t1-s2.md): Product flow + handoff + tool trace, sau đó live pilot khi key sẵn sàng.


Cập nhật S3: [createMedusaContext](../../apps/backend/src/lib/ai/adapters/medusa-context.ts) cấp hai adapters vào runtime được caller cung cấp. Product branch/AG-01 engineering có [S3 evidence](../evidence/2026-10-07-P04-T1-S3.md), live vẫn pending; xem [đợt04](sessions/2026-10-07-04-p04-t1-s3.md) cho task tiếp. Các rules/limits adapter ở trên giữ nguyên.
