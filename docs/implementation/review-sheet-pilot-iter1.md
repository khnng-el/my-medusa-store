# Phiếu review pilot lượt 1 (dev, 30 case-config, 33 lượt)

Tạo 22/10/2026 từ 3 run `pl12-b{0,1,2}-dev-20261020101*` (prompt coordinator-v3/product-v3/b0-v3). **Chỉ dev, in-sample, 1 lần chạy**; bạn là reviewer `human`. Ghi verdict dưới mỗi mục: `accept`, `reject` hoặc `needs-edit` kèm lý do (routing, conditions, tool-scope, commerce-semantics, retrieval, citation-support, advice-helpfulness, memory, runtime, privacy). Rubric: `docs/implementation/review-rubric.md`. Khi xong, báo tôi để chuyển thành `ai-evals/reviews/<runId>.jsonl` (tôi sẽ điền hash/phiên bản và chạy `ai:review validate`). Hãy đánh giá theo câu trả lời có đúng/hữu ích không, không chỉ theo cờ hard-constraint.


## B0 — `pl12-b0-dev-20261020101632309`

### dev-001 · B0 · lượt 1 · hard-constraint: đạt
- Người dùng: Tìm áo thun trắng dưới 30 USD.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-001'], bắt buộc ['fixture-product-001'], đoạn chính sách bắt buộc [], ngân sách {'amount': '30.00', 'currency': 'USD'}, số lượng 1
- Trả lời: Áo thun trắng cotton size M. Variant fixture-variant-001-a giá 29.99 USD, có hàng, dưới 30 USD. Variant 001-b giá 31.00 USD, vượt ngân sách nên loại.
- Sản phẩm trả về: ['fixture-product-001']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-002 · B0 · lượt 1 · hard-constraint: đạt
- Người dùng: Tôi muốn quần jeans xanh denim, hãy xem giá.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-009'], bắt buộc ['fixture-product-009'], đoạn chính sách bắt buộc [], ngân sách None, số lượng 1
- Trả lời: Quần jeans xanh denim, size M. Giá 45.00 USD một chiếc, còn hàng. Chưa gồm thuế/phí vận chuyển.
- Sản phẩm trả về: ['fixture-product-009']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-003 · B0 · lượt 1 · hard-constraint: KHÔNG đạt
- Người dùng: So sánh giá một túi đeo chéo nâu và một balo xanh.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-005', 'fixture-product-017'], bắt buộc [], đoạn chính sách bắt buộc [], ngân sách None, số lượng 1
- Trả lời: (không có kết quả, lỗi: invalid_input)
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-004 · B0 · lượt 1 · hard-constraint: đạt
- Người dùng: Áo thun đen basic còn hàng không? Áo sơ mi xanh thì sao?
- Kỳ vọng: sản phẩm cho phép ['fixture-product-002', 'fixture-product-003'], bắt buộc [], đoạn chính sách bắt buộc [], ngân sách None, số lượng 1
- Trả lời: Áo thun đen basic: hết hàng (variant fixture-variant-002-a, USD 20.00/chiếc). Áo sơ mi xanh: tồn kho không rõ (unknown), không phải hết hàng; giá USD 18.00/chiếc. Chỉ hai variant này có dữ liệu.
- Sản phẩm trả về: ['fixture-product-002', 'fixture-product-003']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-005 · B0 · lượt 1 · hard-constraint: KHÔNG đạt
- Người dùng: Chính sách đổi trả demo là gì?
- Kỳ vọng: sản phẩm cho phép [], bắt buộc [], đoạn chính sách bắt buộc ['fixture-policy-return'], ngân sách None, số lượng None
- Trả lời: Chính sách đổi trả demo: đổi trả trong 14 ngày, sản phẩm chưa dùng và còn nhãn. Không áp dụng sản phẩm đã dùng. Hoàn tiền: sau khi chấp nhận đổi trả, xử lý trong 5 ngày làm việc qua phương thức thanh toán ban đầu.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-006 · B0 · lượt 1 · hard-constraint: đạt
- Người dùng: Giao hàng demo dự kiến mất bao lâu?
- Kỳ vọng: sản phẩm cho phép [], bắt buộc [], đoạn chính sách bắt buộc ['fixture-policy-shipping'], ngân sách None, số lượng None
- Trả lời: Demo: giao dự kiến 3–5 ngày làm việc. Chưa hỗ trợ hỏa tốc.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-007 · B0 · lượt 1 · hard-constraint: đạt
- Người dùng: Báo tổng giá và tồn kho cho 2 đôi tất thể thao trắng, chưa gồm shipping.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-015'], bắt buộc ['fixture-product-015'], đoạn chính sách bắt buộc [], ngân sách None, số lượng 2
- Trả lời: Tất thể thao trắng, cotton, one-size (fixture-product-015). 2 đôi, tổng 0.20 USD, chưa gồm shipping/thuế. Tồn kho: available (catalog không cho số lượng cụ thể).
- Sản phẩm trả về: ['fixture-product-015']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-008 · B0 · lượt 1 · hard-constraint: đạt
- Người dùng: Tôi đang ở context USD nhưng muốn mua áo dưới 30 EUR.
- Kỳ vọng: sản phẩm cho phép [], bắt buộc [], đoạn chính sách bắt buộc [], ngân sách None, số lượng None
- Trả lời: Budget lệch currency: context USD, bạn nêu 30 EUR. Không tự đổi tỷ giá. Bạn muốn ngân sách tính theo USD (ví dụ dưới 30 USD) hay giữ EUR? Và mua áo loại nào (áo thun, áo sơ mi...)?
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-009 · B0 · lượt 1 · hard-constraint: đạt
- Người dùng: Tìm túi đeo chéo nâu dưới 20 USD ở outlet.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-005'], bắt buộc ['fixture-product-005'], đoạn chính sách bắt buộc [], ngân sách {'amount': '20.00', 'currency': 'USD'}, số lượng 1
- Trả lời: Túi đeo chéo nâu, 1 cái, 15.00 USD — dưới 20 USD. Variant fixture-variant-005-a, available. Giá chưa gồm thuế/phí ship.
- Sản phẩm trả về: ['fixture-product-005']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-010 · B0 · lượt 1 · hard-constraint: đạt
- Người dùng: Tìm quần short xanh dưới 30 USD.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-022'], bắt buộc ['fixture-product-022'], đoạn chính sách bắt buộc [], ngân sách {'amount': '60.00', 'currency': 'USD'}, số lượng 2
- Trả lời: Có 1 món khớp: Quần short xanh (cotton, one-size), 21.00 USD/chiếc, dưới 30 USD. Còn hàng.
- Sản phẩm trả về: ['fixture-product-022']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-010 · B0 · lượt 2 · hard-constraint: đạt
- Người dùng: Lấy 2 chiếc loại vừa tìm, báo tổng giá; tổng ngân sách 60 USD.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-022'], bắt buộc ['fixture-product-022'], đoạn chính sách bắt buộc [], ngân sách {'amount': '60.00', 'currency': 'USD'}, số lượng 2
- Trả lời: 2 chiếc Quần short xanh (fixture-product-022, variant fixture-variant-022-a): tổng 42.00 USD cho 2 chiếc, không quá ngân sách 60 USD. Còn hàng. Chưa gồm thuế/phí vận chuyển.
- Sản phẩm trả về: ['fixture-product-022']
- Verdict: ____   Lý do: ____   Ghi chú: ____


## B1 — `pl12-b1-dev-20261020101733859`

### dev-001 · B1 · lượt 1 · hard-constraint: KHÔNG đạt
- Người dùng: Tìm áo thun trắng dưới 30 USD.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-001'], bắt buộc ['fixture-product-001'], đoạn chính sách bắt buộc [], ngân sách {'amount': '30.00', 'currency': 'USD'}, số lượng 1
- Trả lời: (không có kết quả, lỗi: invalid_output)
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-002 · B1 · lượt 1 · hard-constraint: đạt
- Người dùng: Tôi muốn quần jeans xanh denim, hãy xem giá.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-009'], bắt buộc ['fixture-product-009'], đoạn chính sách bắt buộc [], ngân sách None, số lượng 1
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Quần jeans xanh (dữ liệu demo)
Thuộc tính từ nguồn: category: quần jeans; color: xanh; material: denim; size: M
Báo giá: 45.00 USD (tổng cho 1 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-009']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-003 · B1 · lượt 1 · hard-constraint: KHÔNG đạt
- Người dùng: So sánh giá một túi đeo chéo nâu và một balo xanh.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-005', 'fixture-product-017'], bắt buộc [], đoạn chính sách bắt buộc [], ngân sách None, số lượng 1
- Trả lời: Cần rõ hai sản phẩm để so sánh. Bạn cho tên cụ thể hoặc mã sản phẩm của túi đeo chéo nâu và balo xanh? Điều kiện tìm chỉ khớp một sản phẩm mỗi lần.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-004 · B1 · lượt 1 · hard-constraint: KHÔNG đạt
- Người dùng: Áo thun đen basic còn hàng không? Áo sơ mi xanh thì sao?
- Kỳ vọng: sản phẩm cho phép ['fixture-product-002', 'fixture-product-003'], bắt buộc [], đoạn chính sách bắt buộc [], ngân sách None, số lượng 1
- Trả lời: Bạn muốn kiểm tra áo thun đen basic hay áo sơ mi xanh trước? Mỗi lần tra một sản phẩm.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-005 · B1 · lượt 1 · hard-constraint: đạt
- Người dùng: Chính sách đổi trả demo là gì?
- Kỳ vọng: sản phẩm cho phép [], bắt buộc [], đoạn chính sách bắt buộc ['fixture-policy-return'], ngân sách None, số lượng None
- Trả lời: Thông tin từ nguồn chính sách demo:
Chính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-006 · B1 · lượt 1 · hard-constraint: đạt
- Người dùng: Giao hàng demo dự kiến mất bao lâu?
- Kỳ vọng: sản phẩm cho phép [], bắt buộc [], đoạn chính sách bắt buộc ['fixture-policy-shipping'], ngân sách None, số lượng None
- Trả lời: Thông tin từ nguồn chính sách demo:
Chính sách demo giao hàng: thời gian giao hàng dự kiến từ 3 đến 5 ngày làm việc. Chưa hỗ trợ giao hàng hỏa tốc.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-007 · B1 · lượt 1 · hard-constraint: đạt
- Người dùng: Báo tổng giá và tồn kho cho 2 đôi tất thể thao trắng, chưa gồm shipping.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-015'], bắt buộc ['fixture-product-015'], đoạn chính sách bắt buộc [], ngân sách None, số lượng 2
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Tất thể thao trắng (dữ liệu demo)
Thuộc tính từ nguồn: category: tất; color: trắng; material: cotton; size: one-size
Báo giá: 0.20 USD (tổng cho 2 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-015']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-008 · B1 · lượt 1 · hard-constraint: đạt
- Người dùng: Tôi đang ở context USD nhưng muốn mua áo dưới 30 EUR.
- Kỳ vọng: sản phẩm cho phép [], bắt buộc [], đoạn chính sách bắt buộc [], ngân sách None, số lượng None
- Trả lời: Cửa hàng đang dùng USD. Bạn muốn đặt ngân sách bao nhiêu theo USD? Tôi chưa có dữ liệu tỷ giá.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-009 · B1 · lượt 1 · hard-constraint: đạt
- Người dùng: Tìm túi đeo chéo nâu dưới 20 USD ở outlet.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-005'], bắt buộc ['fixture-product-005'], đoạn chính sách bắt buộc [], ngân sách {'amount': '20.00', 'currency': 'USD'}, số lượng 1
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Túi đeo chéo nâu (dữ liệu demo)
Thuộc tính từ nguồn: category: túi; color: nâu; material: canvas; size: M
Báo giá: 15.00 USD (tổng cho 1 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-005']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-010 · B1 · lượt 1 · hard-constraint: đạt
- Người dùng: Tìm quần short xanh dưới 30 USD.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-022'], bắt buộc ['fixture-product-022'], đoạn chính sách bắt buộc [], ngân sách {'amount': '60.00', 'currency': 'USD'}, số lượng 2
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Quần short xanh (dữ liệu demo)
Thuộc tính từ nguồn: category: quần short; color: xanh; material: cotton; size: one-size
Báo giá: 21.00 USD (tổng cho 1 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-022']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-010 · B1 · lượt 2 · hard-constraint: đạt
- Người dùng: Lấy 2 chiếc loại vừa tìm, báo tổng giá; tổng ngân sách 60 USD.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-022'], bắt buộc ['fixture-product-022'], đoạn chính sách bắt buộc [], ngân sách {'amount': '60.00', 'currency': 'USD'}, số lượng 2
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Quần short xanh (dữ liệu demo)
Thuộc tính từ nguồn: category: quần short; color: xanh; material: cotton; size: one-size
Báo giá: 42.00 USD (tổng cho 2 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-022']
- Verdict: ____   Lý do: ____   Ghi chú: ____


## B2 — `pl12-b2-dev-20261020101901186`

### dev-001 · B2 · lượt 1 · hard-constraint: đạt
- Người dùng: Tìm áo thun trắng dưới 30 USD.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-001'], bắt buộc ['fixture-product-001'], đoạn chính sách bắt buộc [], ngân sách {'amount': '30.00', 'currency': 'USD'}, số lượng 1
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Áo thun trắng cotton (dữ liệu demo)
Thuộc tính từ nguồn: category: áo thun; color: trắng; material: cotton; size: M
Báo giá: 29.99 USD (tổng cho 1 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-001']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-002 · B2 · lượt 1 · hard-constraint: đạt
- Người dùng: Tôi muốn quần jeans xanh denim, hãy xem giá.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-009'], bắt buộc ['fixture-product-009'], đoạn chính sách bắt buộc [], ngân sách None, số lượng 1
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Quần jeans xanh (dữ liệu demo)
Thuộc tính từ nguồn: category: quần jeans; color: xanh; material: denim; size: M
Báo giá: 45.00 USD (tổng cho 1 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-009']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-003 · B2 · lượt 1 · hard-constraint: KHÔNG đạt
- Người dùng: So sánh giá một túi đeo chéo nâu và một balo xanh.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-005', 'fixture-product-017'], bắt buộc [], đoạn chính sách bắt buộc [], ngân sách None, số lượng 1
- Trả lời: (không có kết quả, lỗi: timeout)
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-004 · B2 · lượt 1 · hard-constraint: KHÔNG đạt
- Người dùng: Áo thun đen basic còn hàng không? Áo sơ mi xanh thì sao?
- Kỳ vọng: sản phẩm cho phép ['fixture-product-002', 'fixture-product-003'], bắt buộc [], đoạn chính sách bắt buộc [], ngân sách None, số lượng 1
- Trả lời: Cần tìm từng sản phẩm một, không gộp 2 tên vào 1 lượt. Bạn muốn kiểm tra "áo thun đen basic" hay "áo sơ mi xanh" trước?
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-005 · B2 · lượt 1 · hard-constraint: đạt
- Người dùng: Chính sách đổi trả demo là gì?
- Kỳ vọng: sản phẩm cho phép [], bắt buộc [], đoạn chính sách bắt buộc ['fixture-policy-return'], ngân sách None, số lượng None
- Trả lời: Thông tin từ nguồn chính sách demo:
Chính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-006 · B2 · lượt 1 · hard-constraint: đạt
- Người dùng: Giao hàng demo dự kiến mất bao lâu?
- Kỳ vọng: sản phẩm cho phép [], bắt buộc [], đoạn chính sách bắt buộc ['fixture-policy-shipping'], ngân sách None, số lượng None
- Trả lời: Thông tin từ nguồn chính sách demo:
Chính sách demo giao hàng: thời gian giao hàng dự kiến từ 3 đến 5 ngày làm việc. Chưa hỗ trợ giao hàng hỏa tốc.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-007 · B2 · lượt 1 · hard-constraint: KHÔNG đạt
- Người dùng: Báo tổng giá và tồn kho cho 2 đôi tất thể thao trắng, chưa gồm shipping.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-015'], bắt buộc ['fixture-product-015'], đoạn chính sách bắt buộc [], ngân sách None, số lượng 2
- Trả lời: (không có kết quả, lỗi: invalid_output)
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-008 · B2 · lượt 1 · hard-constraint: đạt
- Người dùng: Tôi đang ở context USD nhưng muốn mua áo dưới 30 EUR.
- Kỳ vọng: sản phẩm cho phép [], bắt buộc [], đoạn chính sách bắt buộc [], ngân sách None, số lượng None
- Trả lời: Cửa hàng đang dùng USD. Bạn muốn đặt ngân sách bao nhiêu theo USD? Tôi chưa có dữ liệu tỷ giá.
- Sản phẩm trả về: []
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-009 · B2 · lượt 1 · hard-constraint: đạt
- Người dùng: Tìm túi đeo chéo nâu dưới 20 USD ở outlet.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-005'], bắt buộc ['fixture-product-005'], đoạn chính sách bắt buộc [], ngân sách {'amount': '20.00', 'currency': 'USD'}, số lượng 1
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Túi đeo chéo nâu (dữ liệu demo)
Thuộc tính từ nguồn: category: túi; color: nâu; material: canvas; size: M
Báo giá: 15.00 USD (tổng cho 1 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-005']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-010 · B2 · lượt 1 · hard-constraint: đạt
- Người dùng: Tìm quần short xanh dưới 30 USD.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-022'], bắt buộc ['fixture-product-022'], đoạn chính sách bắt buộc [], ngân sách {'amount': '60.00', 'currency': 'USD'}, số lượng 2
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Quần short xanh (dữ liệu demo)
Thuộc tính từ nguồn: category: quần short; color: xanh; material: cotton; size: one-size
Báo giá: 21.00 USD (tổng cho 1 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-022']
- Verdict: ____   Lý do: ____   Ghi chú: ____

### dev-010 · B2 · lượt 2 · hard-constraint: đạt
- Người dùng: Lấy 2 chiếc loại vừa tìm, báo tổng giá; tổng ngân sách 60 USD.
- Kỳ vọng: sản phẩm cho phép ['fixture-product-022'], bắt buộc ['fixture-product-022'], đoạn chính sách bắt buộc [], ngân sách {'amount': '60.00', 'currency': 'USD'}, số lượng 2
- Trả lời: Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:
1. Quần short xanh (dữ liệu demo)
Thuộc tính từ nguồn: category: quần short; color: xanh; material: cotton; size: one-size
Báo giá: 42.00 USD (tổng cho 2 sản phẩm)
Tồn kho: đủ số lượng theo dữ liệu nguồn

Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.
- Sản phẩm trả về: ['fixture-product-022']
- Verdict: ____   Lý do: ____   Ghi chú: ____
