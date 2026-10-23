"""OpenAI-compatible gateway port, mirroring apps/backend/src/lib/ai/gateway-provider.ts.

Every setting is explicit server configuration. The base URL must be an https DNS name with the exact /v1 path, redirects
are refused, the model must be one of the approved ids, and every attempt is counted in a persistent ledger (shared with
the TypeScript runner) with a mandatory cap. The ledger stores a timestamp and a model id per attempt, never keys,
messages or responses.
"""

import fcntl
import ipaddress
import json
import os
import re
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit

import httpx

from .errors import AiError
from .provider import ChatCompletionsProvider, valid_key

GATEWAY_MODELS = frozenset({"alitp-intl/deepseek-v4.1-flash", "cx/gpt-6.1-sol", "ag/gemini-3.8-flash-high"})
HOST = re.compile(r"[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+")


def gateway_endpoint(base_url: str) -> str:
    try:
        url = urlsplit(base_url)
        port = url.port
    except ValueError:
        raise AiError("configuration") from None
    host = url.hostname or ""
    try:
        ipaddress.ip_address(host)
        literal_ip = True
    except ValueError:
        literal_ip = False
    if (url.scheme != "https" or url.username or url.password or port is not None or url.query or url.fragment
            or url.path not in {"/v1", "/v1/"} or not HOST.fullmatch(host) or literal_ip or host == "localhost"):
        raise AiError("configuration")
    return f"https://{host}/v1/chat/completions"


class GatewayLedger:
    """Append-only call counter; the cap is checked and the attempt recorded under an exclusive file lock."""

    def __init__(self, path: Path, cap: int) -> None:
        if not path.is_absolute() or cap < 1:
            raise AiError("configuration")
        self.path, self.cap = path, cap

    @staticmethod
    def _count(text: str) -> int:
        lines = [line for line in text.split("\n") if line.strip()]
        for line in lines:
            try:
                row = json.loads(line)
            except ValueError:
                raise AiError("configuration") from None
            if not isinstance(row, dict) or set(row) != {"ts", "model"} or not all(isinstance(v, str) for v in row.values()):
                raise AiError("configuration")
        return len(lines)

    def used(self) -> int:
        return self._count(self.path.read_text("utf-8")) if self.path.exists() else 0

    def reserve(self, model: str) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        fd = os.open(self.path, os.O_RDWR | os.O_CREAT | os.O_APPEND, 0o600)
        try:
            fcntl.flock(fd, fcntl.LOCK_EX)
            with os.fdopen(os.dup(fd), "r", encoding="utf-8") as handle:
                handle.seek(0)
                if self._count(handle.read()) >= self.cap:
                    raise AiError("budget_exceeded")
            ts = datetime.now(UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
            os.write(fd, (json.dumps({"ts": ts, "model": model}, separators=(",", ":")) + "\n").encode())
        finally:
            fcntl.flock(fd, fcntl.LOCK_UN)
            os.close(fd)


class GatewayProvider(ChatCompletionsProvider):
    """The requested id is reported as the model so traces stay inside the approved set (as a trace-safe id, since wire ids
    allow only letters, digits, "_" and "-"); the model the gateway says it served is kept separately (`reported_models`)
    so a substitution can be detected and disclosed. The ledger keeps the exact requested id."""

    reported = re.compile(r"[A-Za-z0-9][A-Za-z0-9._/:-]{0,127}")

    def __init__(self, api_key: str, base_url: str, model: str, ledger: GatewayLedger,
                 *, transport: httpx.AsyncBaseTransport | None = None) -> None:
        if model not in GATEWAY_MODELS or not valid_key(api_key):
            raise AiError("configuration")
        self.endpoint = gateway_endpoint(base_url)
        self.ledger = ledger
        self.reported_models: set[str] = set()
        super().__init__(api_key, model, transport=transport)

    def before_call(self) -> None:
        self.ledger.reserve(self.model)

    def served(self, model: str) -> None:
        self.reported_models.add(model)

    def reported_as(self, model: str) -> str:
        return re.sub(r"[^a-zA-Z0-9_-]", "_", self.model)
