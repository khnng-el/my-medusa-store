import importlib
import importlib.util
from dataclasses import replace

import pytest
from pydantic import ValidationError


def checkpoint_modules():
    assert importlib.util.find_spec("medusa_ai.checkpoints") is not None, (
        "Missing safe checkpoint foundation"
    )
    return (
        importlib.import_module("medusa_ai.checkpoints.contracts"),
        importlib.import_module("medusa_ai.checkpoints.authority"),
    )


def binding_data():
    return {
        "sessionId": "session_test",
        "ownerDigest": "a" * 64,
        "salesDigest": "b" * 64,
        "sessionRevision": 0,
        "sessionExpiresAt": 1_000_000,
        "configurationId": "B1",
        "promptVersion": "prompt_v1",
        "runtimeVersion": "runtime_v1",
    }


@pytest.mark.parametrize(
    "field",
    [
        "credentials",
        "capability",
        "key",
        "clients",
        "trace",
        "request",
        "history",
        "conditions",
        "facts",
        "quotes",
        "passages",
        "answer",
        "budget",
        "memory",
        "preferences",
        "provenance",
        "subject",
    ],
)
def test_progress_rejects_unapproved_graph_data(field):
    contracts, _ = checkpoint_modules()
    with pytest.raises(ValidationError):
        contracts.CheckpointProgress.model_validate(
            {"version": "checkpoint-progress-v1", "nextStep": "coordinator", field: "private"}
        )


@pytest.mark.parametrize(
    "step,branch",
    [
        ("coordinator", None),
        ("retrieve_product", "product"),
        ("retrieve_product", "combined"),
        ("retrieve_policy", "policy"),
        ("revalidate_advisor", "combined"),
        ("revalidate_finalize", "clarify"),
    ],
)
def test_safe_progress_roundtrip_cannot_gain_data_or_mutate(step, branch):
    contracts, _ = checkpoint_modules()
    progress = contracts.CheckpointProgress.model_validate(
        {"version": "checkpoint-progress-v1", "nextStep": step, "branch": branch}
    )
    assert progress.wire() == {
        "version": "checkpoint-progress-v1",
        "nextStep": step,
        "branch": branch,
    }
    with pytest.raises(ValidationError):
        progress.next_step = "coordinator"


@pytest.mark.parametrize(
    "step,branch",
    [
        ("coordinator", "product"),
        ("retrieve_product", "policy"),
        ("retrieve_policy", "clarify"),
        ("revalidate_advisor", "policy"),
        ("revalidate_finalize", None),
        ("unknown", "product"),
    ],
)
def test_progress_rejects_inconsistent_resume_steps(step, branch):
    contracts, _ = checkpoint_modules()
    with pytest.raises(ValidationError):
        contracts.CheckpointProgress.model_validate(
            {"version": "checkpoint-progress-v1", "nextStep": step, "branch": branch}
        )


@pytest.mark.parametrize(
    "values",
    [
        {"modelCalls": 5},
        {"toolCalls": 7},
        {"retries": 2},
        {"deadlineMs": 20001},
        {"retentionMs": 86400001},
        {"modelCalls": True},
        {"deadlineMs": 0},
        {"retentionMs": -1},
    ],
)
def test_run_limits_cannot_expand_runtime_or_retention(values):
    contracts, _ = checkpoint_modules()
    with pytest.raises(ValidationError):
        contracts.RunLimits.model_validate(values)


def test_signed_authority_is_verified_only_with_server_key_and_fresh_clock():
    contracts, authority = checkpoint_modules()
    now = [1000]
    issuer = authority.AuthorityIssuer(b"a" * 32, clock=lambda: now[0])
    binding = contracts.ExecutionBinding.model_validate(binding_data())
    proof = issuer.issue(binding, 20000)
    assert issuer.verify(proof) == binding
    assert "a" * 32 not in repr(issuer)
    assert proof.signature not in repr(proof)
    wrong_key = authority.AuthorityIssuer(b"c" * 32, clock=lambda: now[0])
    with pytest.raises(authority.CheckpointError, match="unauthorized"):
        wrong_key.verify(proof)
    now[0] = 20000
    with pytest.raises(authority.CheckpointError, match="unauthorized"):
        issuer.verify(proof)


@pytest.mark.parametrize(
    "field,value",
    [
        ("ownerDigest", "c" * 64),
        ("salesDigest", "c" * 64),
        ("sessionId", "session_other"),
        ("sessionRevision", 1),
        ("promptVersion", "prompt_v2"),
        ("runtimeVersion", "runtime_v2"),
    ],
)
def test_authority_tampering_never_changes_scope(field, value):
    contracts, authority = checkpoint_modules()
    issuer = authority.AuthorityIssuer(b"a" * 32, clock=lambda: 1000)
    proof = issuer.issue(contracts.ExecutionBinding.model_validate(binding_data()), 20000)
    changed = binding_data() | {field: value}
    forged = replace(proof, binding=contracts.ExecutionBinding.model_validate(changed))
    with pytest.raises(authority.CheckpointError, match="unauthorized"):
        issuer.verify(forged)
    with pytest.raises(authority.CheckpointError, match="unauthorized"):
        issuer.verify(replace(proof, expires_at=20001))


@pytest.mark.parametrize("expiry", [1000, 21001, 1_000_001, True])
def test_server_cannot_issue_unbounded_or_expired_authority(expiry):
    contracts, authority = checkpoint_modules()
    issuer = authority.AuthorityIssuer(b"a" * 32, clock=lambda: 1000)
    with pytest.raises(authority.CheckpointError, match="unauthorized"):
        issuer.issue(contracts.ExecutionBinding.model_validate(binding_data()), expiry)


def test_future_authority_and_expired_session_fail_closed():
    contracts, authority = checkpoint_modules()
    issuer = authority.AuthorityIssuer(b"a" * 32, clock=lambda: 5000)
    proof = issuer.issue(contracts.ExecutionBinding.model_validate(binding_data()), 20000)
    with pytest.raises(authority.CheckpointError, match="unauthorized"):
        issuer.verify(proof, now_ms=1000)
    with pytest.raises(authority.CheckpointError, match="unauthorized"):
        issuer.issue(
            contracts.ExecutionBinding.model_validate(binding_data() | {"sessionExpiresAt": 4000}),
            20000,
        )


def test_binding_fingerprint_ignores_only_revision_and_owner_is_not_a_credential():
    contracts, authority = checkpoint_modules()
    binding = contracts.ExecutionBinding.model_validate(binding_data())
    changed_revision = contracts.ExecutionBinding.model_validate(
        binding_data() | {"sessionRevision": 1}
    )
    changed_sales = contracts.ExecutionBinding.model_validate(
        binding_data() | {"salesDigest": "c" * 64}
    )
    assert authority.binding_digest(binding) == authority.binding_digest(changed_revision)
    assert authority.binding_digest(binding) != authority.binding_digest(changed_sales)
    with pytest.raises(ValidationError):
        contracts.ExecutionBinding.model_validate(binding_data() | {"capability": "credential"})
    with pytest.raises(ValidationError):
        contracts.RunIntent.model_validate({"requestKey": "caller-id", "inputDigest": "b" * 64})


def test_short_signing_key_rejected_without_exposing_it():
    _, authority = checkpoint_modules()
    with pytest.raises(ValueError, match="Invalid authority key"):
        authority.AuthorityIssuer(b"secret")


@pytest.mark.parametrize(
    "database",
    [
        "medusa_ai_dev_20261005_clean",
        "postgres",
        "medusa_ai_checkpoint_",
        "medusa_ai_checkpoint_bad-name",
    ],
)
def test_storage_never_accepts_commerce_database_configuration(database):
    checkpoint_modules()
    postgres = importlib.import_module("medusa_ai.checkpoints.postgres")
    with pytest.raises(ValueError, match="Invalid checkpoint database configuration"):
        postgres.CheckpointDatabase(database=database, user="test")


def test_database_password_not_exposed_by_config_representation():
    checkpoint_modules()
    postgres = importlib.import_module("medusa_ai.checkpoints.postgres")
    value = postgres.CheckpointDatabase(
        database="medusa_ai_checkpoint_demo", user="test", password="private-secret"
    )
    assert "private-secret" not in repr(value)


def test_progress_revalidates_instances_after_unsafe_model_copy():
    contracts, _ = checkpoint_modules()
    progress = contracts.CheckpointProgress(
        version="checkpoint-progress-v1", next_step="coordinator"
    )
    with pytest.raises(ValidationError):
        contracts.CheckpointProgress.model_validate(
            progress.model_copy(update={"credentials": "private"})
        )
