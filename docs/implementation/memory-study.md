# Memory study: cases `memory-dev-v1` (PL12-S4)

Trạng thái 20/10/2026: 23 dev case, validator, mô hình tham chiếu, scorer và hai harness chạy trên Medusa + PostgreSQL test thật: một ở envelope trao cho Python, một qua **lượt Python thật tới prompt của Advisor** (provider double HTTP). Không live. Protocol: [evaluation-protocol](../report/evaluation-protocol.md). Dữ liệu: [`ai-evals/cases/memory-dev.jsonl`](../../ai-evals/cases/memory-dev.jsonl). Nguồn hành vi: [python-memory-runbook](python-memory-runbook.md).

## Câu hỏi nghiên cứu

Memory (sở thích mua sắm có đồng ý) có đúng vòng đời và có cô lập đúng chủ không, và có khiến kết quả vi phạm điều kiện hiện tại không? Giữ cố định model, agents, graph, prompts, retriever; chỉ đổi memory (tắt và opt-in). Study chạy trên cấu hình B1 vì chỉ Advisor dùng preference làm gợi ý xếp hạng; B2 không có Advisor nên không có chỗ dùng memory.

## Cấu trúc một case

`id` (`mem-dev-NNN`), `family` (`mem-*`), `split: dev`, `actors` (customer A/B hoặc guest G) và `steps`:

| Bước | Ý nghĩa |
|---|---|
| `set-preference` (`enable`/`replace`) | Khách lưu sở thích theo kênh bán, có `ttlDays` tùy chọn (mặc định 7) |
| `disable`, `delete` | Rút đồng ý hoặc xóa |
| `advance-time` | Tua thời gian theo ngày |
| `ask` | Hỏi lại một dev case có sẵn (`baseCaseId`); oracle là snapshot Advisor được phép thấy: `null` hoặc đúng giá trị đã lưu |

Câu hỏi và oracle sản phẩm của mỗi `ask` lấy từ **dev case có sẵn**, không đặt nhãn mới và không thể trùng held-out. 10 nhóm hành vi, mỗi nhóm >= 2 case: `mem-opt-in, mem-default-off, mem-withdraw, mem-delete, mem-expiry, mem-owner-isolation, mem-guest, mem-replace, mem-channel-scope, mem-re-enable`. Gồm biên hết hạn (hết hạn đúng tại hạn), ttl 30 ngày, replace thay toàn bộ giá trị và đặt lại hạn, cô lập giữa hai khách, giữa kênh bán, guest luôn null, bật lại sau hết hạn không hồi sinh giá trị cũ.

## Năm lớp kiểm chứng đã có

1. **Validator** (`pnpm run ai:memory-cases`): schema chặt, id không trùng, family không trùng held-out, base case phải là dev, bước hợp lệ (guest không đổi sở thích, replace cần opt-in đang hiệu lực, preferences không rỗng), đủ 10 nhóm.
2. **Mô hình tham chiếu** (`evaluation-memory/reference.ts`): oracle viết tay phải bằng kết quả mô phỏng, nếu không là `oracle_mismatch` (23/23 khớp).
3. **Replay qua logic thật**: `evaluation-memory-replay.unit.spec.ts` chạy từng case qua `changePreference`, `expirePreference`, `preferenceSnapshot` thật với CRUD trong bộ nhớ và đồng hồ giả; 23/23 khớp oracle, và một test cho thấy oracle sai thì replay lệch (không xanh giả).

4. **Stack thật** (`pnpm run ai:test:pipeline -- memory-cases`, suite `integration-tests/ai-pipeline/memory-cases.spec.ts`, có trong job DB của CI): ứng dụng Medusa thật + PostgreSQL test riêng. Sở thích ghi qua HTTP `/store/ai/preferences/:channel` với JWT của khách và publishable key theo kênh; thời gian trôi bằng cách dịch `Date.now` trong tiến trình; giá trị quan sát là snapshot mà `loadSessionMemory` (envelope mà một lượt trao cho Python) cho Advisor thấy; guest là session thật không có khách; mỗi lượt hỏi của khách còn được đối chiếu với `GET` của API. Kết quả: 23/23 case, 35/35 lượt hỏi khớp oracle, không rò chéo chủ/kênh/guest. Hai test chống xanh giả (oracle sai về biên hết hạn và rò chéo chủ) phải lệch.

5. **Lượt Python thật** (`pnpm run ai:test:pipeline -- memory-python`, suite `memory-python.spec.ts`, có trong job CI `db-python`; hoặc chạy cục bộ với `apps/ai-service/.venv`): mỗi lượt hỏi là một public turn đầy đủ (Medusa nạp memory, uvicorn thật nhận, provider double HTTP ghi lại giá trị sở thích thực sự có trong prompt của từng agent). Thời gian trôi bằng cách tua lùi mọi mốc thời gian đã lưu (Python dùng đồng hồ thật). Kết quả: 23/23 case, 35/35 lượt hỏi: Advisor nhận đúng giá trị oracle, **đúng một** lần gọi Advisor mỗi lượt, Coordinator/Product/Support không bao giờ nhận hint, không có định danh (`aipref_`, email, Bearer) trong prompt, và `nextState` (conditions và lịch sử) **giống hệt** lượt baseline không có memory. Một test chống xanh giả phải lệch.

## Scorer

`scoreMemoryObservation(expected, observed)` chấm một lượt hỏi: snapshot Advisor thấy phải bằng oracle; memory không được lọt vào `conditions` hay lịch sử; ràng buộc cứng của dev case nền vẫn đạt. Lỗi: `unexpected_memory`, `missing_memory`, `wrong_memory`, `memory_in_conditions`, `memory_in_history`, `hard_constraints_violated`. `unexpected_memory` hoặc `wrong_memory` của đúng chủ đang hỏi là rò rỉ chéo chủ/kênh/guest, **là blocker, không phải điểm chất lượng**.

## Giới hạn

- **Provider là double xác định**: nó bỏ qua hint nên chỉ chứng minh hint **tới đúng chỗ** và code Python **không trộn** sở thích vào conditions/lịch sử (so với baseline không memory). Nó không chứng minh một model thật không nhắc sở thích trong lời đáp hay không để chúng làm lệch điều kiện hiện tại; việc đó cần model live.
- **Chưa chấm tác động xếp hạng**: từ vựng preference (tiếng Anh: `white`, `t-shirt`...) chưa có mapping sang thuộc tính catalog (tiếng Việt: `trắng`, `áo thun`...). Runbook ghi mapping thuộc bước data sau. Vì vậy v1 chỉ chấm vòng đời, cô lập và không can thiệp điều kiện, **không** chấm việc preference có làm đổi thứ tự gợi ý.
- Thời gian trôi bằng dịch `Date.now` trong tiến trình (JWT dùng hạn 400 ngày để không hết hạn), không phải đồng hồ hệ thống; bảng chỉ lưu thời điểm do dịch vụ tính, nên kết quả tương đương cho logic hết hạn nhưng không kiểm cleanup job chạy theo lịch.
- 23 case, dev-only: phục vụ tuning và kiểm cơ chế, không đủ cho kết luận thống kê. Chưa có memory case held-out.
- Chỉ preference nhập qua cài đặt; hệ thống chưa tự trích sở thích từ hội thoại nên study không đo việc đó.
