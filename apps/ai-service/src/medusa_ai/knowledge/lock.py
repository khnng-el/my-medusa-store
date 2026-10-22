import hashlib
import json
import os
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from ..errors import AiError


@asynccontextmanager
async def writer_lock(key: str, root: Path) -> AsyncIterator[None]:
    """Same directory/owner format as Medusa withWriterLock; no stale-lock expiry."""
    acquired = False
    path = root / hashlib.sha256(key.encode()).hexdigest()
    owner = json.dumps({"token": str(uuid.uuid4()), "pid": os.getpid()}, separators=(",", ":"))
    try:
        if (not root.is_absolute() or not 1 <= len(key) <= 2000
                or any(p.is_symlink() for p in [root, *root.parents])):
            raise ValueError()
        root.mkdir(parents=True, exist_ok=True)
        path.mkdir()
        acquired = True
        with (path / "owner.json").open("x") as file:
            os.chmod(path / "owner.json", 0o600)
            file.write(owner)
    except Exception:
        # Never remove an existing lock or an ambiguously owned lock.
        raise AiError("configuration") from None
    try:
        yield
    finally:
        try:
            if acquired and (path / "owner.json").read_text() == owner:
                (path / "owner.json").unlink()
                path.rmdir()
            else:
                raise ValueError()
        except Exception:
            raise AiError("configuration") from None
