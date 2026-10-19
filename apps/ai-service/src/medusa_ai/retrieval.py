"""Vietnamese BM25, matching the established TS lexical baseline."""

import math
import unicodedata
from collections import Counter
from typing import Any

from pydantic import TypeAdapter, ValidationError

from .contracts import KnowledgeRetrieve, PolicyPassage
from .errors import AiError
from .grounding import parse

STOP_WORDS = set("co la va toi cho ve duoc khong nhu nao the cua ban xin hay muon hoi chinh sach demo san pham hang don thong tin".split())


def normalize_vietnamese(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text).lower().replace("đ", "d")
    letters = "".join(c for c in normalized if not unicodedata.category(c).startswith("M"))
    return " ".join("".join(c if unicodedata.category(c)[0] in {"L", "N"} else " " for c in letters).split())


def policy_tokens(text: str) -> list[str]:
    return [word for word in normalize_vietnamese(text).split() if word not in STOP_WORDS]


def bigrams(tokens: list[str]) -> set[str]:
    return {f"{a} {b}" for a, b in zip(tokens, tokens[1:], strict=False)}


def validate_corpus(value: Any) -> list[PolicyPassage]:
    try:
        passages = TypeAdapter(list[PolicyPassage]).validate_python(value, strict=True)
        if len(passages) > 500 or len({p.passage_id for p in passages}) != len(passages):
            raise ValueError("Ambiguous corpus")
        sources: dict[str, tuple[str, bool]] = {}
        for passage in passages:
            if not passage.text.strip() or (
                passage.source_id in sources
                and sources[passage.source_id] != (passage.version, passage.demo)
            ):
                raise ValueError("Inconsistent source")
            sources[passage.source_id] = (passage.version, passage.demo)
        return passages
    except (ValidationError, ValueError):
        raise AiError("invalid_input") from None


class Bm25Index:
    def __init__(self, passages: Any) -> None:
        if not isinstance(passages, list) or len(passages) > 500:
            raise AiError("invalid_input")
        self._documents = []
        df: Counter[str] = Counter()
        try:
            for passage in validate_corpus(passages):
                tokens = policy_tokens(passage.text)
                counts = Counter(tokens)
                df.update(counts.keys())
                self._documents.append((passage, counts, len(tokens), bigrams(tokens)))
        except AiError:
            raise AiError("invalid_input") from None
        self._df = df
        self._average = sum(doc[2] for doc in self._documents) / len(self._documents) if self._documents else 0

    def rank(self, query: str) -> list[tuple[dict[str, Any], float]]:
        query = parse(KnowledgeRetrieve, {"query": query, "limit": 8}, "invalid_input").query
        tokens = policy_tokens(query)
        phrases = bigrams(tokens)
        terms = set(tokens)
        result = []
        for passage, counts, length, doc_phrases in self._documents:
            score = 0.0
            if self._average and (len(terms) == 1 or phrases & doc_phrases):
                for term in sorted(terms):
                    frequency = counts[term]
                    if frequency:
                        idf = math.log(1 + (len(self._documents) - self._df[term] + 0.5) / (self._df[term] + 0.5))
                        score += idf * frequency * 2.2 / (frequency + 1.2 * (0.25 + 0.75 * length / self._average))
            if score > 0:
                result.append((passage.wire(), score))
        return sorted(result, key=lambda row: (-row[1], row[0]["passageId"]))

    def retrieve(self, query: str, limit: int) -> list[dict[str, Any]]:
        args = parse(KnowledgeRetrieve, {"query": query, "limit": limit}, "invalid_input")
        return [row[0] for row in self.rank(args.query)[:args.limit]]
