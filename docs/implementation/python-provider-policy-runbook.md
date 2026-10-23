# PY03-S1 — provider, BM25 và policy authority

**13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](sessions/2026-10-13-20-pl08-s1.md) [UI evidence](../evidence/2026-10-13-PL-08-S1.md) [UI runbook](storefront-ai-ui-runbook.md).

**11/10/2026: PL06-S1 durable Medusa reservation đạt engineering cục bộ**; PY04-T3 preferences và native resume giữ nguyên. Memory/checkpoint mặc định `off`, BM25. Đợt tiếp **PL06-S2/P04-T2-S1 public Python turn API**, chưa đổi website; full native+vector+memory/UI/model-live/operations còn riêng. [Reservation runbook](python-turn-reservation-runbook.md), [session17](sessions/2026-10-11-17-pl06-s1.md), [evidence](../evidence/2026-10-11-PL-06-S1.md). Các giới hạn PY03-S1 bên dưới là snapshot lịch sử.

07/10/2026. [Design](../superpowers/specs/2026-10-07-py03-s1-provider-policy-design.md), [plan](../superpowers/plans/2026-10-07-py03-s1-provider-policy.md), [evidence](../evidence/2026-10-07-PY-03-S1.md), [đợt12/prompt S2](sessions/2026-10-07-12-py03-s1.md).

## Luồng đang có

Medusa đọc phiên/owner/sales → pin policy snapshot → cấp lease → Python Coordinator → Support BM25 hoặc Product+Support → knowledge_attest callback → Medusa trả passages từ snapshot đã pin → Python Support/Advisor structured grounding → Medusa kiểm tra citation/text/freshness → commit/replay.

Python là executor retrieval/model. Medusa không chạy BM25 lần hai: chỉ kiểm tra nguồn authoritative. Callback gửi generation/passages IDs, không source text/path/scope; dùng cùng token/sequence/lease và tính một tool call. No-source vẫn attest IDs rỗng. Policy-only thường3model/1tool; combined4model/3tool; no-source2model/1tool trong scripted harness. Ngân sách toàn lượt4model/6tool/1retry/20s; retry không thêm quyền hoặc budget.

## Cấu hình khi đến cổng provider-live

Chưa cài key hoặc token trong đợt này. Khi user cấu hình, inject process environment bằng launcher/server secret management; Python không tự load `.env`. Medusa framework có thể tự đọc `.env.test`/`.env` khi bootstrap, không tuyên bố chặn mọi automatic env read của framework. Không gửi key vào chat/browser.

| Biến server | Dùng ở đâu | Yêu cầu |
|---|---|---|
| AI_SERVICE_TOKEN | Medusa và Python | Printable ASCII32–512, dành cho internal chat |
| AI_MEDUSA_TOOL_TOKEN | Medusa và Python | Printable ASCII32–512, khác service token |
| AI_PYTHON_URL | Medusa | Fixed origin của Python, HTTP loopback hoặc HTTPS |
| AI_MEDUSA_TOOL_URL | Python | Fixed origin Medusa, không path/query/userinfo/fragment |
| AI_PROVIDER / AI_MODEL | Python | `deepseek` (deepseek-flash hoặc deepseek-v4-pro) hoặc `openai-compatible` (gateway, từ 23/10/2026; model thuộc danh sách đã duyệt: alitp-intl/deepseek-v4.1-flash, cx/gpt-6.1-sol, ag/gemini-3.8-flash-high) |
| AI_GATEWAY_BASE_URL / AI_GATEWAY_API_KEY | Python, chỉ khi `openai-compatible` | URL https tên miền DNS, đúng path `/v1`, không credential, port, query, IP hay localhost; không theo chuyển hướng. Key chỉ lấy từ biến môi trường của process, không đọc file |
| AI_GATEWAY_MAX_MODEL_CALLS / AI_GATEWAY_LEDGER | Python, chỉ khi `openai-compatible` | Trần bắt buộc và đường dẫn tuyệt đối tới sổ đếm; dùng **chung** sổ `ai-evals/budget/gateway-ledger.jsonl` với runner TypeScript để một trần áp cho mọi đường gọi. Mỗi lần thử ghi `{ts, model}` dưới khóa file độc quyền **trước** khi gọi; chạm trần thì dừng trước mạng (`budget_exceeded`) |
| DEEPSEEK_API_KEY | Python | Header-safe server credential; candidate còn live pilot pending |
| AI_POLICY_DOCUMENTS | Cả hai server | Absolute JSON file, cùng content/version/scopes; không `.env` hoặc symlink |

Provider chỉ gọi https://api.deepseek.com/chat/completions, stream=false/JSON, thinking disabled, max_tokens1536. Model choices giữ từ TS baseline, chưa được xác nhận qua model-live; không suy ra candidate còn hỗ trợ từ HTTP double. Redirect/proxy env/automatic retries tắt; response≤262144bytes, tools/JSON/usage/finish reason strict, truncation bị từ chối. Runtime quản lý timeout/retry chung; usage khi retry lỗi thiếu tokens giữ null, costUsd null.

`AI_POLICY_DOCUMENTS` cấu trúc như dưới. Đây là mẫu cấu hình không seed dữ liệu; channel phải lấy từ Medusa server context. Registry≤100scopes, documents≤50/scope, file≤2MB. Document IDs/source/version ASCII128, text≤12000UTF16, demo boolean. Registry rỗng/không có scope không tự nạp fixtures.

```json
{
  "version": "policy-snapshot-v1",
  "scopes": [{
    "salesChannelId": "sc_replace_with_authorized_channel",
    "locale": "vi",
    "documents": [{
      "sourceId": "demo_policy",
      "documentId": "returns",
      "version": "v1",
      "text": "Chính sách demo đổi trả: trong 14 ngày, giữ nhãn và hóa đơn.",
      "demo": true
    }]
  }]
}
```

Chunk600Unicode codepoints/no overlap; corpus≤500passages, kết quả≤8. NFKD/đ/stopwords/bigram gate/BM25k1=1.2,b=.75, tie passageId. Source text là data; safety/prompt-injection acceptance PL07 còn riêng. Python process từ chối reuse cùng document version với nội dung khác đã thấy; không có durable history qua restart. Đổi version khi đổi nguồn. Xóa document/scopes tạo snapshot mới; nguồn thay sau retrieval được freshness check trước commit. Đây chưa là Qdrant ingest/GC hoặc source-write/commit transaction xuyên service: vẫn có race sau lần kiểm tra cuối, cần lifecycle/writer coordination ở S2 và reliability.

Snapshot IDs `pypassage_…`/generation `pysnap_…` có canonical wire v1 riêng, không dùng tên manifest E5/TS cũ để khẳng định parity. TS/Python có golden và regression Unicode trim/source prefix sorting;36dev query rankings khớp lexical baseline. S2 phải chốt mapping/migration/version cho Qdrant/embedding và policy authority, không bỏ gate generation.

## Chạy và kiểm chứng

Từ apps/ai-service, chỉ chạy factory production sau khi server env được cấu hình:

```bash
rtk env UV_CACHE_DIR=/Users/ngockhanh/Documents/my-medusa-store/apps/ai-service/.cache/uv UV_PYTHON_INSTALL_DIR=/Users/ngockhanh/Documents/my-medusa-store/apps/ai-service/.cache/python uv run --frozen uvicorn medusa_ai.production:create_production_app --factory --host 127.0.0.1 --port 9100
```

`api:app` vẫn default unconfigured. Production không bật `/internal/v1/chat` fixture path, chỉ authenticated `/internal/v1/medusa-chat`. Health=process alive. Production ready kiểm tra config/snapshot/Medusa health; response ghi providerValidation=not_probed, không xác minh key/quota/quality hoặc toàn bộ Medusa tool permissions. Không model call trong ready. Sai token/config/path/provider → fail closed. Clients theo request, đóng cả trường hợp lease hết hạn khi factory vừa tạo hoặc graph lỗi; close lỗi trả safe upstream error. Không switch web hoặc chạy persistent service trong đợt S1.

Từ repo root:

```bash
rtk env UV_CACHE_DIR=/Users/ngockhanh/Documents/my-medusa-store/apps/ai-service/.cache/uv UV_PYTHON_INSTALL_DIR=/Users/ngockhanh/Documents/my-medusa-store/apps/ai-service/.cache/python uv run --directory apps/ai-service --frozen pytest -q
```

Từ apps/backend:

```bash
rtk env XDG_CONFIG_HOME=/private/tmp/medusa-ai-p04-cli corepack pnpm run ai:test:pipeline python-policy
```

Runner chỉ chọn suite allowlisted, preflight database test mới và dùng fixture qua Medusa workflows. Test server policy_test_server là loopback harness có HTTP double, không dùng như production. 8policy integration và10PY02 regression đạt;199Python/398TSunit, ruff/mypy/lint/types/wheel/sdist đạt. Source24Pythonfiles trong wheel khớp hash; uv/pnpm locks/package files không thay trong S1. Dev7catalogcounts0; tất cả owned test DB/templates và Uvicorn đã cleanup.

Đợt sau PY03-S2: Python E5/Qdrant lifecycle và service evidence, giữ BM25 default. Sau đủ PY03 mới PY04checkpoint/memory; live pilot10–20dev cases khi key có, rồi UI/E2E/fair evaluation/report theo gates.
