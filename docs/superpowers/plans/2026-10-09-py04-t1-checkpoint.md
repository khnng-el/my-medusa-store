# PY04-T1 implementation plan

Theo [spec](../specs/2026-10-09-py04-t1-checkpoint-design.md), authority nội bộ và storage foundation; checkpoint trước T2. Evidence: `docs/evidence/logs/2026-10-09-py04-t1/`. Giữ dirty checkout, không worktree/subagents/commit/push/key/catalog/webswitch.

| Task | Dependency / files | Cách làm và kiểm chứng | DoD |
|---|---|---|---|
| T1.1 | session13; spec/plan; `checkpoints/contracts.py`, `authority.py`, `ports.py`, tests | Baseline hashes; tests RED → strict safe schema, signed server binding, expiry/tamper and capped run limits → GREEN | Không arbitrary state/identity self-authorize; documented memory/delete boundary |
| T1.2 | T1.1; `checkpoints/postgres.py`, `migrations/001_checkpoint.sql`, pyproject/uv.lock; integration script | DB runner RED → uv add pinned psycopg3 → explicit own schema/migrations/transactions, replay/CAS/ledger/latest/TTL/delete → GREEN trên fresh verified test DB | No writes Medusa/dev DB; same request never refreshed; owned cleanup |
| T1.3 | T1.2; integration script + regression/evidence | Real second-process restart, parallel open/reserve/save, expired authority/budget/checkpoint, purge/tombstone, corrupt/versioned payload/errors; all offline tests + TS units/static; offline wheel/sdist/hash/resource/7devtables audit | Fresh raw engineering evidence; no provider/data calls; safe persisted rows |
| T1.4 | T1.3; runbook/evidence/progress/ROADMAP/README/session14 | Explain từng task; task checklist against spec, local links/whitespace; next prompt PY04-T2 | T1 checkpoint only; remaining gates explicit |

Các lệnh trong runbook dùng `rtk`, `uv run --frozen`, Corepack pnpm@10.11.1. DB runner generate allowlisted fresh `medusa_ai_checkpoint_test_<14digits>_<8hex>`, verify absence/role/public schema before migration; chỉ runner sở hữu DB mới được cleanup trong finally. Không dùng `medusa db:migrate` hoặc seed.

TDD tests đặt trước implementation; offline network guard giữ nguyên. DB/service checks tách khỏi pytest offline và dùng loopback đã cho phép. Không chạy lại E5/Qdrant khi graph/retrieval source không đổi và Python regression đã đạt; nguồn/lock hashes phải chứng minh phần giữ nguyên. Bất kỳ thay đổi dependency làm regression lỗi đều sửa/kiểm chứng trước checkpoint.
