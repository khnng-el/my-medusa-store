from typing import Annotated, Any, Literal, Self

from pydantic import Field, model_validator

from ..contracts import Id, PolicyPassage, WireModel
from ..grounding import parse
from ..policy_snapshot import PolicySnapshot, wire_hash

PROTOCOL = "python-knowledge-v1"


def identity(policy: str, model: str, documents: list[dict[str, Any]], passages: list[dict[str, Any]]) -> list[Any]:
    # Explicit tuples make the digest independent of JSON object's key order.
    return [policy, model, 384,
            [[d[k] for k in ["sourceId", "documentId", "version", "demo", "contentHash"]] for d in documents],
            [[p[k] for k in ["passageId", "sourceId", "version", "demo", "text"]] for p in passages]]


class DocumentRef(WireModel):
    source_id: Id
    document_id: Id
    version: Id
    demo: bool
    content_hash: Annotated[str, Field(pattern=r"^[a-f0-9]{64}$")]


class KnowledgeScope(WireModel):
    sales_channel_id: Id
    locale: Literal["vi"]


class Manifest(WireModel):
    protocol: Literal["python-knowledge-v1"]
    generation: Annotated[str, Field(pattern=r"^pyidx_[a-f0-9]{64}$")]
    policy_generation: Annotated[str, Field(pattern=r"^pysnap_[a-f0-9]{64}$")]
    scope: KnowledgeScope
    model_id: Id
    dimension: Literal[384]
    passage_count: Annotated[int, Field(ge=0, le=500)]
    documents: Annotated[list[DocumentRef], Field(max_length=50)]
    passages: Annotated[list[PolicyPassage], Field(max_length=500)]

    @model_validator(mode="after")
    def integrity(self) -> Self:
        digest = identity(self.policy_generation, self.model_id,
                          [d.wire() for d in self.documents], [p.wire() for p in self.passages])
        if (self.generation != "pyidx_" + wire_hash(digest)
                or self.passage_count != len(self.passages)
                or len({p.passage_id for p in self.passages}) != len(self.passages)
                or len({(d.source_id, d.document_id) for d in self.documents}) != len(self.documents)
                or any(not any((p.source_id, p.version, p.demo) == (d.source_id, d.version, d.demo)
                               for d in self.documents) for p in self.passages)):
            raise ValueError("Invalid manifest integrity")
        return self


def build_manifest(snapshot: PolicySnapshot, model_id: str) -> Manifest:
    digest = identity(snapshot.generation, model_id, snapshot.documents, snapshot.passages)
    return parse_manifest({"protocol": PROTOCOL, "generation": "pyidx_" + wire_hash(digest),
                           "policyGeneration": snapshot.generation, "scope": snapshot.scope,
                           "modelId": model_id, "dimension": 384,
                           "passageCount": len(snapshot.passages), "documents": snapshot.documents,
                           "passages": snapshot.passages})


def parse_manifest(value: Any) -> Manifest:
    return parse(Manifest, value, "invalid_response")


def point_id(value: Any) -> str:
    digest = wire_hash(value)[:32]
    return f"{digest[:8]}-{digest[8:12]}-{digest[12:16]}-{digest[16:20]}-{digest[20:]}"


def manifest_id(scope: dict[str, str]) -> str:
    return point_id([PROTOCOL, "manifest", scope["salesChannelId"], scope["locale"]])
