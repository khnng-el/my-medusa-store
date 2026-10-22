import copy
import json

import pytest

from medusa_ai.errors import AiError
from medusa_ai.policy_snapshot import PolicyRegistry


def registry_data():
    return {"version": "policy-snapshot-v1", "scopes": [{
        "salesChannelId": "sc_test", "locale": "vi", "documents": [{
            "sourceId": "policy", "documentId": "returns", "version": "v1",
            "text": "Đổi trả trong 14 ngày.", "demo": True,
        }],
    }]}


def test_scope_hash_and_provenance_golden():
    registry = PolicyRegistry(registry_data())
    snapshot = registry.snapshot("sc_test")
    assert snapshot.generation == "pysnap_2c6641c599869f9438441859bd8e97ae9b579a5e4c2959350a11b6fc3ff42f34"
    assert snapshot.passages == [{"sourceId": "policy", "version": "v1", "demo": True,
        "passageId": "pypassage_cf7a0b0c1394d2c5446349438711ca1e", "text": "Đổi trả trong 14 ngày."}]
    snapshot.passages[0]["text"] = "mutated"
    assert registry.snapshot("sc_test").passages[0]["text"] == "Đổi trả trong 14 ngày."
    with pytest.raises(AiError, match="configuration"):
        registry.snapshot("other")


def test_file_read_empty_delete_and_source_version_change(tmp_path):
    file = tmp_path / "policies.json"
    data = registry_data()
    file.write_text(json.dumps(data))
    registry = PolicyRegistry.from_file(file)
    old = registry.snapshot("sc_test").generation
    data["scopes"][0]["documents"][0]["text"] = "Đổi trả trong 30 ngày."
    file.write_text(json.dumps(data))
    with pytest.raises(AiError, match="invalid_input"):
        registry.refresh()
    data["scopes"][0]["documents"][0]["version"] = "v2"
    file.write_text(json.dumps(data))
    registry.refresh()
    assert registry.snapshot("sc_test").generation != old
    assert registry.snapshot("sc_test").passages[0]["version"] == "v2"
    data["scopes"][0]["documents"] = []
    file.write_text(json.dumps(data))
    registry.refresh()
    assert registry.snapshot("sc_test").passages == []


@pytest.mark.parametrize("mutate", [
    lambda d: d["scopes"].append(copy.deepcopy(d["scopes"][0])),
    lambda d: d["scopes"][0]["documents"].append(copy.deepcopy(d["scopes"][0]["documents"][0])),
    lambda d: d["scopes"][0].update(locale="en"),
    lambda d: d["scopes"][0]["documents"][0].update(demo="true"),
    lambda d: d["scopes"][0]["documents"][0].update(text="😀" * 6001),
    lambda d: d.update(callbackUrl="http://evil.test"),
])
def test_registry_rejects_ambiguous_or_injected_data(mutate):
    data = registry_data()
    mutate(data)
    with pytest.raises(AiError):
        PolicyRegistry(data)


def test_file_caps_symlink_secret_path_and_duplicate_keys(tmp_path):
    target = tmp_path / "policy.json"
    for body in ['{"version":"a","version":"b"}', "x" * 2000001]:
        target.write_text(body)
        with pytest.raises(AiError, match="configuration"):
            PolicyRegistry.from_file(target)
    target.write_text(json.dumps(registry_data()))
    link = tmp_path / "link.json"
    link.symlink_to(target)
    secret = tmp_path / ".env.test"
    secret.write_text(json.dumps(registry_data()))
    for path in [link, secret]:
        with pytest.raises(AiError, match="configuration"):
            PolicyRegistry.from_file(path)


def test_chunking_counts_codepoints_and_preserves_qualifiers():
    data = registry_data()
    data["scopes"][0]["documents"][0]["text"] = "😀" * 600 + "Điều kiện đổi trả."
    snapshot = PolicyRegistry(data).snapshot("sc_test")
    assert len(snapshot.passages) == 2
    assert snapshot.passages[0]["text"] == "😀" * 600
    assert snapshot.passages[1]["text"] == "Điều kiện đổi trả."


def test_snapshot_trims_ecmascript_whitespace_for_wire_parity():
    data = registry_data()
    data["scopes"][0]["documents"][0]["text"] = "\ufeffĐổi trả trong 14 ngày.\ufeff"
    assert PolicyRegistry(data).snapshot("sc_test").passages[0]["text"] == "Đổi trả trong 14 ngày."
