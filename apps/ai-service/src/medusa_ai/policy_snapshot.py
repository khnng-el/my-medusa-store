"""Scoped lexical snapshots shared with the Medusa authority boundary."""

import copy
import hashlib
import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Annotated, Any, Literal

from pydantic import Field, model_validator

from .contracts import Id, WireModel, utf16_length
from .errors import AiError
from .grounding import parse
from .retrieval import validate_corpus
from .runtime import parse_json

JS_WHITESPACE = "\u0009\u000a\u000b\u000c\u000d\u0020\u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"

class Document(WireModel):
    source_id: Id
    document_id: Id
    version: Id
    text: str
    demo: bool

    @model_validator(mode="after")
    def bounds(self) -> "Document":
        self.text = self.text.strip(JS_WHITESPACE)
        self.text.encode("utf-8")
        if not 1 <= utf16_length(self.text) <= 12000:
            raise ValueError("Invalid document text")
        return self


class Scope(WireModel):
    sales_channel_id: Id
    locale: Literal["vi"]
    documents: Annotated[list[Document], Field(max_length=50)]


class Registry(WireModel):
    version: Literal["policy-snapshot-v1"]
    scopes: Annotated[list[Scope], Field(max_length=100)]


def wire_hash(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()


@dataclass(frozen=True)
class PolicySnapshot:
    generation: str
    scope: dict[str, str]
    passages: list[dict[str, Any]]
    documents: list[dict[str, Any]] = field(default_factory=list)


class PolicyRegistry:
    def __init__(self, data: Any) -> None:
        self._path: Path | None = None
        self._versions: dict[tuple[str, str, str, str], str] = {}
        self._snapshots: dict[str, PolicySnapshot] = {}
        self._load(data)

    def _load(self, data: Any) -> None:
        registry = parse(Registry, data, "invalid_input")
        snapshots: dict[str, PolicySnapshot] = {}
        versions = dict(self._versions)
        for scope in registry.scopes:
            if scope.sales_channel_id in snapshots:
                raise AiError("invalid_input")
            docs = sorted(scope.documents, key=lambda d: (d.source_id, d.document_id))
            if len({(d.source_id, d.document_id) for d in docs}) != len(docs):
                raise AiError("invalid_input")
            identity = []
            passages = []
            for doc in docs:
                key = (scope.sales_channel_id, doc.source_id, doc.document_id, doc.version)
                digest = wire_hash([doc.demo, doc.text])
                if key in versions and versions[key] != digest:
                    raise AiError("invalid_input")
                versions[key] = digest
                identity.append([doc.source_id, doc.document_id, doc.version, doc.demo, doc.text])
                for start in range(0, len(doc.text), 600):
                    text = doc.text[start:start + 600].strip(JS_WHITESPACE)
                    if text:
                        passages.append({
                            "sourceId": doc.source_id, "version": doc.version, "demo": doc.demo,
                            "passageId": "pypassage_" + wire_hash([doc.source_id, doc.document_id, start // 600])[:32],
                            "text": text,
                        })
            if len(passages) > 500:
                raise AiError("invalid_input")
            validate_corpus(passages)
            snapshots[scope.sales_channel_id] = PolicySnapshot(
                "pysnap_" + wire_hash([scope.sales_channel_id, "vi", identity]),
                {"salesChannelId": scope.sales_channel_id, "locale": "vi"}, passages,
                [{"sourceId": d.source_id, "documentId": d.document_id, "version": d.version,
                  "demo": d.demo, "contentHash": wire_hash(d.text)} for d in docs],
            )
        self._snapshots, self._versions = snapshots, versions

    @staticmethod
    def _read(path: Path) -> Any:
        try:
            if (not path.is_absolute() or any(part.startswith(".env") for part in path.parts)
                    or path.is_symlink() or not path.is_file() or path.stat().st_size > 2000000):
                raise ValueError("Unsafe policy file")
            with path.open("rb") as file:
                body = file.read(2000001)
            if len(body) > 2000000:
                raise ValueError("Policy file too large")
            return parse_json(body.decode("utf-8"), 2000000)
        except Exception:
            raise AiError("configuration") from None

    @classmethod
    def from_file(cls, path: Path) -> "PolicyRegistry":
        try:
            registry = cls(cls._read(path))
            registry._path = path
            return registry
        except AiError:
            raise AiError("configuration") from None

    def refresh(self) -> None:
        if self._path is not None:
            self._load(self._read(self._path))

    def snapshot(self, channel: str) -> PolicySnapshot:
        snapshot = self._snapshots.get(channel)
        if snapshot is None:
            raise AiError("configuration")
        return copy.deepcopy(snapshot)

    def scopes(self) -> list[PolicySnapshot]:
        return copy.deepcopy(list(self._snapshots.values()))
