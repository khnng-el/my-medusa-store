"""Local, verified E5 ONNX inference. No download or remote-code execution."""

import asyncio
import hashlib
import importlib.metadata
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Literal

import numpy as np
from tokenizers import Tokenizer  # type: ignore[import-untyped]

from .errors import AiError

MODEL_ID = "e5small_761b726dd34fb83930e26aab4e9ac3899aa1fa78_q8_ort1232_tok0221_np234_mean_l2_p512_v1"
ARTIFACT = json.loads(Path(__file__).with_name("e5-artifact.json").read_text())


def verify_cache(root: Path, artifact: dict[str, Any] = ARTIFACT) -> None:
    try:
        if not root.is_absolute() or not root.is_dir():
            raise ValueError()
        for item in artifact["files"]:
            relative = Path(item["path"])
            if relative.is_absolute() or any(p in {"..", "."} or p.startswith(".env") for p in relative.parts):
                raise ValueError()
            path = root / relative
            if any(p.is_symlink() for p in [path, *path.parents]) or not path.is_file() or path.stat().st_size != item["size"]:
                raise ValueError()
            with path.open("rb") as file:
                digest = hashlib.file_digest(file, "sha256").hexdigest()
            if digest != item["sha256"]:
                raise ValueError()
    except Exception:
        raise AiError("configuration") from None


def validate_vectors(vectors: Any, count: int) -> list[list[float]]:
    try:
        array = np.asarray(vectors, dtype=np.float64)
        if array.shape != (count, 384) or not np.isfinite(array).all() or not np.allclose(np.linalg.norm(array, axis=1), 1, atol=1e-4):
            raise ValueError()
        return list(array.tolist())
    except Exception:
        raise AiError("invalid_response") from None


def masked_mean(hidden: Any, mask: Any) -> list[list[float]]:
    try:
        h, m = np.asarray(hidden, dtype=np.float64), np.asarray(mask, dtype=np.float64)
        if h.ndim != 3 or h.shape[-1] != 384 or m.shape != h.shape[:2] or not np.isfinite(h).all() or not np.isin(m, [0, 1]).all() or (m.sum(axis=1) == 0).any():
            raise ValueError()
        mean = (h * m[..., None]).sum(axis=1) / m.sum(axis=1)[:, None]
        norms = np.linalg.norm(mean, axis=1)
        if (norms <= 1e-12).any():
            raise ValueError()
        return validate_vectors(mean / norms[:, None], h.shape[0])
    except Exception:
        raise AiError("invalid_response") from None


class E5Local:
    model_id = MODEL_ID

    def __init__(self, tokenizer: Tokenizer, session: Any) -> None:
        tokenizer.no_truncation()
        tokenizer.no_padding()
        self._tokenizer, self._session = tokenizer, session
        self._executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="e5-cpu")
        self._closed = False

    @classmethod
    def load(cls, root: Path) -> "E5Local":
        verify_cache(root)
        try:
            for package, version in [("onnxruntime", "1.23.2"), ("tokenizers", "0.22.1"), ("numpy", "2.3.4")]:
                if importlib.metadata.version(package) != version:
                    raise ValueError()
            import onnxruntime as ort  # type: ignore[import-untyped]
            options = ort.SessionOptions()
            options.intra_op_num_threads = 1
            options.inter_op_num_threads = 1
            return cls(Tokenizer.from_file(str(root / "tokenizer.json")),
                       ort.InferenceSession(str(root / "onnx/model_quantized.onnx"),
                                            sess_options=options, providers=["CPUExecutionProvider"]))
        except Exception:
            raise AiError("configuration") from None

    def _infer(self, texts: list[str], kind: Literal["query", "passage"]) -> list[list[float]]:
        tokens = self._tokenizer.encode_batch([f"{kind}: {text}" for text in texts])
        if any(len(t.ids) > 512 or not t.ids for t in tokens):
            raise AiError("invalid_input")
        length = max(len(t.ids) for t in tokens)
        ids = np.ones((len(tokens), length), dtype=np.int64)
        mask = np.zeros_like(ids)
        for row, token in enumerate(tokens):
            ids[row, :len(token.ids)] = token.ids
            mask[row, :len(token.ids)] = 1
        inputs = {"input_ids": ids, "attention_mask": mask, "token_type_ids": np.zeros_like(ids)}
        try:
            names = {i.name for i in self._session.get_inputs()}
            if not {"input_ids", "attention_mask"} <= names or not names <= inputs.keys():
                raise ValueError()
            return masked_mean(self._session.run(None, {k: inputs[k] for k in names})[0], mask)
        except AiError:
            raise
        except Exception:
            raise AiError("invalid_response") from None

    async def embed(self, texts: list[str], kind: Literal["query", "passage"]) -> list[list[float]]:
        if self._closed:
            raise AiError("configuration")
        if kind not in {"query", "passage"} or not isinstance(texts, list) or not 1 <= len(texts) <= 8 or any(not isinstance(t, str) or not t.strip() or len(t) > 12000 for t in texts):
            raise AiError("invalid_input")
        # Cancellation does not release or free a running ONNX session. The sole
        # executor serializes subsequent inference; shutdown waits for its worker.
        future = self._executor.submit(self._infer, list(texts), kind)
        return await asyncio.shield(asyncio.wrap_future(future))

    async def aclose(self) -> None:
        self._closed = True
        await asyncio.to_thread(self._executor.shutdown, wait=True, cancel_futures=True)
        self._session = None
