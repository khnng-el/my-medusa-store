from pathlib import Path
import hashlib, json, zipfile, tarfile, subprocess, re, time

root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-09-py03-s2"
before = json.loads((out / "before-hashes.json").read_text())
changed, missing = [], []
for file, digest in before.items():
    path = root / file
    if not path.exists():
        missing.append(file)
    elif hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        changed.append(file)
assert not missing, missing
assert "pnpm-lock.yaml" not in changed and "apps/backend/package.json" not in changed
sources = {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest()
           for p in (root / "apps/ai-service/src/medusa_ai").rglob("*")
           if p.suffix in {".py", ".json"}}
dist = Path("/private/tmp/medusa-py03-s2-artifacts-20261009")
wheel = dist / "medusa_ai_service-0.1.0-py3-none-any.whl"
sdist = dist / "medusa_ai_service-0.1.0.tar.gz"
with zipfile.ZipFile(wheel) as archive:
    for file, digest in sources.items():
        assert hashlib.sha256(archive.read(file.split("/src/")[1])).hexdigest() == digest
    assert not any(".cache/" in name or ".venv/" in name or ".env" in name for name in archive.namelist())
with tarfile.open(sdist) as archive:
    assert not any("/.cache/" in p.name or "/.venv/" in p.name or "/.env" in p.name or p.issym() for p in archive.getmembers())
    for file, digest in sources.items():
        relative = file.split("apps/ai-service/")[1]
        member = archive.extractfile("medusa_ai_service-0.1.0/" + relative)
        assert member and hashlib.sha256(member.read()).hexdigest() == digest
    for file in ["pyproject.toml", "uv.lock", "README.md"]:
        member = archive.extractfile("medusa_ai_service-0.1.0/" + file)
        assert member and member.read() == (root / "apps/ai-service" / file).read_bytes()
pids = set()
for file in out.rglob("*process.log"):
    pids.update(map(int, re.findall(r"Started server process \[(\d+)\]", file.read_text())))
assert pids
alive = []
for pid in sorted(pids):
    status = subprocess.run(["rtk", "proxy", "ps", "-p", str(pid), "-o", "pid=,command="], text=True, capture_output=True)
    if status.stdout.strip():
        alive.append(status.stdout.strip())
assert not alive, alive
containers = subprocess.run(["rtk", "proxy", "docker", "ps", "-a", "--filter", "label=medusa.ai.python-knowledge-test", "--format", "{{.ID}} {{.Names}}"], text=True, capture_output=True)
assert containers.returncode == 0 and not containers.stdout.strip(), containers.stdout
result = {"baselineFiles": len(before), "changedBaseline": changed, "missing": missing,
          "typescriptDependencyFilesUnchanged": True, "pythonSourceHashes": sources,
          "wheelAndSdistSourcesMatch": len(sources), "buildCachesAndEnvExcluded": True,
          "artifactHashes": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in [wheel, sdist]},
          "ownedPythonPidsAudited": sorted(pids), "aliveOwnedPythonProcesses": alive,
          "residualPythonTestContainers": [], "elapsedWallSecondsSinceBaseline": time.time() - (out / "before-hashes.json").stat().st_mtime}
paths = list((root / "apps/backend/src/lib/ai/python-bridge").glob("*.ts"))
paths += [root / f for f in ["apps/backend/src/workflows/ai-python-turn.ts", "apps/backend/src/workflows/ai-python-tools.ts",
                            "apps/backend/integration-tests/ai-pipeline/python-policy.spec.ts",
                            "apps/backend/src/lib/ai/__tests__/python-vector.unit.spec.ts",
                            "apps/ai-service/scripts/knowledge_integration.py", "apps/ai-service/pyproject.toml", "apps/ai-service/uv.lock"]]
paths += list((root / "apps/ai-service/tests").glob("test_*knowledge*.py"))
paths += list((root / "apps/ai-service/tests").glob("test_vector*.py"))
paths += [root / "apps/ai-service/tests/test_embeddings.py"]
result["bridgeHarnessDependencyTestHashes"] = {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
(out / "source-audit.json").write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps(result, indent=2))
