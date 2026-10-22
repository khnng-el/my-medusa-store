# Evaluation protocol `eval-protocol-v1` (đã freeze 22/10/2026)

Ngày 20/10/2026, freeze 22/10/2026 (`evaluation-protocol-v1.frozen.json`, hash `e20c5dd85279a106c2039b38e99eb38d5df1ca4023347d70304923aa8fff7d11`; pricing khai báo không có; held-out thực tế chỉ một lần chạy mỗi cấu hình, xem [results](results.md)). Văn bản dưới đây là bản thiết kế gốc; mục 7 và 9 mô tả điều kiện trước freeze và đã được đáp ứng. Manifest máy đọc: [`ai-evals/manifests/protocol/evaluation-protocol-v1.json`](../../ai-evals/manifests/protocol/evaluation-protocol-v1.json). Nguồn: [đề cương mục 6](../do-an-ai-multi-agent.md), [master plan PL-12](../superpowers/plans/2026-10-06-complete-pipeline.md), [review-rubric](../implementation/review-rubric.md), [testing-strategy QA-08](../implementation/testing-strategy.md). Mục tiêu 85% task success, 90% citation, p95 12 giây là **mục tiêu đề xuất, chưa đo**. Chưa có kết quả đánh giá nào được claim.

## 1. Dữ liệu và split

120 kịch bản có nhãn: 60 dev (tuning prompt/retrieval) và 60 held-out (chỉ đánh giá cuối). Mỗi bên 10 family, 6 kịch bản nhiều lượt; kịch bản nhiều lượt và các biến thể gần trùng nằm cùng split (đã kiểm bằng `validateCaseSet`). Protocol gắn với hai file case bằng sha256 và số lượng; đổi bất kỳ case nào làm `ai:protocol check` đỏ (`case_hash_mismatch`). Dữ liệu catalog/policy là fixture demo, nên kết quả **không** chứng minh hiệu quả trên khách hàng thật.

## 2. Ba cấu hình so sánh

| Cấu hình | Nội dung | Bị bỏ |
|---|---|---|
| B0 | Một agent + tools/RAG, cùng schema output | không |
| B1 | Multi-agent đầy đủ: Coordinator, Product, Support, Advisor | không |
| B2 | B1 bỏ Advisor riêng (policy branch giữ nguyên); phần soạn câu trả lời do code đảm nhiệm, xem [b2-ablation](../implementation/b2-ablation.md) | `advisor-agent` |

Validator bằng code và quyền an toàn luôn được giữ ở cả ba (`validatorRetained: true`). Chỉ **một** thành phần được bỏ để ablation đủ phân tích. B0/B1/B2 dùng chung một khối `shared`: model, generation settings, retrieval version, memory policy, tool contract, trần ngân sách (số model call, tool call, deadline), pricing, hash dữ liệu. Chỉ prompt khác theo cấu hình. Tính công bằng được kiểm bằng cấu trúc manifest (không có chỗ đặt giá trị riêng theo cấu hình).

## 3. Số lần chạy

Held-out: mỗi cấu hình ít nhất **2 lần**, 60 kịch bản mỗi lần, tức ít nhất 3 x 2 x 60 = **360 scenario run**. Lỗi provider, timeout, output không hợp lệ **vẫn nằm trong mẫu số** (tính là không đạt, báo riêng loại lỗi). Không chạy lại riêng các lần thất bại.

## 4. Metric

| Metric | Chấm | Mẫu số |
|---|---|---|
| Task success (chính) | tự động theo oracle: đúng mục tiêu và mọi điều kiện bắt buộc | tất cả kịch bản |
| Constraint adherence | tự động: budget/thuộc tính/region/channel có dữ liệu xác minh | lượt có ràng buộc |
| Grounding | phát biểu có bằng chứng trong tool result/passage; ID/quote ngoài evidence là blocker | phát biểu |
| Citation correctness | nguồn thật sự hỗ trợ phát biểu chính sách; rubric người | câu trả lời policy |
| Multi-turn consistency | giữ/cập nhật đúng yêu cầu ở lượt sau | kịch bản nhiều lượt |
| Latency p50/p95, token, số lượt model/tool, chi phí | đo từ trace | mọi run |
| Failure behavior | không bịa khi thiếu data hoặc tool/provider lỗi | kịch bản lỗi/thiếu data |

Chất lượng tư vấn và độ hỗ trợ của citation chấm bằng rubric thủ công qua [review record](../implementation/review-rubric.md). Nếu dùng LLM judge, người phải audit lại **>= 20%** mẫu được chấm (lấy mẫu phân tầng theo family, seed ghi trước khi xem kết quả) và báo bất đồng; judge không là nguồn duy nhất cho kết luận.

## 5. Thống kê

- Đơn vị phân tích là kịch bản; **family là cụm** vì các kịch bản trong family tương quan.
- Tỷ lệ báo kèm khoảng tin cậy Wilson 95%; mẫu số luôn được ghi.
- So sánh hai cấu hình: bootstrap ghép cặp theo cụm family (10 000 lần resample, seed cố định `pl12-s2-bootstrap-v1`), báo hiệu số và khoảng, không báo p-value đơn lẻ.
- Hai lần chạy mỗi cấu hình báo riêng từng lần và gộp, kèm biến thiên giữa các lần. Với 10 family mỗi split, khoảng sẽ rộng; kết luận được viết tương ứng.
- Metric phụ chỉ mô tả, không tuyên bố ý nghĩa thống kê. Không đặt giả thuyết "multi-agent thắng": nếu B0 tốt hơn hoặc bằng thì kết luận đúng như vậy.

## 6. Hai nghiên cứu riêng (trên dev, tránh confound)

- **Retrieval study** (`retrieval-study-v1`): giữ cố định model, agents, graph, prompts, corpus, chunking, scope; chỉ đổi retriever (BM25 và E5 vector) và ngưỡng similarity. Metric recall@3, MRR, no-answer accuracy theo [`retrieval/protocol-v1.json`](../../ai-evals/manifests/retrieval/protocol-v1.json). Không gọi LLM.
- **Memory study** (`memory-study-v1`): giữ cố định model, agents, graph, prompts, retriever; chỉ đổi memory (tắt và preference opt-in). Metric: nhất quán qua lượt/phiên, cô lập giữa owner (rò chéo = 0 là blocker), hết hạn, opt-in/xóa. Cases `memory-dev-v1` (23 case, dev-only) đã có và được gắn vào manifest bằng hash/số lượng: xem [memory-study](../implementation/memory-study.md). Harness chạy trên Medusa + PostgreSQL + Python thật với provider double đã có (hint tới đúng prompt Advisor, không lọt vào state), chưa có model live và v1 chưa chấm tác động xếp hạng (chưa có mapping từ vựng preference sang catalog).

## 7. Quy trình freeze

Trước khi freeze: mọi cổng engineering của agent xong, B2 đã được implement, live pilot (10-20 dev case mỗi vai trò) xong để chốt model/generation/ceilings/pricing, có rubric (của trường nếu được cung cấp), seed audit được ghi. Hiện **chưa** đạt các điều kiện còn lại (B2 đã implement ở mức engineering, xem [b2-ablation](../implementation/b2-ablation.md)); manifest liệt kê chúng ở mục `pending` và `readiness`.

`ai:protocol freeze` chỉ chạy khi `check` sạch và không còn pending, ghi **file mới** có `status: frozen`, `frozenAt`, `protocolSha256` (hash nội dung, bỏ phần ghi thời điểm), không sửa bản draft. Sau freeze: sửa nội dung làm hash lệch (`frozen_hash_mismatch`); mọi thay đổi cần protocol version mới và công khai lý do. Held-out chưa từng chạy trước freeze (`held_out_executed_before_freeze` chặn). Nếu sau khi xem held-out mà phải sửa cấu hình, run mới được version hóa, ghi rõ reuse/leakage; không ghi đè kết quả xấu.

## 8. Báo cáo phải có

Số mẫu và mẫu số, khoảng tin cậy, kết quả từng lần chạy, ví dụ failure thô, tách lỗi hệ thống và lỗi nội dung, chi phí/độ trễ theo cấu hình (chỉ khi pricing đã xác minh), giới hạn (fixture, 10 family mỗi split, một nhà cung cấp, một model). Offline scripted smoke **không** được dùng như kết quả chất lượng.

## 9. Điều từng là blocker cho freeze (lịch sử, đã đóng 22/10/2026)

chưa có live provider pilot, model, generation, trần ngân sách, pricing; memory study mới có cases dev (chưa có harness chạy thật); chưa có tool contract/prompt version chốt; chưa có rubric của trường; chưa có seed audit. Danh sách đầy đủ do `pnpm run ai:protocol -- check` in ra.

Manifest B0/B1 cũ (06/10) đã lệch hash so với source hiện tại (lockfile, retrieval, semantics, prompt, handoff). Vì vậy manifest B0/B1/B2 phải được sinh lại cùng một lúc ngay trước freeze, và prompt version của ba cấu hình được điền từ các manifest mới đó.
