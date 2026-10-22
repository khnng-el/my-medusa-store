# PY03-S2 — Python E5/Qdrant

09/10/2026. [Design](../superpowers/specs/2026-10-09-py03-s2-vector-design.md), [plan](../superpowers/plans/2026-10-09-py03-s2-vector.md), [evidence](../evidence/2026-10-09-PY-03-S2.md), [session13/prompt PY04](sessions/2026-10-09-13-py03-s2.md).

Medusa owner/session/sales → giữ scope lock → pin policy + active vector manifest → lease có vectorAuthority → Python Coordinator/Support → E5/Qdrant → knowledge_attest → Medusa kiểm tra nguồn/index → Python grounding → Medusa kiểm tra freshness/result → commit → nhả lock.

Một Coordinator + Product/Support/Advisor. Model/tool budget giữ 4/6/1retry/20s. Retrieval và attest dùng một knowledge tool; Qdrant HTTP requests không phải thêm LLM tools. Web vẫn TS, BM25 mặc định. Đây là engineering single-host; LLM-live/UI/deployment chưa nghiệm thu.

## Embedding và index

E5small ONNX q8 revision `761b726dd34fb83930e26aab4e9ac3899aa1fa78`, 384 chiều, CPU. Python pin onnxruntime1.23.2/tokenizers0.22.1/numpy2.3.4; model identity riêng với TS. SHA256/size của cả 5 files kiểm tra trước load. Không tải model ngầm; cache phải absolute, không symlink. Prefix `query: `/`passage: `; không truncation, tối đa512tokens kể cả special tokens; masked mean/L2, reject wrong dimension/nonfinite/zero norm. Một executor serial chạy ngoài event loop; cancellation không giải phóng session còn đang inference; shutdown chờ worker. Factory load shared E5 trong lifespan, provider/tools vẫn request-bound.

Giữ `policy-snapshot-v1`, `pysnap_…`, `pypassage_…` của S1. Registry≤2MB/100scopes, ≤50documents/500passages mỗi scope, chunk600codepoints. Manifest `python-knowledge-v1` chứa scope, policyGeneration, modelId, dimension384, passageCount, document refs/fulltext hashes và exact passages. Generation `pyidx_` là hash compact JSON của:

```text
[policyGeneration, modelId, 384,
 [[sourceId, documentId, version, demo, contentHash], ...],
 [[passageId, sourceId, version, demo, text], ...]]
```

Tuple encoding tránh phụ thuộc thứ tự key JSON giữa Python/TS. Mỗi passage point ID là UUID từ hash `[indexGeneration, passageId]`. Python namespace `ai_py_knowledge_demo_<name>` / `ai_py_knowledge_test_<timestamp14>_<hex8>`; không sửa TS collections. Qdrant loopback HTTP + version1.16.3 + owner marker + Cosine384 trước sử dụng. Runtime không xóa collection.

## Vòng đời và authority

Ingest preview không HTTP/load model/embed/write. Apply giữ shared directory lock → ensure owned collection → đọc lịch sử version → ghi history markers bền → embed/stage batches8 → verify count → activate/reconcile timeout → verify active → retire old. Không activate nếu stage/count lỗi. History markers theo scope/source/document/version/fulltext hash/demo, không GC/xóa khi delete document. Reuse version với nội dung/provenance khác bị từ chối kể cả restart. Xóa documents bằng publish snapshot rỗng với scope được giữ, rồi apply; không drop collection.

GC có grace≥300000ms, chỉ xóa retired passages khác active; giữ manifest/history/owner. Không tự GC staged orphan chưa retire; lỗi giữa stage/activation có thể để lại điểm chưa active, cần recovery/operator inspection trong reliability phase. Activation ambiguity đối chiếu manifest thật thay vì blind retry; không rollback active mới khi retirement lỗi. Source file phải phản ánh snapshot muốn publish; không đổi nội dung dưới cùng version.

Lock key compact JSON `["python-knowledge-v1", fixedLoopbackURL, collection, salesChannelId, "vi"]`, SHA256 directory trong `AI_PYTHON_KNOWLEDGE_LOCK_ROOT`. Python writer và Medusa turn phải dùng cùng **absolute shared directory/volume**. Medusa giữ lock từ pin đến commit; Python bridge không lấy lại lock đó. Standalone retrieval tự lấy lock. Contention/crash lock fail closed; không tự expire/remove lock của tiến trình khác. Single host/shared volume; distributed replicas/quota/lease routing còn PL06.

`vectorAuthority` thuộc server envelope ngoài chat/state/prompts, chứa mode/indexGeneration/policyGeneration/modelId; không cho model/caller chọn URL, collection hoặc scope. Python yêu cầu metadata đúng cấu hình, source snapshot và active manifest. Medusa kiểm tra độc lập version/dimension/owner/manifest trước run, trước attest và trước commit; callback phải gửi indexGeneration khớp lease. Citation phải bằng source/version/full passage text đã pin. Raw manual source/Qdrant writes không dùng lock có thể còn race sau check cuối; publish qua managed protocol là ranh giới được hỗ trợ, chưa là transaction phân tán.

`vector-fallback` chỉ chuyển BM25 khi query lỗi network/upstream/timeout **và active manifest đọc thành công trước/sau, đúng pin**. Corruption/config mismatch/total Qdrant outage không trả cache cũ. Các kết quả vector còn đối chiếu point ID/scope/generation/score và exact authoritative passage.

## Cấu hình và lệnh

Chỉ inject process env khi đến cổng sử dụng; chưa cài actual `.env`/key. Python không tự load env file; Medusa framework có thể tự load `.env.test`/`.env` trong bootstrap.

| Biến | Server | Giá trị/ý nghĩa |
|---|---|---|
| AI_PYTHON_RETRIEVAL_MODE | Cả hai | bm25 mặc định; vector hoặc vector-fallback phải khớp |
| AI_PYTHON_QDRANT_URL | Cả hai | HTTP127.0.0.1/localhost, port≥1024, fixed origin |
| AI_PYTHON_QDRANT_COLLECTION | Cả hai | Python owned namespace |
| AI_PYTHON_KNOWLEDGE_LOCK_ROOT | Cả hai + CLI | Cùng absolute shared path |
| AI_PYTHON_E5_CACHE | Python + CLI | Absolute folder của 5 artifact files đã pin |
| AI_PYTHON_VECTOR_THRESHOLD | Python | Finite0–1, mặc định0.86; 0.84 là dev candidate chưa switch |
| AI_POLICY_DOCUMENTS | Cả hai | Cùng registry/source content; auth/provider biến theo S1 runbook |

Từ `apps/ai-service`, preview chỉ đọc policy file do operator chọn, channel phải lấy từ Medusa:

```bash
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen python -m medusa_ai.knowledge.cli ingest --policy /absolute/policies.json --channel sc_authorized
```

Thêm `--apply` sau khi kiểm tra preview và env cho owned collection/model/lock root. `gc --policy ... --channel ...` chỉ đọc/check eligible; `--apply` mới xóa retired points. Không chạy CLI này để seed catalog. Production entrypoint vẫn `medusa_ai.production:create_production_app --factory`; vector `/readyz` thêm vectorRuntime/active manifests, providerValidation vẫn not_probed. Health không thay readiness.

Test offline (chặn TCP/DNS) và static từ app:

```bash
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen pytest -q
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen ruff check .
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen mypy
```

`scripts/knowledge_integration.py` dùng Docker image pinned digest, label riêng, unique namespace/bind storage/fixed owned loopback port, inspect image/ID/label trước restart/stop/rm. Script yêu cầu evidence directory mới dưới repo docs/evidence/logs; nó chạy E5 thật, Qdrant lifecycle/dev benchmark rồi guarded `ai:test:pipeline python-policy` với PGtest mới và HTTP provider double. Script chỉ dùng trong repo có backend/model artifacts/PostgreSQL/Docker; không phải production launcher. Evidence có cả failure và final logs. Medusa test-utils có teardown connection warnings; tests exit0 và audit DB/PID/container độc lập đã đạt.

## Đề xuất retrieval

36 dev queries, cùng10documents/chunks, 24positive/12negative, k=3. BM25 Recall@3=0.7917/MRR=0.7708; E5 threshold0.84 Recall=0.8958/MRR=0.9167; cả hai no-answer12/12. Threshold0.82 trả sai1negative; 0.86 Recall0.75. Dùng0.84 làm **ứng viên dev**, giữ BM25 mặc định đến review các lỗi/multi-source/held-out phù hợp gates. Không dùng kết quả TS48queries để thay Python proof; không gọi36queries này là test held-out hoặc chất lượng câu trả lời LLM. Timing là một raw top3 request có embedding; sweeps replay chung timings, chưa stress/production latency.

Tiếp theo PY04 checkpoint/memory: tách execution persistence với Medusa session, ownership/TTL/delete/restart/quota/secret exclusion; rồi reliability/API/UI/security/monitoring/Compose/CI và fair evaluation/report.

Medusa agentic skills/MCP chưa có trong session này; code dùng framework patterns đã kiểm chứng local. Khi mở rộng Medusa APIs, bổ sung official skills/MCP giúp đối chiếu tài liệu chính thức: marketplace `medusajs/medusa-agent-skills`, plugin `medusa-dev@medusa`, docs MCP `https://docs.medusajs.com/mcp`. Đây là công cụ hỗ trợ phát triển tùy chọn, không là dependency runtime của AI.
