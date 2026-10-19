# PY03-S2 — E5/Qdrant Python

User09/10 yêu cầu tiếp tục plan; session12 đã chốt scope. Thực hiện inline trong dirty checkout, không commit/push/worktree/subagents. Không key/held-out/catalog seed/deploy/web switch. Chỉ AI Python; Medusa/Next.js TypeScript, một Coordinator +3specialists.

## Quyết định

Chọn giữ policy-snapshot-v1/pypassage IDs, tạo Python index protocol/collection riêng; tái dùng ONNX/tokenizer artifacts đã pin, không giả dùng embedding ID TS. Hai phương án khác: reuse collection TS làm lẫn runtime/model identity; xóa/tạo lại corpus bỏ nguồn lịch sử. Namespace mới tránh cả hai, giữ TS baseline.

E5small revision761b726… q8; runtime pinned onnxruntime1.23.2/tokenizers0.22.1/numpy2.3.4, Python3.12.14. Model ID ghi runtime/preprocessing riêng. Hash/size5files kiểm tra trước load; không download model ngầm, tokenize không truncation≤512, query:/passage: prefixes, masked mean pooling/L2,384finite/normalized. CPU inference serial/off event-loop, timeout không cấp budget mới; shared runtime load trong startup, readiness không model-provider call. Cache Python/uv đặt app .cache ignored, không /tmp runtime dễ mất.

Index protocol python-knowledge-v1: canonical gen hash([policyGeneration,modelId,384,documentRefTuples,passageTuples]), scope/channel/vi, count≤500, document refs≤50/full-content digests và immutable same-version history markers. Collection ai_py_knowledge_demo_* hoặc ai_py_knowledge_test_timestamp_random8, loopbackHTTP/pinnedQdrant1.16.3/owned marker. Dry-run không network/embed/write. Apply dưới cross-process shared directory lock: ensure owned collection → check retained document-version hashes → embed/validate batches → stage vector+payload → countverify → activate/reconcile manifest → retire old. Delete là activate empty snapshot; GC grace≥300000ms, chỉ retired generations khác active. Không xóa collection/userdata trong production code.

Cả Python writer và Medusa turn dùng cùng SHA256 lock key JSON[protocol,url,collection,channel,vi] và absolute shared lock root. Medusa giữ lock từ pin active manifest đến validated commit; Python bridge nhận metadata indexGeneration/policyGeneration/modelId ngoài chat/graph state và đọc dưới lock Medusa đang giữ. Standalone vector retrieval tự giữ lock. Crash lock fail closed, không auto-expire. Raw operator edits policyfile không dùng lock vẫn có race; chốt chỉ nguồn được xuất bản qua protocol là nguồn được hỗ trợ, freshness check file trước attest/commit vẫn giữ. Single-host/shared-volume guarantee; distributed leases/quota PL06 pending.

Vector hits phải đúng activegen/scope/pointID/source/version/text bằng lexical snapshot; callback attest yêu cầu indexGeneration khớp lease pin. Medusa kiểm tra active manifest độc lập trước callback/commit, không chạy retrieval lần hai. Explicit modes bm25/vector/vector-fallback, BM25default; fallback chỉ network/upstream/timeout khi active manifest trước/sau bằng pinned, toàn outage/corruption/config mismatch fail closed. No-source giữ nghĩa.

## Nghiệm thu và task boundaries

T1 embedding port/cache/inference → T2 ownedstore/ingest/history/GC/CLI → T3 runtime/authority/locking → T4 realE5/Qdrant lifecycle+restart/fault/Medusa policy+combined/regression/devbenchmark/docs. Unit/offline noTCPguard giữ; service runners dùng loopback unique DB/container/collection/storage có guards và cleanup. Model-live/held-out/UI không nằm trong engineering proof. Scope trong session12 đủ authorization cho các bước cần thiết này; chỉ hỏi nếu dataset/provider/UI gate cần lựa chọn thực sự.
