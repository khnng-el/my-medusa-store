import hashlib
import os
import platform
from collections.abc import Mapping
from importlib.metadata import version
from importlib.resources import files
from pathlib import Path

from .authority import canonical


def fingerprint(root: Path, versions: Mapping[str, str]) -> str:
    sources = {path.relative_to(root).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()
               for path in sorted(root.rglob("*"))
               if path.is_file() and path.suffix in {".py", ".json", ".sql"}
               and "__pycache__" not in path.parts}
    return "py_rt_" + hashlib.sha256(canonical({"sources": sources, "versions": dict(versions)})).hexdigest()


def runtime_fingerprint(env: Mapping[str, str] | None = None) -> str:
    configured = os.environ if env is None else env
    versions = {name: version(name) for name in ["langgraph", "langgraph-checkpoint", "langgraph-prebuilt",
                    "langchain-core", "pydantic", "fastapi", "psycopg", "httpx", "onnxruntime", "tokenizers", "numpy"]}
    versions["python"] = platform.python_version()
    versions["settings"] = canonical({"provider": configured.get("AI_PROVIDER", "deepseek"),
        "model": configured.get("AI_MODEL", "deepseek-flash"),
        "retrievalMode": configured.get("AI_PYTHON_RETRIEVAL_MODE", "bm25"),
        "vectorThreshold": float(configured.get("AI_PYTHON_VECTOR_THRESHOLD", "0.86")),
        "memoryMode": configured.get("AI_PYTHON_MEMORY_MODE", "off")}).decode()
    # B1 keeps its historical inputs; B2 runs a different graph, so its checkpoints must never resume under B1.
    if configured.get("AI_PYTHON_CONFIGURATION", "B1") == "B2":
        versions["configuration"] = "B2"
    return fingerprint(Path(str(files("medusa_ai"))), versions)
