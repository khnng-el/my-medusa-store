import re
from collections.abc import Mapping
from dataclasses import dataclass, field

from ..errors import AiError
from .fingerprint import runtime_fingerprint
from .postgres import CheckpointDatabase


@dataclass(frozen=True)
class CheckpointConfig:
    database: CheckpointDatabase
    key: bytes = field(repr=False)
    runtime_version: str

    @classmethod
    def load(cls, env: Mapping[str, str], service_token: str, tool_token: str) -> "CheckpointConfig | None":
        mode = env.get("AI_PYTHON_CHECKPOINT_MODE", "off")
        if mode == "off":
            return None
        key = env.get("AI_CHECKPOINT_AUTHORITY_KEY", "")
        runtime = env.get("AI_CHECKPOINT_RUNTIME_VERSION", "")
        try:
            if (mode != "postgres" or not re.fullmatch(r"[\x21-\x7e]{32,512}", key)
                    or key in {service_token, tool_token}
                    or not re.fullmatch(r"py_rt_[a-f0-9]{64}", runtime)
                    or runtime != runtime_fingerprint(env)):
                raise ValueError("Invalid configuration")
            database = CheckpointDatabase(env.get("AI_CHECKPOINT_DATABASE", ""),
                        env.get("AI_CHECKPOINT_DB_USER", ""), env.get("AI_CHECKPOINT_DB_HOST", "127.0.0.1"),
                        int(env.get("AI_CHECKPOINT_DB_PORT", "5432")), env.get("AI_CHECKPOINT_DB_PASSWORD", ""))
            return cls(database, key.encode(), runtime)
        except ValueError:
            raise AiError("configuration") from None
