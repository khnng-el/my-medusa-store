import importlib

import pytest


def test_cli_dry_run_never_loads_model_or_connects(tmp_path, monkeypatch, capsys):
    import json

    from test_vector_production import vector_env

    from medusa_ai.embeddings import E5Local

    env = vector_env(tmp_path)
    def forbidden(path):
        pytest.fail("Dry-run loaded the model")
    monkeypatch.setattr(E5Local, "load", forbidden)
    cli = importlib.import_module("medusa_ai.knowledge.cli")
    assert cli.main(["ingest", "--policy", env["AI_POLICY_DOCUMENTS"], "--channel", "channel"], env) == 0
    result = json.loads(capsys.readouterr().out)
    assert result["mode"] == "dry-run" and result["passageCount"] == 1


def test_cli_requires_explicit_apply_and_missing_settings_fail_closed(tmp_path):
    from test_vector_production import vector_env
    env = vector_env(tmp_path)
    del env["AI_PYTHON_QDRANT_COLLECTION"]
    cli = importlib.import_module("medusa_ai.knowledge.cli")
    assert cli.main(["ingest", "--policy", env["AI_POLICY_DOCUMENTS"], "--channel", "channel", "--apply"], env) == 1
