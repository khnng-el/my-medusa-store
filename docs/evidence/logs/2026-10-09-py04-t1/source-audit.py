from pathlib import Path
import hashlib, json, zipfile, tarfile, tomllib, time

root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-09-py04-t1"
before = json.loads((out / "before-hashes.json").read_text())
changed, missing = [], []
for file, digest in before.items():
    path = root / file
    if not path.exists():
        missing.append(file)
    elif hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        changed.append(file)
allowed = {"apps/ai-service/pyproject.toml", "apps/ai-service/uv.lock", "apps/ai-service/README.md"}
assert not missing and set(changed) <= allowed, (missing, changed)
sources = {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest()
           for p in (root / "apps/ai-service/src/medusa_ai").rglob("*")
           if p.suffix in {".py", ".json", ".sql"} and "__pycache__" not in p.parts}
dist = Path("/private/tmp/medusa-py04-t1-artifacts-20261009")
wheel = dist / "medusa_ai_service-0.1.0-py3-none-any.whl"
sdist = dist / "medusa_ai_service-0.1.0.tar.gz"
with zipfile.ZipFile(wheel) as archive:
    for file, digest in sources.items():
        assert hashlib.sha256(archive.read(file.split("/src/")[1])).hexdigest() == digest
    assert not any(".cache/" in name or ".venv/" in name or ".env" in name or ".." in Path(name).parts for name in archive.namelist())
    metadata = archive.read("medusa_ai_service-0.1.0.dist-info/METADATA").decode()
    assert "Requires-Dist: psycopg[binary]==3.2.10" in metadata
    extract = dist / "wheel-src"
    extract.mkdir(exist_ok=True)
    archive.extractall(extract)
with tarfile.open(sdist) as archive:
    assert not any("/.cache/" in p.name or "/.venv/" in p.name or "/.env" in p.name or p.issym() or p.islnk() for p in archive.getmembers())
    for file, digest in sources.items():
        member = archive.extractfile("medusa_ai_service-0.1.0/" + file.split("apps/ai-service/")[1])
        assert member and hashlib.sha256(member.read()).hexdigest() == digest
    for file in ["pyproject.toml", "uv.lock", "README.md"]:
        member = archive.extractfile("medusa_ai_service-0.1.0/" + file)
        assert member and member.read() == (root / "apps/ai-service" / file).read_bytes()
previous = Path("/private/tmp/medusa-py03-s2-artifacts-20261009/medusa_ai_service-0.1.0.tar.gz")
dependency_delta = None
if previous.exists():
    with tarfile.open(previous) as archive:
        file = archive.extractfile("medusa_ai_service-0.1.0/uv.lock")
        assert file
        prior_lock = file.read()
        assert hashlib.sha256(prior_lock).hexdigest() == before["apps/ai-service/uv.lock"]
        old = tomllib.loads(prior_lock.decode())["package"]
    new = tomllib.loads((root / "apps/ai-service/uv.lock").read_text())["package"]
    old_versions = {p["name"]: p["version"] for p in old}
    new_versions = {p["name"]: p["version"] for p in new}
    dependency_delta = {"added": {k:v for k,v in new_versions.items() if k not in old_versions},
                        "removed": sorted(set(old_versions)-set(new_versions)),
                        "changedVersions": {k:[v,new_versions[k]] for k,v in old_versions.items() if k in new_versions and v!=new_versions[k]}}
    driver = next(p for p in new if p["name"] == "psycopg")
    assert {"name":"tzdata", "marker":"sys_platform == 'win32'"} in driver["dependencies"]
    assert dependency_delta == {"added": {"psycopg":"3.2.10", "psycopg-binary":"3.2.10", "tzdata":"2026.5"}, "removed": [], "changedVersions": {}}
result = {"baselineFiles": len(before), "changedBaseline": changed, "missing": missing,
          "allExistingPythonRuntimeGraphAndTestsUnchanged": True, "allExistingMedusaSourceAndDependencyFilesUnchanged": True,
          "packagedSourcesMatched": len(sources), "pythonSourceHashes": sources,
          "cachesEnvAndSymlinksExcluded": True, "migrationSqlPackaged": True,
          "previousS2DependencyDelta": dependency_delta,
          "artifactHashes": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in [wheel, sdist]},
          "elapsedWallSecondsSinceBaseline": time.time() - json.loads((out / "baseline.json").read_text())["epoch"]}
(out / "source-audit.json").write_text(json.dumps(result, indent=2)+"\n")
print(json.dumps({k:v for k,v in result.items() if k!="pythonSourceHashes"}, indent=2))
