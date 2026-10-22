# Python AI service

Medusa/storefront vẫn TypeScript; chỉ AI runtime ở đây dùng Python. Follow root safety: không seed/reset dev DB, không đọc/print/commit actual .env, không held-out/provider-live nếu chưa thuộc batch. Giữ TypeScript source/evidence để parity đến khi switch được nghiệm thu.

Python3.12, uv và uv.lock; dùng `uv sync --frozen`/`uv run --frozen`, không pip install global hoặc hand-edit uv.lock. Python standard4-space indentation, snake_case files/functions, PascalCase models; wire JSON aliases camelCase tương thích TS. No emojis/comments chứa secret. Run ruff/pytest/mypy trước completion.

Một Coordinator. Credentials/dependencies/budget ở runtime context, không graph state/checkpoints/model prompts. Service internal auth fail-closed; Medusa authoritative identity/session/sales. Tools read-only async ports, không raw commerce SQL. Tests/scripted evidence không live model/service acceptance. Cache/venv ignored; thêm dependency chỉ app này.
