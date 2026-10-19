import time
import uuid
from collections.abc import Mapping
from typing import Annotated, Literal, Self, cast

from pydantic import ConfigDict, Field, model_validator

from .contracts import Amount, WireModel, unique
from .errors import AiError

RETENTION_MS = 30 * 86400000
Timestamp = Annotated[int, Field(gt=0, le=9007199254740991)]
Size = Literal["XS", "S", "M", "L", "XL", "XXL"]
Color = Literal["black", "white", "blue", "red", "green", "yellow", "pink", "purple", "brown", "gray", "beige"]
Category = Literal["shirt", "t-shirt", "trousers", "jeans", "dress", "skirt", "jacket", "shoes", "accessories"]


class MemoryModel(WireModel):
    model_config = ConfigDict(frozen=True)


class PreferenceBudget(MemoryModel):
    amount: Amount
    currency: Literal["VND", "USD", "EUR", "GBP"]

    @model_validator(mode="after")
    def positive(self) -> Self:
        if not any(digit in self.amount for digit in "123456789"):
            raise ValueError("Positive budget required")
        return self


class PreferenceValues(MemoryModel):
    sizes: Annotated[list[Size], Field(min_length=1, max_length=6)] | None = None
    colors: Annotated[list[Color], Field(min_length=1, max_length=6)] | None = None
    categories: Annotated[list[Category], Field(min_length=1, max_length=6)] | None = None
    budget: PreferenceBudget | None = None

    @model_validator(mode="after")
    def closed(self) -> Self:
        if any(getattr(self, key) is None for key in self.model_fields_set):
            raise ValueError("Preference fields cannot be null")
        for items in (self.sizes, self.colors, self.categories):
            if items is not None:
                unique(list(items))
        return self


class PreferenceProvenance(MemoryModel):
    source: Literal["customer-settings"]
    source_turn: None
    event_id: str
    consent_version: Literal["shopping-consent-v1"]
    consented_at: Timestamp
    recorded_at: Timestamp

    @model_validator(mode="after")
    def event(self) -> Self:
        if str(uuid.UUID(self.event_id)) != self.event_id:
            raise ValueError("Invalid event identity")
        return self


class MemorySnapshot(MemoryModel):
    subject: Annotated[str, Field(pattern=r"^aipref_[a-f0-9]{64}$")]
    revision: Annotated[int, Field(ge=0, le=2147483646)]
    enabled: bool
    expires_at: Timestamp | None
    preferences: PreferenceValues | None
    provenance: PreferenceProvenance | None

    @model_validator(mode="after")
    def lifecycle(self) -> Self:
        if self.enabled:
            if (self.preferences is None or self.provenance is None or self.expires_at is None or self.revision == 0
                    or not self.provenance.consented_at <= self.provenance.recorded_at < self.expires_at
                    or self.expires_at - self.provenance.recorded_at > RETENTION_MS):
                raise ValueError("Invalid memory lifecycle")
        elif self.preferences is not None or self.provenance is not None or self.expires_at is not None:
            raise ValueError("Disabled memory payload")
        return self


class MemoryEnvelope(MemoryModel):
    version: Literal["shopping-memory-v1"]
    snapshot: MemorySnapshot | None

    def assert_current(self, now: int | None = None) -> None:
        now = now if now is not None else int(time.time() * 1000)
        if self.snapshot and self.snapshot.enabled:
            assert self.snapshot.expires_at is not None and self.snapshot.provenance is not None
            if self.snapshot.expires_at <= now or self.snapshot.provenance.recorded_at > now + 1000:
                raise AiError("auth")

    def hint(self) -> dict[str, object] | None:
        self.assert_current()
        if not self.snapshot or not self.snapshot.enabled or self.snapshot.preferences is None:
            return None
        return self.snapshot.preferences.wire()


def memory_mode(env: Mapping[str, str]) -> Literal["off", "medusa"]:
    mode = env.get("AI_PYTHON_MEMORY_MODE", "off")
    if mode not in {"off", "medusa"}:
        raise AiError("configuration")
    return cast(Literal["off", "medusa"], mode)
