from typing import Annotated, Literal, Self

from pydantic import ConfigDict, Field, model_validator

from ..contracts import Branch, Id, WireModel

Digest = Annotated[str, Field(pattern=r"^[a-f0-9]{64}$")]
ServerId = Annotated[
    str, Field(pattern=r"^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$")
]
EpochMs = Annotated[int, Field(gt=0)]
CallKind = Literal["model", "tool", "retry"]
RunStatus = Literal["active", "completed", "failed"]
CheckpointCode = Literal[
    "unauthorized",
    "conflict",
    "expired",
    "budget_exceeded",
    "not_found",
    "closed",
    "deleted",
    "incompatible",
    "invalid_checkpoint",
    "storage_unavailable",
]


class CheckpointError(Exception):
    def __init__(self, code: CheckpointCode) -> None:
        self.code = code
        super().__init__(code)


class FrozenWire(WireModel):
    model_config = ConfigDict(frozen=True)


class ExecutionBinding(FrozenWire):
    """Only an authenticated server adapter may resolve and sign this binding."""

    session_id: Id
    owner_digest: Digest
    sales_digest: Digest
    session_revision: Annotated[int, Field(ge=0, le=60)]
    session_expires_at: EpochMs
    configuration_id: Literal["B0", "B1", "B2"]
    prompt_version: Id
    runtime_version: Id


class RunIntent(FrozenWire):
    request_key: Digest
    input_digest: Digest


class RunLimits(FrozenWire):
    model_calls: Annotated[int, Field(ge=1, le=4)] = 4
    tool_calls: Annotated[int, Field(ge=1, le=6)] = 6
    retries: Annotated[int, Field(ge=0, le=1)] = 1
    deadline_ms: Annotated[int, Field(ge=1, le=20000)] = 20000
    retention_ms: Annotated[int, Field(ge=1, le=86400000)] = 86400000


class BudgetUsage(FrozenWire):
    model_calls: Annotated[int, Field(ge=0, le=4)] = 0
    tool_calls: Annotated[int, Field(ge=0, le=6)] = 0
    retries: Annotated[int, Field(ge=0, le=1)] = 0


class CheckpointProgress(FrozenWire):
    version: Literal["checkpoint-progress-v1"]
    next_step: Literal[
        "coordinator",
        "retrieve_product",
        "retrieve_policy",
        "revalidate_advisor",
        "revalidate_finalize",
    ]
    branch: Branch | None = None

    @model_validator(mode="after")
    def safe_step(self) -> Self:
        allowed: dict[str, set[str | None]] = {
            "coordinator": {None},
            "retrieve_product": {"product", "combined"},
            "retrieve_policy": {"policy", "combined"},
            "revalidate_advisor": {"product", "combined"},
            "revalidate_finalize": {"product", "policy", "combined", "clarify"},
        }
        if self.branch not in allowed[self.next_step]:
            raise ValueError("Inconsistent checkpoint step")
        return self


class RunView(FrozenWire):
    thread_id: ServerId
    run_id: ServerId
    revision: Annotated[int, Field(ge=0)]
    status: RunStatus
    limits: RunLimits
    usage: BudgetUsage
    deadline_at: EpochMs
    checkpoint_expires_at: EpochMs
    latest_checkpoint_id: ServerId | None
    replayed: bool = False


class ResumeCheckpoint(FrozenWire):
    run: RunView
    checkpoint_id: ServerId
    checkpoint_revision: Annotated[int, Field(ge=1)]
    progress: CheckpointProgress
    requires_revalidation: Literal[True] = True


class ExecutionClaim(FrozenWire):
    run: RunView
    fence: Annotated[int, Field(ge=1)]
    started_at: EpochMs
    lease_until: EpochMs
