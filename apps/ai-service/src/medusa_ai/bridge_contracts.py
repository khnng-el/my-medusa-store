import time
from typing import Annotated, Literal, Self

from pydantic import Field, model_validator

from .checkpoints.wire import ExecutionEnvelope
from .contracts import ChatRequest, Id, WireModel
from .errors import AiError
from .memory import MemoryEnvelope


class Authority(WireModel):
    lease_id: Id
    issued_at: Annotated[int, Field(gt=0)]
    expires_at: Annotated[int, Field(gt=0)]

    @model_validator(mode="after")
    def bounded(self) -> Self:
        if not 0 < self.expires_at - self.issued_at <= 20000:
            raise ValueError("Invalid lease duration")
        return self

    def remaining_ms(self) -> int:
        now = int(time.time() * 1000)
        if self.issued_at > now + 1000 or self.expires_at <= now:
            raise AiError("auth")
        return min(20000, self.expires_at - now)


class BridgeRequest(WireModel):
    version: Literal["python-medusa-v1"]
    chat: ChatRequest
    authority: Authority
    vector_authority: "VectorAuthority | None" = None
    execution: ExecutionEnvelope | None = None
    memory: MemoryEnvelope | None = None


class VectorAuthority(WireModel):
    mode: Literal["vector", "vector-fallback"]
    index_generation: Annotated[str, Field(pattern=r"^pyidx_[a-f0-9]{64}$")]
    policy_generation: Annotated[str, Field(pattern=r"^pysnap_[a-f0-9]{64}$")]
    model_id: Id


BridgeRequest.model_rebuild()


class ReplayGuard:
    def __init__(self) -> None:
        self._claims: dict[str, int] = {}

    def claim(self, authority: Authority) -> None:
        authority.remaining_ms()
        now = int(time.time() * 1000)
        self._claims = {k: expiry for k, expiry in self._claims.items() if expiry > now}
        if authority.lease_id in self._claims:
            raise AiError("auth")
        if len(self._claims) >= 1000:
            raise AiError("budget_exceeded")
        self._claims[authority.lease_id] = authority.expires_at
