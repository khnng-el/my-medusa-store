from pathlib import Path
import hashlib, json, zipfile, tarfile, os, subprocess, time

root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-09-py04-t2"
before = json.loads((out / "before-hashes.json").read_text())
allowed = {
 "apps/ai-service/README.md", "apps/ai-service/scripts/checkpoint_integration.py",
 "apps/ai-service/src/medusa_ai/agents/product.py", "apps/ai-service/src/medusa_ai/agents/support.py",
 "apps/ai-service/src/medusa_ai/api.py", "apps/ai-service/src/medusa_ai/bridge_contracts.py",
 "apps/ai-service/src/medusa_ai/checkpoints/authority.py", "apps/ai-service/src/medusa_ai/checkpoints/contracts.py",
 "apps/ai-service/src/medusa_ai/checkpoints/postgres.py", "apps/ai-service/src/medusa_ai/graph.py",
 "apps/ai-service/src/medusa_ai/medusa_tools.py", "apps/ai-service/src/medusa_ai/production.py",
 "apps/ai-service/src/medusa_ai/runtime.py", "apps/ai-service/tests/policy_test_server.py",
 "apps/backend/.env.template", "apps/backend/integration-tests/ai-pipeline-safety.cjs",
 "apps/backend/src/api/middlewares.ts", "apps/backend/src/api/store/ai/sessions/[id]/route.ts",
 "apps/backend/src/lib/ai/__tests__/pipeline-runner.unit.spec.ts", "apps/backend/src/lib/ai/python-bridge/client.ts",
 "apps/backend/src/lib/ai/python-bridge/lease.ts", "apps/backend/src/modules/ai-conversation/service.ts",
 "apps/backend/src/workflows/ai-python-turn.ts",
}
changed, missing = [], []
for filename, digest in before.items():
 path = root / filename
 assert not (path.name.startswith(".env") and path.name != ".env.template")
 if not path.exists(): missing.append(filename)
 elif hashlib.sha256(path.read_bytes()).hexdigest() != digest: changed.append(filename)
assert not missing and set(changed) <= allowed, (missing, changed)
sources = {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest()
 for p in (root / "apps/ai-service/src/medusa_ai").rglob("*")
 if p.suffix in {".py", ".json", ".sql"} and "__pycache__" not in p.parts}
dist = Path("/private/tmp/medusa-py04-t2-artifacts-20261009")
wheel, sdist = dist / "medusa_ai_service-0.1.0-py3-none-any.whl", dist / "medusa_ai_service-0.1.0.tar.gz"
with zipfile.ZipFile(wheel) as archive:
 for filename, digest in sources.items(): assert hashlib.sha256(archive.read(filename.split("/src/")[1])).hexdigest() == digest
 assert not any(".cache/" in n or ".venv/" in n or ".env" in n or ".." in Path(n).parts for n in archive.namelist())
 extract = dist / "wheel-src"; extract.mkdir(exist_ok=True); archive.extractall(extract)
with tarfile.open(sdist) as archive:
 assert not any("/.cache/" in p.name or "/.venv/" in p.name or "/.env" in p.name or p.issym() or p.islnk() for p in archive.getmembers())
 for filename, digest in sources.items():
  member = archive.extractfile("medusa_ai_service-0.1.0/" + filename.split("apps/ai-service/")[1])
  assert member and hashlib.sha256(member.read()).hexdigest() == digest
 for filename in ["pyproject.toml", "uv.lock", "README.md"]:
  member = archive.extractfile("medusa_ai_service-0.1.0/" + filename)
  assert member and member.read() == (root / "apps/ai-service" / filename).read_bytes()
settings = {"AI_PROVIDER":"deepseek", "AI_MODEL":"deepseek-flash", "AI_PYTHON_RETRIEVAL_MODE":"bm25", "AI_PYTHON_VECTOR_THRESHOLD":"0.86"}
fingerprints = {}
for label, source in [("source", root / "apps/ai-service/src"), ("wheel", extract)]:
 script = "import json; import medusa_ai.checkpoints.postgres as p; from medusa_ai.checkpoints.fingerprint import runtime_fingerprint; print(json.dumps({'fingerprint':runtime_fingerprint(),'module':p.__file__}))"
 result = subprocess.run(["rtk", "proxy", str(root / "apps/ai-service/.venv/bin/python"), "-c", script],
  env={"PATH":os.environ["PATH"], "PYTHONPATH":str(source), **settings}, capture_output=True, text=True, timeout=10)
 assert result.returncode == 0, result.stderr
 data = json.loads(result.stdout); assert Path(data["module"]).is_relative_to(source)
 fingerprints[label] = data["fingerprint"]
assert fingerprints["source"] == fingerprints["wheel"]
service = json.loads((out / "checkpoint-service-results.json").read_text())
assert service["runtimeVersion"] == fingerprints["source"], "Service evidence runtime must match release source and wheel"
sql001 = "apps/ai-service/src/medusa_ai/checkpoints/migrations/001_checkpoint.sql"
assert sources[sql001] == before[sql001]
result = {"baselineFiles":len(before), "changedBaseline":changed, "missing":missing,
 "onlyAuthorizedBaselineChanges":True, "rootBackendPythonDependenciesAndLockfilesUnchanged":True,
 "existingMedusaModelsMigrationsAndSql001Unchanged":True, "packagedSourcesMatched":len(sources),
 "pythonSourceHashes":sources, "migrationSqlPackaged":["001_checkpoint.sql","002_native_execution.sql"],
 "cachesEnvAndSymlinksExcluded":True, "fingerprints":fingerprints,
 "serviceRuntimeMatchesRelease":True, "artifactHashes":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [wheel,sdist]},
 "elapsedWallSecondsSinceBaseline":time.time()-json.loads((out/"baseline.json").read_text())["epoch"]}
(out/"source-audit.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps({k:v for k,v in result.items() if k!="pythonSourceHashes"},indent=2))
