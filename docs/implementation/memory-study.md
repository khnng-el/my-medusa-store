# Memory study: cases `memory-dev-v1` (PL12-S4)

Trạng thái 20/10/2026: 23 dev case, validator, mô hình tham chiếu và scorer đã có test; **chưa có run nào trên hệ thống** (không live, không Medusa/Python chạy thật). Protocol: [evaluation-protocol](../report/evaluation-protocol.md). Dữ liệu: [`ai-evals/cases/memory-dev.jsonl`](../../ai-evals/cases/memory-dev.jsonl). Nguồn hành vi: [python-memory-runbook](python-memory-runbook.md).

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

## Ba lớp kiểm chứng đã có

1. **Validator** (`pnpm run ai:memory-cases`): schema chặt, id không trùng, family không trùng held-out, base case phải là dev, bước hợp lệ (guest không đổi sở thích, replace cần opt-in đang hiệu lực, preferences không rỗng), đủ 10 nhóm.
2. **Mô hình tham chiếu** (`evaluation-memory/reference.ts`): oracle viết tay phải bằng kết quả mô phỏng, nếu không là `oracle_mismatch` (23/23 khớp).
3. **Replay qua logic thật**: `evaluation-memory-replay.unit.spec.ts` chạy từng case qua `changePreference`, `expirePreference`, `preferenceSnapshot` thật với CRUD trong bộ nhớ và đồng hồ giả; 23/23 khớp oracle, và một test cho thấy oracle sai thì replay lệch (không xanh giả).

## Scorer

`scoreMemoryObservation(expected, observed)` chấm một lượt hỏi: snapshot Advisor thấy phải bằng oracle; memory không được lọt vào `conditions` hay lịch sử; ràng buộc cứng của dev case nền vẫn đạt. Lỗi: `unexpected_memory`, `missing_memory`, `wrong_memory`, `memory_in_conditions`, `memory_in_history`, `hard_constraints_violated`. `unexpected_memory` hoặc `wrong_memory` của đúng chủ đang hỏi là rò rỉ chéo chủ/kênh/guest, **là blocker, không phải điểm chất lượng**.

## Giới hạn

- **Chưa có harness chạy trên hệ thống thật**: cần một runner tạo khách, gọi API preferences, chạy lượt Python/Medusa và đọc snapshot Advisor nhận được rồi đưa vào scorer. Replay hiện tại kiểm business logic, không kiểm Postgres lock, HTTP, Python hay capability.
- **Chưa chấm tác động xếp hạng**: từ vựng preference (tiếng Anh: `white`, `t-shirt`...) chưa có mapping sang thuộc tính catalog (tiếng Việt: `trắng`, `áo thun`...). Runbook ghi mapping thuộc bước data sau. Vì vậy v1 chỉ chấm vòng đời, cô lập và không can thiệp điều kiện, **không** chấm việc preference có làm đổi thứ tự gợi ý.
- CRUD giả dùng gán nông; production tránh deep-merge của Medusa bằng cách thay JSON trước khi cập nhật, nên kết quả tương đương nhưng chưa được kiểm trên Postgres.
- 23 case, dev-only: phục vụ tuning và kiểm cơ chế, không đủ cho kết luận thống kê. Chưa có memory case held-out.
- Chỉ preference nhập qua cài đặt; hệ thống chưa tự trích sở thích từ hội thoại nên study không đo việc đó.
