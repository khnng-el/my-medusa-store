# PY03-S1 — provider và Support BM25 Python

User đã yêu cầu tiếp tục PY03. Đợt này triển khai trực tiếp trong checkout hiện tại theo session11; giữ mọi thay đổi cũ, không commit/push/worktree/subagents. PY03-S2 E5/Qdrant vẫn là checkpoint kế tiếp, không bỏ scope.

## Luồng và quyết định

Medusa owner/session/sales → pin snapshot chính sách theo sales channel → lease → Python DeepSeek HTTP provider → Coordinator → Support/BM25 → callback knowledge_attest → Medusa đối chiếu generation/passage IDs và trả authoritative passages → Python structured grounding → Medusa kiểm tra citation và freshness → commit.

Provider endpoint cố định https://api.deepseek.com/chat/completions, model allowlist giữ candidate deepseek-flash/deepseek-v4-pro từ TS. JSON non-streaming; byte cap262144, UTF16 content16000/args12000, timeout≤20s, strict tool name/ID/JSON/finish reason/usage. Không SDK retries: shared RunContext quản lý4model/6tool/1retry/20s. Model candidate chưa được provider-live nghiệm thu. Tests chỉ inject HTTP transport; không có env tùy chọn arbitrary provider URL.

Policy registry server file UTF8≤2MB: version policy-snapshot-v1, scopes≤100; mỗi scope salesChannelId/locale vi/documents≤50. Document sourceId/documentId/version/text≤12000UTF16/demo. Scope không lấy từ model, chỉ Medusa sales đã xác thực. Chunk600Unicode codepoints, không overlap; passage ID hash(sourceId,documentId,chunkIndex), generation hash canonical ordered array scope/documents. Đây là snapshot wire v1 riêng, không giả định tương thích manifest E5/TS cũ. TS/Python golden hash phải khớp. Chưa có file thì bridge policy fail closed; không implicit fixtures.

So sánh ba phương án: chỉ tin citation schema không đủ authority; Medusa chạy retrieval lặp lại tạo hai executor; chọn Medusa chỉ kiểm tra snapshot/generation/IDs, Python là retrieval executor. Callback knowledge_attest tính đúng một tool trong6call ceiling, dùng cùng sequence/lease/session guards. Python gửi IDs/generation, không gửi source text/scope/path. Medusa lưu passages vào lease và trả nguồn đã đối chiếu. Final citation phải khớp passage đã attest, text đầy đủ phải xuất hiện trong reply; nguồn đổi trước commit bị từ chối. No-source cũng attest generation với IDs rỗng để đồng bộ sequence. Snapshot cùng scope phải tăng document version khi đổi nội dung giữa hai lượt trong cùng process; durability/version history chuyển PY03-S2/PY04.

Production factory dùng env đã inject vào process, không load .env. Cần token printableASCII32–512 khác nhau, fixed Medusa URL, provider key và policy file hợp lệ. Runtime theo request; HTTP clients đóng cuối lượt. Readiness báo config + Medusa health + snapshot đọc được; không gọi LLM probe và không tuyên bố xác thực API key/quota. Web vẫn TS. Runtime không checkpointer.

## Nghiệm thu

TDD provider malformed/truncation/tool allowlist/auth/rate-limit/network/deadline/shared retry; BM25 ranking số tay/negative/diacritics/immutability và fixtures parity; snapshot scope/version/hash/tampering/UTF16/file cap; real Medusa+PGtest+Uvicorn+HTTP provider double policy/combined commit/no-source/forged citation/stale snapshot. Không seed catalog dev, key/held-out/provider-live; DB test do runner tạo và cleanup. Mỗi task raw log/source hashes/progress, phân biệt offline/service/live/UI.
