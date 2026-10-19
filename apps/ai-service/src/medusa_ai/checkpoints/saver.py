from collections.abc import Sequence
from typing import Any, cast

from langchain_core.runnables import RunnableConfig
from langgraph.checkpoint.base import (
    BaseCheckpointSaver,
    ChannelVersions,
    Checkpoint,
    CheckpointMetadata,
    CheckpointTuple,
)
from pydantic import ValidationError

from ..errors import AiError
from .contracts import CheckpointProgress
from .execution import NativeExecution
from .native import NativeSnapshot


class SafeNativeSaver(BaseCheckpointSaver[int]):
    """Latest root cursor only. RunnableConfig and provisional writes never enter storage."""
    def __init__(self, execution: NativeExecution) -> None:
        super().__init__()
        self.execution = execution

    def config(self, identifier: str | None = None) -> RunnableConfig:
        config: RunnableConfig = {"configurable": {"thread_id": self.execution.run.run_id, "checkpoint_ns": ""}}
        if identifier:
            config["configurable"]["checkpoint_id"] = identifier
        return config

    def check_config(self, config: RunnableConfig) -> None:
        supplied = config.get("configurable", {})
        if supplied.get("thread_id") != self.execution.run.run_id or supplied.get("checkpoint_ns", "") != "":
            raise AiError("auth")

    async def aget_tuple(self, config: RunnableConfig) -> CheckpointTuple | None:
        self.check_config(config)
        snapshot = await self.execution.load()
        if snapshot is None:
            return None
        selected = config.get("configurable", {}).get("checkpoint_id")
        if selected is not None and selected != snapshot.checkpoint.id:
            raise AiError("auth")
        return CheckpointTuple(config=self.config(snapshot.checkpoint.id),
            checkpoint=cast(Checkpoint, snapshot.checkpoint.model_dump()),
            metadata=cast(CheckpointMetadata, snapshot.metadata.model_dump()), pending_writes=[])

    async def aput(self, config: RunnableConfig, checkpoint: Checkpoint,
                   metadata: CheckpointMetadata, new_versions: ChannelVersions) -> RunnableConfig:
        self.check_config(config)
        try:
            snapshot = NativeSnapshot.model_validate({"checkpoint": checkpoint,
                "metadata": {"source": metadata["source"], "step": metadata["step"], "parents": metadata.get("parents", {})}})
            values = snapshot.checkpoint.channel_values
            progress = CheckpointProgress.model_validate({key: values[key] for key in ["version", "next_step", "branch"] if key in values}
                or {"version": "checkpoint-progress-v1", "next_step": "coordinator", "branch": None})
        except (ValidationError, KeyError, ValueError):
            raise AiError("configuration") from None
        await self.execution.save(snapshot, progress)
        return self.config(snapshot.checkpoint.id)

    async def aput_writes(self, config: RunnableConfig, writes: Sequence[tuple[str, Any]], task_id: str,
                         task_path: str = "") -> None:
        self.check_config(config)
        self.execution.check()
