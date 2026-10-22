# Lớp ngữ nghĩa nghiệp vụ cho AI commerce

Version đã chốt: `commerce-semantics-v2`, ngày 06/10/2026. Input tham khảo: [article review](../research/mastering-da-multi-agent-review.md). Task owner: PL-01-S1/S2; adapters theo P04-T1; AG tests và QA-01/03/08 kiểm chứng.

PL-01-S1 chốt mở rộng tương thích bên dưới; PL-01-S2 triển khai/tests, S3 handoff. Trạng thái/evidence thực tế nằm trong [progress](progress.md), không suy code đã chạy từ spec. Kế hoạch cụ thể: [PL-01](../superpowers/plans/2026-10-06-pl01-contracts.md).

## Từ điển và nguồn authoritative

| Khái niệm | Nghĩa trong dự án | Quy tắc cho agents |
|---|---|---|
| Product / sản phẩm | Nhóm thông tin chung, có một hay nhiều variant IDs | Không chọn product rồi mặc định mọi variant có cùng giá/stock. |
| Variant / biến thể | Đơn vị được quote theo context và quantity | Variant phải thuộc product facts đã cấp, không do model tạo ID. |
| Sales context | Region, sales channel và currency server đã kiểm tra | Client/model không tự mở rộng phạm vi bán hàng. |
| Catalog budget | `maxBudget.operator` là lt/lte, `scope` là unit/total; quantity trong ProductQuery | Legacy thiếu operator/scope giữ lte/unit. Total bắt buộc quantity explicit; so offer.unit×quantity với trần, không chia float. |
| Quote amount | `VariantQuote.amount` là tổng giá quantity được quote, chuỗi decimal major unit | Tính bằng utility xác định, chưa gồm shipping/tax/checkout discounts trong AI contract. Không gọi đây là tổng thanh toán. |
| Currency | Currency của sales context và quote | Mismatch hỏi lại/safe error, không tự đổi tỷ giá hoặc mặc định mọi currency có hai chữ số thập phân. |
| Availability | `available`, `unavailable`, `unknown` cho quantity/context | Null inventory không phải 0. Backorder/unmanaged inventory phải tra Medusa version và mapping, không suy ra từ một stock count. |
| Policy | Nội dung từ active source/version/passages được retrieve | Không có source hỗ trợ thì không kết luận chính sách. Demo policy không là cam kết của cửa hàng thật. |
| Preference | Sở thích đã xác nhận, owner scope/TTL/opt-in | Current request ưu tiên hơn preference cũ; không áp đặt giới tính/size/brand khi không có yêu cầu. |
| Giá/stock mới nhất | Tool result có `observedAt`, áp dụng đúng context | Mỗi lượt cần quote mới cho số liệu hiện tại; quote cũ có thể phục vụ lịch sử nhưng không trình bày là giá hiện tại. |

Giá và availability do Medusa tools cung cấp, policy do KnowledgeProvider, điều kiện mua do người dùng xác nhận. LLM giải thích evidence; không tạo thêm điều kiện hoặc facts để lấp dữ liệu thiếu.

## Ngôn ngữ và điều kiện

- “Dưới X” là `< X` (`operator:lt`); “không quá/tối đa X” là `≤ X` (`operator:lte`). Không lấy unit/lte legacy làm bằng chứng model hiểu câu strict; parsing tiếng Việt vẫn cần live pilot.
- “Khoảng X” là yêu cầu chưa xác định dung sai; hỏi rõ hoặc trình bày đang dùng trần đã xác nhận, không tự thêm ±10%.
- “Hai chiếc, tổng không quá 900.000” là `scope:total`, quantity2, operator lte. Quote450.000×2=900.000 đáp ứng;460.000×2 không đáp ứng. Total áp dụng cho từng candidate variant×quantity, không là tổng một giỏ gồm nhiều cards; nhu cầu giỏ hỗn hợp phải hỏi rõ vì chưa có cart contract.
- Đồng nghĩa màu/size/ngành hàng chỉ mapping qua dictionary được version hóa và có fixture oracle. Không hardcode universal S/M/L, taxonomy giới tính hoặc dùng LLM tự suy thuộc tính không có trong catalog.
- Khi người dùng thay một điều kiện, giữ các điều kiện khác còn hiệu lực; reset explicit mới xóa. Quantity phải được giữ/đọc từ trusted turn context theo schema đã chốt, không suy từ assistant prose.

## Schema/callers và tương thích đã chốt tại S1

| Source | Quyết định S2 |
|---|---|
| contracts.ts / agent-contracts.ts | Budget operator/scope optional cho legacy; ProductQuery.quantity optional1..100. Total requires explicit quantity. Coordinator quantity null là giữ; reset default1. |
| agents/coordinator.ts | Quantity lấy conditions trước đó; color-only không reset số lượng. Clarify trước khi biết sản phẩm vẫn lưu query rỗng nếu đã có quantity. Policy không sửa quantity. |
| fixture-catalog.ts / validation.ts | Cùng utility so quote.total với budget.total hoặc unit×quantity. Variant/quantity/currency đúng; null không đáp ứng budget. Stock unknown vẫn unknown. |
| baseline.ts / agents/product.ts | Search/quote phải cùng quantity. B0/B1 dùng cùng contracts, tools và ceiling. |
| module ai-conversation | JSON conditions giữ field mới; không physical migration. Legacy parse không chèn default vào replay; chạy DB/process/HTTP regression. |
| prompts / evaluation-runner.ts | Version prompt bundle/manifests PL-01, semanticVersion trong metadata. Không sửa cases hoặc overwrite P03 manifests/runs. |

Giới hạn tiền giữ decimal major unit tối đa4 số thập phân. Quote mới từ tools mỗi lượt; chưa có freshness TTL bắt buộc hoặc prose entailment checker. Không đồng nhất validator cấu trúc với bảo đảm không hallucination.

## So sánh và tư vấn

1. Chỉ so thuộc tính có nguồn cho từng candidate/variant. Thiếu dữ liệu ghi “chưa có thông tin”, không tự chấm điểm.
2. “Tốt hơn” phải gắn tiêu chí người dùng: ngân sách, thuộc tính được xác nhận, availability hoặc trade-off. Không suy ra chất lượng/độ bền từ giá cao hơn.
3. Không tạo điểm số numeric như 9/10 nếu chưa có scoring rule và dữ liệu. Tách bằng chứng thực tế với lời khuyên có điều kiện.
4. So giá chỉ cùng currency/context/quantity/basis. Product không có quote hợp lệ không được làm card có giá xác định.
5. Không cấp quyền giao dịch: trả lời không tạo đơn/giữ hàng/hủy đơn/hoàn tiền. Dữ liệu thay đổi trong tương lai là giới hạn phải nói rõ khi phù hợp.

## Chất lượng đầu vào và metadata

PL-03 kiểm tra documents/chunks/IDs/source version/checksum/scope, duplicate và unsupported fields trước index. P04-T1 kiểm tra adapter facts/variant relations/currency/quantity/status trước handoff. Data-quality failure phải có code và source provenance trong sanitized trace, không impute giá/stock/chính sách bằng model.

Semantic version phải có trong prompt/tool/eval manifest sau implement. Schema update version toàn bộ callers; không đổi nghĩa field trong một run. Thuộc tính taxonomy và alias dictionary có version riêng khi nguồn data thật được chọn.

## Acceptance examples cho PL-01/P04/AG

| Tình huống | Kết quả đúng | QA |
|---|---|---|
| Price null, stock null | Unknown, không render 0 hoặc “hết hàng” | QA-01/03 |
| Hai variants khác giá hoặc khả dụng | Quote đúng variant được chọn, nói rõ khác biệt | QA-03/08 |
| Tổng hai chiếc cùng variant vượt trần đã xác nhận | Loại/clarify theo budget scope, không dùng giá một đơn vị để lách; giỏ nhiều loại phải hỏi rõ | QA-01/08 |
| Quote từ channel khác / currency khác | Chặn/clarify, không convert tự phát | QA-03/05 |
| Giá thay đổi giữa hai lượt | Quote lại, không lặp giá cũ như hiện tại | QA-03/06 |
| “Dưới X”, giá đúng X | Không chấp nhận như strict less-than nếu không hỏi/chốt lại | QA-01/08 |
| Policy versions mâu thuẫn | Active corpus version; thiếu nguồn rõ thì không chọn tùy ý | QA-03/08 |
| Preference cũ trái yêu cầu mới | Current confirmed condition thắng; không xóa preference ngầm | QA-01/08 |

## Prompt triển khai semantic layer

```text
Thực hiện PL-01-S1/S2 theo business-semantics.md và contracts hiện có.
Đối chiếu field semantics với source/tests trước code; xác định khoảng trống operator/budgetScope/quantity.
Chốt schema/version migration của callers/manifests hoặc clarification policy, không thay field nghĩa ngầm.
Viết unit regression các acceptance examples, cập nhật role prompts/tools/validator cùng semantics.
Kiểm chứng Medusa adapter integration tại P04-T1 trên DB test riêng; không seed DB dev.
Giải thích thay đổi, lưu evidence và engineering/live gate; không báo hallucination đã bị loại bỏ.
```
