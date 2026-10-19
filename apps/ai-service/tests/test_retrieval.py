import json
from pathlib import Path

import pytest

from medusa_ai.errors import AiError
from medusa_ai.retrieval import Bm25Index, normalize_vietnamese, policy_tokens


def passage(pid, text):
    return {"sourceId": "source", "version": "v1", "passageId": pid, "text": text, "demo": True}


def test_normalization_and_hand_calculated_ranking():
    assert normalize_vietnamese("  ĐỔI—TRẢ  ＡＢＣ  ") == "doi tra abc"
    assert policy_tokens("Tôi muốn hỏi về chính sách ĐỔI TRẢ demo") == ["doi", "tra"]
    index = Bm25Index([passage("long", "đổi trả đổi trả"), passage("short", "đổi trả"), passage("other", "thanh toán")])
    ranked = index.rank("đổi trả")
    assert [row[0]["passageId"] for row in ranked] == ["long", "short"]
    assert ranked[0][1] == pytest.approx(1.133159435, abs=1e-6)
    assert ranked[1][1] == pytest.approx(1.047096693, abs=1e-6)
    assert index.rank("đổi trả đổi trả") == ranked


def test_isolation_ties_and_bigram_gate():
    original = [passage("b", "đổi trả"), passage("a", "đổi trả")]
    index = Bm25Index(original)
    original[1]["text"] = "mutated"
    result = index.retrieve("doi tra", 1)
    assert result[0]["passageId"] == "a"
    result[0]["text"] = "mutated output"
    assert index.retrieve("doi tra", 1)[0]["text"] == "đổi trả"
    for query in ["giao tàu vũ trụ", "Tôi muốn hỏi chính sách", "hạt nhân lượng tử"]:
        assert index.retrieve(query, 3) == []
    assert Bm25Index([]).retrieve("đổi trả", 1) == []


@pytest.mark.parametrize("query,pid", [
    ("DOI TRA", "fixture-policy-return"), ("hoàn tiền", "fixture-policy-refund"),
    ("thời gian giao hàng", "fixture-policy-shipping"), ("phí vận chuyển", "fixture-policy-shipping-fee"),
    ("thanh toán", "fixture-policy-payment"),
])
def test_existing_demo_fixture_retrieval_preserves_source(query, pid):
    fixtures = json.loads((Path(__file__).parents[2] / "backend/src/lib/ai/fixtures/policies.json").read_text())
    result = Bm25Index(fixtures["passages"]).retrieve(query, 1)[0]
    assert result["passageId"] == pid
    assert (result["sourceId"], result["version"], result["demo"]) == ("fixture-policy", "p01-policies-v1", True)


@pytest.mark.parametrize("query,limit", [(" ", 1), ("😀" * 251, 1), ("đổi trả", 0), ("đổi trả", 9), ("đổi trả", True)])
def test_query_and_limit_bounds(query, limit):
    with pytest.raises(AiError, match="invalid_input"):
        Bm25Index([]).retrieve(query, limit)


def test_duplicate_passages_denied():
    with pytest.raises(AiError):
        Bm25Index([passage("same", "đổi trả"), passage("same", "hoàn tiền")])
