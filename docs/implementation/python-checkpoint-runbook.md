# Python checkpoint — PY04-T1/T2 và T3 context authority

**13/10/2026: P04-T3/PL08-S1 UI đạt scoped engineering.** Chat/preferences, current cards/sources, server-only credentials và sameID recovery; 454 TS/37 suites, 396 Python, 8 UI unit, 7 integration groups gồm browser10/10 và102 relevant regressions đạt; types/scoped lint/owned production build/audits đạt. Memory/checkpoint mặc định `off`, BM25; DB dev7catalog counts0, chưa chuyển website. Dừng checkpoint20 để review UI; kế **PL09-S1 observability**, user walkthrough/live/full combination/deployment còn riêng. [Session20/prompt PL09](sessions/2026-10-13-20-pl08-s1.md) [UI evidence](../evidence/2026-10-13-PL-08-S1.md) [UI runbook](storefront-ai-ui-runbook.md).

**11/10/2026: PL06-S1 durable Medusa reservation đạt engineering cục bộ**; PY04-T3 preferences và native resume giữ nguyên. Memory/checkpoint mặc định `off`, BM25. Đợt tiếp **PL06-S2/P04-T2-S1 public Python turn API**, chưa đổi website; full native+vector+memory/UI/model-live/operations còn riêng. [Reservation runbook](python-turn-reservation-runbook.md), [session17](sessions/2026-10-11-17-pl06-s1.md), [evidence](../evidence/2026-10-11-PL-06-S1.md). T1/T2/T3 commands/schema bên dưới giữ nguyên; S1 không sửa SQL001/002.

## Luồng đã kiểm chứng

Fixture server binding được ký → store mint thread/run UUID → reserve call atomic → save progress enum/CAS → process khác nhận proof mới → load latest checkpoint, cùng budget đã dùng → bắt buộc revalidation. Tests cũng thử fake owner/sales/revision/version, proof sửa/expired, counters vượt trần, writer đồng thời và delete/purge.

Medusa session/owner/sales/history/replay/commerce commit vẫn authoritative. T1 không thêm HTTP endpoint, không adapter cấp binding từ Medusa và không checkpointer vào LangGraph. Không lấy UUID/proof do model tự tạo. `AuthorityIssuer.issue` là internal capability của adapter server tương lai; signing key không truyền browser/model hoặc persisted.

## Files và API

| File / port | Trách nhiệm |
|---|---|
| `apps/ai-service/src/medusa_ai/checkpoints/contracts.py` | Frozen strict camelCase schema; chỉ nextStep/branch, capped limits/usage/views |
| `authority.py` | Proof HMAC≤20s, tamper/expiry binding, canonical fingerprints |
| `ports.py` | Storage interface; không giả là LangGraph BaseCheckpointSaver |
| `postgres.py` | Dedicated AI DB, transactions/row locks/revision guard/CAS, safe errors |
| `migrations/001_checkpoint.sql` | Own `ai_checkpoint` schema; threads/runs/checkpoints/tombstones + version1 |
| `scripts/checkpoint_integration.py` | Fresh owned DB, real restart/parallel workers/errors/cleanup; không pytest network guard exception |

`open_run(proof, intent, limits)` tự cấp IDs; same intent trả same active run và usage, changed input/revision/limits conflict. `reserve_call(..., kind)` increments ledger + revision trước dispatch. `save(..., progress)` không nhận counters hoặc graph state. `load_for_resume` chỉ latest, same owner/sales/config/prompt/runtime/session revision và chưa expired. `close_run` completed/failed dừng reserve/replay execution; Medusa giữ response replay.

Revision thread không giảm. CAS dùng revision của run, có thể tăng do reserve dù chưa save; checkpoint revision không nhất thiết liền nhau. Một active run/session; snapshots tối đa64/run. Không claim distributed provider exactly-once: reserve có thể mất budget khi crash trước call, hoặc upstream chạy mà chưa trả; vẫn không hoàn/reset ngân sách tùy tiện.

## Chạy kiểm chứng

Từ `apps/ai-service`, với uv/Python3.12.14 và PostgreSQL≥15 localhost5432, role OS hiện tại có quyền create database. Lệnh database chạy runner chỉ tạo namespace mới `medusa_ai_checkpoint_test_<14digits>_<8hex>`, verify role/absence/public schema trống, migrate own schema rồi dọn đúng DB đã tạo. Không Medusa migration/seed; không actual.env/key/provider/Qdrant/held-out.

```bash
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv sync --frozen --offline
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen --offline pytest -q
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen --offline ruff check src tests/test_checkpoints.py scripts/checkpoint_integration.py
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen --offline mypy
rtk env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen --offline python scripts/checkpoint_integration.py --evidence-dir /private/tmp/medusa-checkpoint-evidence-new
```

Dùng evidence directory mới mỗi đợt để giữ logs; report gồm safe metadata/tests/database/worker PIDs và cleanup, không raw scope/proof/key. Unit tests vẫn chặn mọi TCP/DNS. Psycopg/binary3.2.10 được uv khóa; constructor config explicit không đọc dotenv, chỉ nhận database `medusa_ai_checkpoint_*`; migrate phải gọi explicit. Test harness admin SQL không đặt trong Medusa backend. Production DB/role/SSL/pool/deployment chưa cấu hình ở T1.

Connection timeout3s, statement3s, lock1s. Authority kiểm tra lại bằng DB clock sau khi chờ row lock. DB errors trả `storage_unavailable`, schema/ledger hỏng `incompatible`, không raw DSN/SQL/payload.

## Retention và deletion

Checkpoint progress giữ tối đa24h hoặc session expiry, **resume vẫn chỉ trong deadline ban đầu≤20s**. Retention phục vụ lifecycle/audit, không là quyền pause dài hạn. Proof mới không tăng deadline hoặc ceilings4model/6tool/1retry. Purge payload giữ minimal ledger đến session expiry để request cũ không nhận budget mới. Session delete cascade và tombstone SHA256 session digest đến expiry, không raw owner/history/proof. Purge scheduler/backup physical retention thuộc deployment task sau.

Conversation memory Medusa7days/last12/max60turns; Python không lưu thêm transcript. Long-term preference mặc định guest off, authenticated customer opt-in/allowlist/source turn/version/≤30days, view/edit/delete/disable là T3. Shared facts/quotes/passages request-only phải revalidate; Qdrant là scoped knowledge index, không user memory hoặc giá/tồn kho.

## Cổng T2 tại cuối T1 (lịch sử)

T2 phải nối Medusa authoritative binding + delete path và LangGraph safe persistence/resume, ledger async trước call, runtime context mới và fresh tools/knowledge. Progress hiện chỉ là restart hint; không đủ tự phục hồi Coordinator plan/handoff đã mất. Chốt safe resume points và behavior khi thiếu remaining budget; replan/refetch cũng phải trừ ngân sách. Không mở thêm deadline/budget để làm test resume pass. Không attach store port trực tiếp như LangGraph saver khi chưa implement API/projection tương thích.

T1 đọc lại DB ở process mới chứng minh storage restart; chưa chứng minh interrupted graph được tiếp tục hoặc nhận đáp án đúng. UI/provider-live/opt-in memory quality/distributed leases vẫn có cổng riêng.

## Vận hành T2 hiện tại

[Spec T2](../superpowers/specs/2026-10-09-py04-t2-resume-design.md), [plan](../superpowers/plans/2026-10-09-py04-t2-resume.md), [evidence](../evidence/2026-10-09-PY-04-T2.md). T2 engineering đã nối **Medusa fresh session → signed execution envelope → fresh authenticated authority callback → own PostgreSQL/fenced run → safe native LangGraph → fresh tools/grounding → signed receipt → Medusa fresh commit/replay**. Một Coordinator +Product/Support/Advisor; BM25 và stateless vẫn mặc định. Không thay web executor.

Medusa tính owner pseudonym bằng HMAC(session ID), không dùng capability hash/customer PII. RequestKey là HMAC(session/requestId), inputDigest bao gồm normalized chat (bỏ traceId), policy generation và vector authority. Outer seal ràng buộc cả intent/lease/trace/proof để không thể sửa requestKey rồi nhận budget mới. Python xác minh body/scope/intent trước mở DB; callback dùng lease hiện tại đọc lại session/customer/channel/revision/sales/config/prompt/expiry/policy. Callback không là agent tool và không tăng sequence.

| File mới / thay đổi | Công việc |
|---|---|
| `checkpoints/wire.py`, TS `python-bridge/checkpoint.ts` | Strict transport, execution/deletion purposes và receipt HMAC; canonical Unicode tương thích |
| `fingerprint.py`, `config.py`, `cli.py` | Explicit mode/settings fingerprint/migration, default off, không dotenv |
| `migrations/002_native_execution.sql` | V1→V2 thêm started_at/fence/lease/native cursor; giữ SQL001 |
| `execution.py`, `saver.py`, `safe_graph.py` | Async durable reserve, heartbeat, native BaseCheckpointSaver[int], `ainvoke(None)` |
| `ai-python-authority.ts`, control route | Fresh authorization trước load/reserve/dispatch; lease sequence không đổi |
| `ai-session-delete.ts`, session DELETE/service transaction | Fresh capability/scope rồi khóa/xóa phiên; signed scoped Python cascade |
| `scripts/checkpoint_resume_integration.py`, `python-checkpoint.spec.ts` | Own DB migration/fencing và real Medusa/Python SIGKILL/restart tests |

### Cấu hình explicit, không tự bật web

`AI_PYTHON_CHECKPOINT_MODE=off|postgres` có mặc định `off`. Mode postgres cần:

| Biến process-env | Cách dùng |
|---|---|
| `AI_CHECKPOINT_AUTHORITY_KEY` | Credential thứ ba≥32ASCII, khác service/tool tokens; cả Medusa và Python |
| `AI_CHECKPOINT_RUNTIME_VERSION` | `py_rt_<64hex>` từ CLI của đúng code/runtime/settings; cả hai services |
| `AI_CHECKPOINT_DATABASE` | Own database `medusa_ai_checkpoint_*`; chỉ Python |
| `AI_CHECKPOINT_DB_USER/HOST/PORT/PASSWORD` | Role/connection đã verify, port mặc định5432; password không print/commit |

Thiết lập model/provider/retrieval mode/vector threshold **trước** khi tính fingerprint; fingerprint gồm packaged Python/JSON/SQL, Python/dependency versions và các semantic settings trên. Secret/token/key và đường dẫn policy không nằm trong fingerprint. Hash content của policy/index được bind riêng trong intent. Thay code/prompt/config/model/retrieval/runtime/scope/revision không silently resume. Default graph không có saver; explicit postgres mode không fallback khi thiếu config/DB/schema.

Từ `apps/ai-service`, với cache/runtime đã chuẩn bị:

```bash
rtk proxy env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen --offline python -m medusa_ai.checkpoints.cli fingerprint
rtk proxy env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen --offline python -m medusa_ai.checkpoints.cli migrate
```

Pin fingerprint vào environment của hai services, supply own DB đã tạo/verify và signing key; migration command cần mode postgres. Không dùng DSN commerce, không migrate/drop/seed dev. Production startup **không migrate**. `/readyz` và request mode on cùng kiểm tra schema2; `/healthz` chỉ process alive. Runtime tạo ports per-request và cleanup kể cả prepare thất bại.

### Resume, ngân sách và giới hạn

Saver chỉ lưu latest native root cursor v4, UUID native server-generated, UTC timestamp, fixed control channel versions và version/next_step/branch enum. Config có `__pregel_runtime` nên không serialize. Raw request/plan/conditions/handoff/answer/facts/quotes/passages không lưu. Native thread_id là run UUID server cấp; không endpoint chọn run/checkpoint/fork/history. Application checkpoint UUID khác native cursor UUID.

Model/tool/retry được reserve atomic trước dispatch, kể cả call chưa đến upstream khi crash. Cumulative caps4/6/1 và original deadline≤20s giữ qua restart, không refund/reset. Execution claim CAS/fence tăng đơn điệu; lease≤2s, renew mỗi0.5s. Worker stale không reserve/save/close sau takeover. Async heartbeat/client tasks được cleanup. Token usage của call bị crash ghi null. Receipt ký cumulative usage, attempt-start counters và core result digest; Medusa đối chiếu **cumulative toolCalls − attempt toolCalls = current lease.sequence**, rồi giữ mọi kiểm tra commerce/citation/freshness.

Policy cold resume chỉ khi branch đã validate, giữ conditions từ phiên hiện tại và dùng **full message≤500UTF16** làm query; không cắt qualifiers. Product/combined/clarify cần re-coordinate nếu mất plan, phải cùng branch; thiếu evidence/answer phải refetch/regenerate và charge. Recovery có thể từ chối khi thiếu budget. Không hứa mọi điểm crash đều phục hồi ra đáp án.

Provisional writes/error objects không persist; node chưa checkpoint có thể chạy lại và dùng remaining budget. Graph completed nhưng response chưa commit không reset: Medusa giữ committed replay, Python closed run refuse re-execute. Full two-phase/exactly-once result recovery và distributed Medusa quota/reservation vẫn PL06. TTL24h phục vụ cleanup; không là quyền pause20s lâu hơn.

### Xóa, expiry và kiểm chứng

`DELETE /store/ai/sessions/:id` dùng capability header + trusted customer/publishable channel. Workflow fresh-authorizes, module khóa row và xác thực lại rồi authoritative delete/revoke leases, sau đó gọi authenticated Python `/internal/v1/checkpoint-delete` bằng deletion-purpose seal. Python scoped cascade/tombstone. Nếu Python không sẵn sàng, API trả `checkpointCleanup=pending` trong khi phiên Medusa đã xóa; resume/commit bị deny. T2 chưa có durable cleanup outbox/automatic retry; payload còn lại chờ TTL/purge vận hành. Scheduler/backup retention/physical erasure thuộc deployment, không claim đã xóa backup.

Offline tests chặn TCP/DNS. Real owned DB runner và protected Medusa runner riêng:

```bash
# apps/ai-service
rtk proxy env UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen --offline pytest -q
rtk proxy env PYTHONPATH=tests UV_CACHE_DIR="$PWD/.cache/uv" UV_PYTHON_INSTALL_DIR="$PWD/.cache/python" uv run --frozen --offline python scripts/checkpoint_resume_integration.py --evidence-dir /private/tmp/medusa-checkpoint-resume-evidence-new
# apps/backend; evidence folder must already exist under this T2 ledger
rtk proxy env AI_PYTHON_TEST_EVIDENCE_DIR=/Users/ngockhanh/Documents/my-medusa-store/docs/evidence/logs/2026-10-09-py04-t2 corepack pnpm run ai:test:pipeline -- python-checkpoint
```

Service evidence gồm normal4branches/commit/replay; SIGKILL trước Support tool và sau tool charge; fresh ownership/channel/revision/expiry/delete/sales/prompt/policy/input/runtime/schema; concurrency/budget/receipt/freshness/deletion pending. Model dùng HTTP double loopback; chưa model-live, UI/E2E/deployment hoặc whole PY04 acceptance. T3 opt-in preferences là checkpoint tiếp, có prompt trong session15.

## PY04-T3 — memory authority cùng native resume

Snapshot có consent/revision/TTL do Medusa lấy theo chủ phiên. Memory mode nằm trong runtime fingerprint; khi on envelope bind vào inputDigest, requestKey namespace không đổi. Native execution authority và stateless memory callback kiểm tra current snapshot trước dispatch/reserve; module transaction khóa session và preference row trước commit. Withdraw/change/expiry khiến run cũ bị từ chối, không reset ngân sách. Advisor-only values không vào checkpoint/trace, guest snapshot null. Account preference delete khác conversation delete; deleted/cleanup-pending session không được resume.

13real memory service cases gồm hai SIGKILL paths và18API/lifecycle/race cases đạt với HTTP model double; 20nativeT2 và10PY02+8PY03-S1 regressions đạt. Source/wheel21storage+5native mỗi loại có matching runtime fingerprint; SQL001/002 không đổi. [T3 evidence](../evidence/2026-10-09-PY-04-T3.md). Full native+vector+memory/UI/model-live/ops chưa nghiệm thu; PL06-S1 xử lý durable Medusa reservation/quota/commit recovery, không hứa exactly-once upstream.
