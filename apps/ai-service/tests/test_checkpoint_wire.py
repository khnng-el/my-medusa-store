import hashlib
import hmac
import importlib
import importlib.util
import json
import uuid
from datetime import UTC, datetime

import pytest
from pydantic import ValidationError
from test_checkpoints import binding_data

from medusa_ai.checkpoints.authority import AuthorityIssuer
from medusa_ai.checkpoints.contracts import CheckpointError, ExecutionBinding, RunIntent


def module(name):
    path = f"medusa_ai.checkpoints.{name}"
    assert importlib.util.find_spec(path) is not None, f"Missing T2 {name} implementation"
    return importlib.import_module(path)


def sealed():
    wire = module("wire")
    issuer = wire.ExecutionIssuer(b"a" * 32, clock=lambda: 1000)
    proof = AuthorityIssuer(b"a" * 32, clock=lambda: 1000).issue(
        ExecutionBinding.model_validate(binding_data()), 20000
    )
    return issuer, issuer.execute(proof, RunIntent(request_key="c" * 64, input_digest="d" * 64),
                                 "lease_test", "trace_test", "pysnap_" + "e" * 64)


def test_seal_binds_intent_lease_trace_and_scope():
    issuer, envelope = sealed()
    assert issuer.verify_execution(envelope) == envelope.proof.as_proof()
    assert envelope.signature not in repr(envelope)
    assert "a" * 32 not in repr(issuer)
    payload = envelope.model_dump(by_alias=True, exclude={"signature"})
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()
    assert envelope.signature == hmac.new(b"a" * 32, canonical, hashlib.sha256).hexdigest()


@pytest.mark.parametrize("field,changed", [
    ("intent", {"requestKey": "f" * 64, "inputDigest": "d" * 64}),
    ("leaseId", "other"), ("traceId", "other"), ("policyGeneration", "pysnap_" + "f" * 64),
])
def test_outer_seal_prevents_budget_reset_and_authority_replay(field, changed):
    issuer, envelope = sealed()
    raw = envelope.model_dump(by_alias=True) | {field: changed}
    with pytest.raises(CheckpointError, match="unauthorized"):
        issuer.verify_execution(module("wire").ExecutionEnvelope.model_validate(raw))


def test_delete_permission_is_separate_and_cannot_execute():
    issuer, execution = sealed()
    deletion = issuer.delete(execution.proof.as_proof())
    assert issuer.verify_deletion(deletion) == execution.proof.as_proof()
    with pytest.raises(CheckpointError, match="unauthorized"):
        issuer.verify_execution(deletion)
    with pytest.raises(ValidationError):
        module("wire").DeletionEnvelope.model_validate(execution.model_dump(by_alias=True))


def cursor():
    return {"v": 4, "id": str(uuid.UUID("1ef01234-5678-6123-8123-123456789abc")),
            "ts": datetime.now(UTC).isoformat(),
            "channel_values": {"version": "checkpoint-progress-v1", "next_step": "retrieve_policy",
                               "branch": "policy", "branch:to:support": None},
            "channel_versions": {"branch": 2, "branch:to:support": 2},
            "versions_seen": {"coordinator": {"branch": 1}}, "updated_channels": ["branch"]}


def test_native_projection_roundtrip_has_no_runnable_config():
    native = module("native")
    snapshot = native.NativeSnapshot.model_validate({"checkpoint": cursor(),
                    "metadata": {"source": "loop", "step": 1, "parents": {}}})
    assert snapshot.model_dump()["checkpoint"] == cursor() | {"ts": snapshot.checkpoint.ts}


@pytest.mark.parametrize("channel,value", [
    ("request", {"message": "private"}), ("answer", "private"),
    ("branch:to:support", {"capability": "private"}), ("branch", "unknown"),
    ("__start__", {"version": "checkpoint-progress-v1", "next_step": "coordinator", "key": "private"}),
])
def test_native_projection_rejects_raw_state_and_control_payload(channel, value):
    raw = cursor()
    raw["channel_values"][channel] = value
    with pytest.raises(ValidationError):
        module("native").NativeCursor.model_validate(raw)


def test_native_metadata_and_versions_are_closed():
    native = module("native")
    for patch in [{"channel_versions": {"secret": 1}}, {"channel_versions": {"branch": True}},
                  {"versions_seen": {"rogue": {}}}, {"id": str(uuid.uuid4())},
                  {"ts": "2026-10-09T00:00:00"}, {"config": {"token": "private"}}]:
        with pytest.raises(ValidationError):
            native.NativeCursor.model_validate(cursor() | patch)
    with pytest.raises(ValidationError):
        native.NativeMetadata.model_validate({"source": "loop", "step": 1, "parents": {"secret": "x"}})


def test_runtime_fingerprint_tracks_source_and_runtime_versions(tmp_path):
    version = module("fingerprint")
    (tmp_path / "agent.py").write_text("hello")
    a = version.fingerprint(tmp_path, {"langgraph": "1", "python": "3.12"})
    (tmp_path / "__pycache__").mkdir()
    (tmp_path / "__pycache__" / "a.pyc").write_bytes(b"ignored")
    assert version.fingerprint(tmp_path, {"langgraph": "1", "python": "3.12"}) == a
    (tmp_path / "agent.py").write_text("changed")
    assert version.fingerprint(tmp_path, {"langgraph": "1", "python": "3.12"}) != a
    assert version.fingerprint(tmp_path, {"langgraph": "2", "python": "3.12"}) != a


def test_runtime_fingerprint_freezes_semantic_settings_without_credential_hashes():
    version = module("fingerprint")
    baseline = version.runtime_fingerprint({"AI_MODEL": "deepseek-flash", "AI_PYTHON_RETRIEVAL_MODE": "bm25"})
    assert version.runtime_fingerprint({"AI_MODEL": "deepseek-flash", "DEEPSEEK_API_KEY": "private-key", "AI_SERVICE_TOKEN": "private-token"}) == baseline
    assert version.runtime_fingerprint({"AI_MODEL": "deepseek-pro"}) != baseline
    assert version.runtime_fingerprint({"AI_PYTHON_RETRIEVAL_MODE": "vector"}) != baseline
    assert version.runtime_fingerprint({"AI_PYTHON_VECTOR_THRESHOLD": "0.9"}) != baseline


def test_checkpoint_configuration_explicit_default_off_and_fail_closed():
    config = module("config")
    assert config.CheckpointConfig.load({}, "s" * 32, "t" * 32) is None
    for patch in [{"AI_PYTHON_CHECKPOINT_MODE": "bad"}, {"AI_PYTHON_CHECKPOINT_MODE": "postgres"},
                  {"AI_PYTHON_CHECKPOINT_MODE": "postgres", "AI_CHECKPOINT_AUTHORITY_KEY": "s" * 32}]:
        with pytest.raises(Exception, match="configuration"):
            config.CheckpointConfig.load(patch, "s" * 32, "t" * 32)


def test_explicit_checkpoint_cli_and_fingerprint_do_not_load_env_files(capsys, monkeypatch):
    cli = module("cli")
    monkeypatch.setenv("AI_CHECKPOINT_DATABASE", "medusa_ai_dev_20261005_clean")
    assert cli.main(["fingerprint"]) == 0
    assert capsys.readouterr().out.startswith("py_rt_")
    assert cli.main(["migrate"]) == 1
    assert capsys.readouterr().err.strip() == "Checkpoint CLI failed: configuration"
