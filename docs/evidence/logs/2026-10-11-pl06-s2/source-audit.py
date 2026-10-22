from pathlib import Path
import hashlib
import json
import os
import subprocess
import tarfile
import zipfile

root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-11-pl06-s2"
before = json.loads((out / "before-hashes.json").read_text())
allowed = {
    "apps/backend/src/api/middlewares.ts",
    "apps/backend/integration-tests/ai-pipeline-safety.cjs",
    "apps/backend/src/lib/ai/__tests__/pipeline-runner.unit.spec.ts",
    "apps/backend/integration-tests/ai-pipeline/python-checkpoint.spec.ts",
    "apps/backend/integration-tests/ai-pipeline/python-memory.spec.ts",
    "apps/backend/integration-tests/ai-pipeline/python-memory-runtime.spec.ts",
}
changed, missing = [], []
for name, digest in before.items():
    path = root / name
    assert not (path.name.startswith(".env") and path.name != ".env.template")
    if not path.exists(): missing.append(name)
    elif hashlib.sha256(path.read_bytes()).hexdigest() != digest: changed.append(name)
assert not missing and set(changed) <= allowed, (missing, changed)
protected = [name for name in before if name.startswith("apps/ai-service/") or
    name.endswith(("package.json", "pnpm-lock.yaml", ".env.template")) or "/models/" in name or "/migrations/" in name]
assert not set(protected) & set(changed)
sources = {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest()
    for p in (root / "apps/ai-service/src/medusa_ai").rglob("*")
    if p.suffix in {".py", ".json", ".sql"} and "__pycache__" not in p.parts}
dist = Path("/private/tmp/medusa-pl06-s2-artifacts-20261011")
wheel = dist / "medusa_ai_service-0.1.0-py3-none-any.whl"
sdist = dist / "medusa_ai_service-0.1.0.tar.gz"
with zipfile.ZipFile(wheel) as archive:
    for name, digest in sources.items(): assert hashlib.sha256(archive.read(name.split("/src/")[1])).hexdigest() == digest
    assert not any(".cache/" in n or ".venv/" in n or ".env" in n or ".." in Path(n).parts or Path(n).is_absolute() for n in archive.namelist())
    assert not any((n.external_attr >> 16) & 0o170000 == 0o120000 for n in archive.infolist())
    extract = dist / "wheel-src"; extract.mkdir(exist_ok=True); archive.extractall(extract)
with tarfile.open(sdist) as archive:
    assert not any("/.cache/" in p.name or "/.venv/" in p.name or "/.env" in p.name or p.issym() or p.islnk() or ".." in Path(p.name).parts or Path(p.name).is_absolute() for p in archive.getmembers())
    for name, digest in sources.items():
        member = archive.extractfile("medusa_ai_service-0.1.0/" + name.split("apps/ai-service/")[1])
        assert member and hashlib.sha256(member.read()).hexdigest() == digest
    for name in ["pyproject.toml", "uv.lock", "README.md"]:
        member = archive.extractfile("medusa_ai_service-0.1.0/" + name)
        assert member and member.read() == (root / "apps/ai-service" / name).read_bytes()
settings = {"AI_PROVIDER":"deepseek", "AI_MODEL":"deepseek-flash", "AI_PYTHON_RETRIEVAL_MODE":"bm25", "AI_PYTHON_VECTOR_THRESHOLD":"0.86"}
fingerprints = {}
for mode in ["off", "medusa"]:
    fingerprints[mode] = {}
    for label, source in [("source", root / "apps/ai-service/src"), ("wheel", extract)]:
        script = "import json; import medusa_ai.memory as p; from medusa_ai.checkpoints.fingerprint import runtime_fingerprint; print(json.dumps({'fingerprint':runtime_fingerprint(),'module':p.__file__}))"
        result = subprocess.run(["rtk", "proxy", str(root / "apps/ai-service/.venv/bin/python"), "-c", script],
            env={"PATH":os.environ["PATH"], "PYTHONPATH":str(source), **settings, "AI_PYTHON_MEMORY_MODE":mode}, capture_output=True, text=True, timeout=10)
        assert result.returncode == 0, result.stderr
        data = json.loads(result.stdout); assert Path(data["module"]).is_relative_to(source)
        fingerprints[mode][label] = data["fingerprint"]
    assert fingerprints[mode]["source"] == fingerprints[mode]["wheel"]
assert fingerprints["off"]["source"] != fingerprints["medusa"]["source"]
service_reports = []
for mode, pattern in [("off", "regression-PY04T2/checkpoint-service-*.json"), ("medusa", "regression-PY04T3-runtime/memory-runtime-service-*.json")]:
    records = [(p, json.loads(p.read_text())) for p in out.glob(pattern)]
    assert records, mode
    for path, data in records:
        assert data["runtimeVersion"] == fingerprints[mode]["source"], path
        service_reports.append(str(path.relative_to(out)))
release = {}
for folder, suffixes in [("apps/backend/src", {".ts"}), ("apps/backend/integration-tests", {".ts", ".cjs"}),
    ("apps/ai-service/src", {".py", ".json", ".sql"}), ("apps/ai-service/tests", {".py"}), ("apps/ai-service/scripts", {".py"})]:
    for path in (root/folder).rglob("*"):
        if path.is_file() and path.suffix in suffixes and "__pycache__" not in path.parts:
            release[str(path.relative_to(root))] = hashlib.sha256(path.read_bytes()).hexdigest()
new = sorted(set(release) - set(before))
expected = {
    "apps/backend/src/lib/ai/public-turn/contracts.ts", "apps/backend/src/lib/ai/public-turn/body.ts",
    "apps/backend/src/lib/ai/public-turn/admission.ts", "apps/backend/src/lib/ai/__tests__/public-turn.unit.spec.ts",
    "apps/backend/src/api/store/ai/turn-http.ts", "apps/backend/src/api/store/ai/sessions/[id]/turns/route.ts",
    "apps/backend/integration-tests/ai-pipeline/public-turn.spec.ts",
}
assert set(new) == expected, new
baseline = json.loads((out/"baseline.json").read_text())
for command, key in [(["git", "branch", "--show-current"], "branch"), (["git", "rev-parse", "HEAD"], "head")]:
    assert subprocess.check_output(["rtk", "proxy", *command], cwd=root, text=True).strip() == baseline[key]
result = {"baselineFiles":len(before), "changedBaseline":changed, "missing":missing, "filesOutsideCapturedBaseline":new,
    "onlyAuthorizedBaselineChanges":True, "protectedFilesUnchanged":protected,
    "rootBackendPythonDependenciesAndLockfilesUnchanged":True, "existingMedusaModelsMigrationsAndSql001002Unchanged":True,
    "pytestNetworkGuardUnchanged":True, "allPythonSourceTestsScriptsUnchanged":True,
    "packagedSourcesMatched":len(sources), "cachesEnvAndSymlinksExcluded":True,
    "fingerprints":fingerprints, "matchingSuccessfulServiceReports":service_reports, "serviceRuntimeMatchesRelease":True,
    "releaseSourceHashes":release, "artifactHashes":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [wheel,sdist]},
    "branch":baseline["branch"], "head":baseline["head"]}
(out/"source-audit.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps({k:v for k,v in result.items() if k not in {"releaseSourceHashes", "protectedFilesUnchanged"}},indent=2))
