"""Same file as apps/backend/src/lib/catalog/__tests__/intent-parity.unit.spec.ts: both runtimes must pass every case."""

import json
from pathlib import Path

import pytest

from medusa_ai.contracts import ProductQuery
from medusa_ai.intent import for_new_kind, keep_shopper_words, read_intent

CASES = json.loads((Path(__file__).resolve().parents[3] / "ai-evals/cases/vi-intent-parity-v1.json").read_text("utf-8"))


@pytest.mark.parametrize(("text", "expected"), CASES["readIntent"])
def test_read_intent(text, expected):
    assert read_intent(text) == expected


@pytest.mark.parametrize(("terms", "message", "expected"), CASES["keepShopperWords"])
def test_keep_shopper_words(terms, message, expected):
    assert keep_shopper_words(terms, message) == expected


@pytest.mark.parametrize(("message", "expected"), CASES["forNewKind"])
def test_for_new_kind(message, expected):
    previous = ProductQuery.model_validate(CASES["forNewKindPrevious"])
    out = for_new_kind(previous, message)
    assert (out is previous) if expected is None else (out == expected)
