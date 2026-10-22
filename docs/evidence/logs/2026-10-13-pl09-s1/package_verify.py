"""Owned offline package parity check; does not load env files or install dependencies."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[4]
APP = ROOT / "apps/ai-service"
OUT = Path(__file__).parent
env = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1",
       "UV_CACHE_DIR": str(APP / ".cache/uv"),
       "UV_PYTHON_INSTALL_DIR": str(APP / ".cache/python")}

def sha(data):
    return hashlib.sha256(data).hexdigest()

owned = Path(tempfile.mkdtemp(prefix="medusa-pl09-s1-package-", dir="/private/tmp"))
try:
    build = subprocess.run(["rtk", "proxy", "uv", "build", "--offline", "--out-dir", str(owned)],
                           cwd=APP, env=env, capture_output=True, text=True, timeout=120)
    (OUT / "package-build-final.log").write_text(build.stdout + build.stderr)
    build.check_returncode()
    source = {str(p.relative_to(APP / "src/medusa_ai")): sha(p.read_bytes())
              for p in (APP / "src/medusa_ai").rglob("*")
              if p.is_file() and p.suffix in {".py", ".json", ".sql"}}
    wheel = next(owned.glob("*.whl"))
    sdist = next(owned.glob("*.tar.gz"))
    with zipfile.ZipFile(wheel) as archive:
        wheel_hashes = {n.removeprefix("medusa_ai/"): sha(archive.read(n))
                        for n in archive.namelist() if n.startswith("medusa_ai/")
                        and Path(n).suffix in {".py", ".json", ".sql"}}
        archive.extractall(owned / "wheel")
    with tarfile.open(sdist) as archive:
        sdist_hashes = {m.name.split("/src/medusa_ai/", 1)[1]: sha(archive.extractfile(m).read())
                        for m in archive.getmembers() if m.isfile()
                        and "/src/medusa_ai/" in m.name and Path(m.name).suffix in {".py", ".json", ".sql"}}
    assert source == wheel_hashes == sdist_hashes
    code = ("import json; import medusa_ai; from medusa_ai.checkpoints.fingerprint import runtime_fingerprint; "
            "print(json.dumps({'path': medusa_ai.__file__, 'fingerprint': runtime_fingerprint({})}))")
    python = APP / ".venv/bin/python"
    def inspect(path):
        result = subprocess.run(["rtk", "proxy", str(python), "-c", code], cwd=owned,
                                env={**env, "PYTHONPATH": str(path)}, capture_output=True, text=True, timeout=30)
        result.check_returncode()
        return json.loads(result.stdout)
    src_import, wheel_import = inspect(APP / "src"), inspect(owned / "wheel")
    assert str(owned / "wheel") in wheel_import["path"]
    assert src_import["fingerprint"] == wheel_import["fingerprint"]
    proof = {"level": "offline-build-source-wheel-sdist-import-fingerprint-parity",
             "packageFiles": len(source), "manifest": source,
             "runtimeFingerprint": src_import["fingerprint"],
             "sourceWheelSdistMatching": True, "packagedImportPathVerified": True,
             "artifacts": {p.name: sha(p.read_bytes()) for p in [wheel, sdist]},
             "noNativeDBOrRuntimeAcceptance": True}
finally:
    shutil.rmtree(owned)
proof["temporaryArtifactsRemoved"] = not owned.exists()
(OUT / "package-manifest-final.json").write_text(json.dumps(proof, indent=2) + "\n")
print(json.dumps({k: v for k, v in proof.items() if k != "manifest"}, indent=2))
