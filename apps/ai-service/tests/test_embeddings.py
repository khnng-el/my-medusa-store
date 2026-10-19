"""Tests catch prefix/truncation/cache and numerical corruption, without TCP."""

import hashlib
import importlib
import json
import threading
from pathlib import Path

import numpy as np
import pytest

from medusa_ai.errors import AiError


def port():
    return importlib.import_module("medusa_ai.embeddings")


def cache(tmp_path):
    artifact = {"files": [{"path": "model", "size": 3,
                           "sha256": hashlib.sha256(b"abc").hexdigest()}]}
    (tmp_path / "model").write_bytes(b"abc")
    return artifact


def test_cache_verifies_every_byte(tmp_path):
    artifact = cache(tmp_path)
    port().verify_cache(tmp_path, artifact)
    (tmp_path / "model").write_bytes(b"abd")
    with pytest.raises(AiError, match="configuration"):
        port().verify_cache(tmp_path, artifact)


@pytest.mark.parametrize("path", ["../model", "/model", ".env", "sub/../../model"])
def test_cache_rejects_unsafe_artifact_paths(tmp_path, path):
    artifact = cache(tmp_path)
    artifact["files"][0]["path"] = path
    with pytest.raises(AiError, match="configuration"):
        port().verify_cache(tmp_path, artifact)


def test_cache_rejects_symlink_ancestor(tmp_path):
    original = tmp_path / "original"
    original.mkdir()
    artifact = cache(original)
    (tmp_path / "link").symlink_to(original, target_is_directory=True)
    with pytest.raises(AiError, match="configuration"):
        port().verify_cache(tmp_path / "link", artifact)


def test_pooling_ignores_padding_and_normalizes():
    hidden = np.zeros((1, 3, 384), dtype=np.float32)
    hidden[0, 0, 0], hidden[0, 1, 1], hidden[0, 2, 3] = 2, 2, 999
    result = port().masked_mean(hidden, np.array([[1, 1, 0]]))
    assert len(result[0]) == 384
    assert result[0][:4] == pytest.approx([2 ** -0.5, 2 ** -0.5, 0, 0])


@pytest.mark.parametrize("fault", ["dimension", "nan", "zero", "mask"])
def test_pooling_rejects_corruption(fault):
    hidden = np.ones((1, 2, 384), dtype=np.float32)
    mask = np.ones((1, 2), dtype=np.int64)
    if fault == "dimension":
        hidden = hidden[:, :, :383]
    elif fault == "nan":
        hidden[0, 0, 0] = np.nan
    elif fault == "zero":
        hidden[:] = 0
    else:
        mask[:] = 0
    with pytest.raises(AiError, match="invalid_response"):
        port().masked_mean(hidden, mask)


async def test_prefix_token_limit_and_close():
    from tokenizers import Tokenizer
    from tokenizers.models import WordLevel
    from tokenizers.pre_tokenizers import Whitespace

    tokenizer = Tokenizer(WordLevel({"[UNK]": 0, "query": 1, "passage": 2, ":": 3, "hello": 4}, unk_token="[UNK]"))
    tokenizer.pre_tokenizer = Whitespace()
    seen = []

    class Session:
        def get_inputs(self):
            return [type("Input", (), {"name": name}) for name in ["input_ids", "attention_mask"]]

        def run(self, outputs, inputs):
            seen.append((inputs["input_ids"].tolist(), threading.current_thread().name))
            return [np.ones((*inputs["input_ids"].shape, 384), dtype=np.float32)]

    model = port().E5Local(tokenizer, Session())
    await model.embed(["hello"], "query")
    await model.embed(["hello"], "passage")
    assert seen[0][0][0] == [1, 3, 4]
    assert seen[1][0][0] == [2, 3, 4]
    assert all(name != "MainThread" for _, name in seen)
    with pytest.raises(AiError, match="invalid_input"):
        await model.embed(["hello " * 512], "query")
    assert len(seen) == 2
    await model.aclose()
    with pytest.raises(AiError, match="configuration"):
        await model.embed(["hello"], "query")


def test_packaged_identity_and_exact_versions():
    artifact = json.loads(Path(port().__file__).with_name("e5-artifact.json").read_text())
    assert artifact["id"] == port().MODEL_ID
    assert artifact["dimension"] == 384
    assert artifact["runtimeVersion"] == "1.23.2"
    assert artifact["tokenizerVersion"] == "0.22.1"
    assert len(artifact["files"]) == 5


async def test_cancelled_inference_remains_serial_and_close_waits():
    import asyncio

    from tokenizers import Tokenizer
    from tokenizers.models import WordLevel
    started, release = threading.Event(), threading.Event()
    running = []

    class Session:
        def get_inputs(self):
            return [type("Input", (), {"name": name}) for name in ["input_ids", "attention_mask"]]

        def run(self, outputs, inputs):
            running.append("start")
            started.set()
            assert release.wait(3)
            running.append("end")
            return [np.ones((*inputs["input_ids"].shape, 384), dtype=np.float32)]

    model = port().E5Local(Tokenizer(WordLevel({"[UNK]": 0}, unk_token="[UNK]")), Session())
    first = asyncio.create_task(model.embed(["hello"], "query"))
    assert await asyncio.to_thread(started.wait, 3)
    first.cancel()
    with pytest.raises(asyncio.CancelledError):
        await first
    second = asyncio.create_task(model.embed(["hello"], "query"))
    await asyncio.sleep(.01)
    assert running == ["start"]
    release.set()
    await second
    await model.aclose()
    assert running == ["start", "end", "start", "end"]
