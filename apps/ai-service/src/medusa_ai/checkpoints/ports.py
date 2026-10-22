from typing import Literal, Protocol

from .authority import AuthorityProof
from .contracts import (
    CallKind,
    CheckpointProgress,
    ResumeCheckpoint,
    RunIntent,
    RunLimits,
    RunView,
)


class CheckpointStore(Protocol):
    async def open_run(
        self,
        proof: AuthorityProof,
        intent: RunIntent,
        limits: RunLimits | None = None,
    ) -> RunView: ...

    async def reserve_call(
        self,
        proof: AuthorityProof,
        run_id: str,
        expected_revision: int,
        kind: CallKind,
    ) -> RunView: ...

    async def save(
        self,
        proof: AuthorityProof,
        run_id: str,
        expected_revision: int,
        progress: CheckpointProgress,
    ) -> ResumeCheckpoint: ...

    async def load_for_resume(self, proof: AuthorityProof, run_id: str) -> ResumeCheckpoint: ...

    async def close_run(
        self,
        proof: AuthorityProof,
        run_id: str,
        expected_revision: int,
        status: Literal["completed", "failed"],
    ) -> RunView: ...

    async def delete_session(self, proof: AuthorityProof) -> None: ...

    async def purge_expired(self) -> int: ...
