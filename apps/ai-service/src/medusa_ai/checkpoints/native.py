import json
import uuid
from datetime import datetime, timedelta
from typing import Annotated, Any, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .contracts import CheckpointProgress

CHANNELS = {"version", "next_step", "branch", "__start__"} | {
    f"branch:to:{node}" for node in ["coordinator", "product", "support", "advisor", "finalize"]
}
NODES = {"__input__", "__start__", "__interrupt__", "coordinator", "product", "support", "advisor", "finalize"}
Version = Annotated[int, Field(ge=0, le=10000)]


class NativeModel(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, frozen=True, revalidate_instances="always")


class NativeCursor(NativeModel):
    v: Literal[4]
    id: str
    ts: str
    channel_values: dict[str, Any]
    channel_versions: dict[str, Version]
    versions_seen: dict[str, dict[str, Version]]
    updated_channels: list[str] | None

    @model_validator(mode="after")
    def safe(self) -> Self:
        if uuid.UUID(self.id).version != 6:
            raise ValueError("Invalid native identity")
        timestamp = datetime.fromisoformat(self.ts)
        if timestamp.utcoffset() != timedelta(0) or len(self.ts) > 40:
            raise ValueError("Invalid native time")
        names = set(self.channel_values) | set(self.channel_versions) | set(self.updated_channels or [])
        if not names <= CHANNELS or not set(self.versions_seen) <= NODES:
            raise ValueError("Unknown native channel")
        if any(not set(versions) <= CHANNELS for versions in self.versions_seen.values()):
            raise ValueError("Unknown version channel")
        for key, value in self.channel_values.items():
            if key == "__start__":
                if not isinstance(value, dict) or not set(value) <= {"version", "next_step", "branch"}:
                    raise ValueError("Unsafe start")
                CheckpointProgress.model_validate(value)
            elif key.startswith("branch:to:") and value is not None:
                raise ValueError("Unsafe control channel")
        safe_values = {key: value for key, value in self.channel_values.items()
                       if key in {"version", "next_step", "branch"}}
        if safe_values:
            CheckpointProgress.model_validate(safe_values)
        if len(json.dumps(self.model_dump())) > 8192:
            raise ValueError("Oversized native cursor")
        return self


class NativeMetadata(NativeModel):
    source: Literal["input", "loop"]
    step: Annotated[int, Field(ge=-1, le=32)]
    parents: dict[str, str]

    @model_validator(mode="after")
    def root_only(self) -> Self:
        if self.parents:
            raise ValueError("Native forks not supported")
        return self


class NativeSnapshot(NativeModel):
    checkpoint: NativeCursor
    metadata: NativeMetadata
