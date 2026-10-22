from pathlib import Path
import hashlib,json,zipfile,os,re,subprocess,sys
root=Path("/Users/ngockhanh/Documents/my-medusa-store");out=root/"docs/evidence/logs/2026-10-07-py02"
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
before=json.loads((out/"before-hashes.json").read_text())
changed=[p for p,h in before.items() if not (root/p).exists() or digest(root/p)!=h]
expected={"apps/backend/src/api/middlewares.ts","apps/backend/src/modules/ai-conversation/service.ts","apps/ai-service/uv.lock","apps/ai-service/src/medusa_ai/api.py","apps/ai-service/src/medusa_ai/graph.py","apps/ai-service/src/medusa_ai/runtime.py","apps/ai-service/src/medusa_ai/ports.py","apps/ai-service/src/medusa_ai/testing.py","apps/ai-service/src/medusa_ai/agents/product.py","apps/ai-service/tests/test_api.py"}
assert set(changed)<=expected,changed
assert digest(root/"pnpm-lock.yaml")==before["pnpm-lock.yaml"]
assert digest(root/"apps/backend/package.json")==before["apps/backend/package.json"]
files=[p for base in ["apps/ai-service/src","apps/ai-service/tests","apps/backend/src/lib/ai/python-bridge"] for p in (root/base).rglob("*") if p.is_file() and "__pycache__" not in str(p)]
files += [root/p for p in ["apps/ai-service/pyproject.toml","apps/ai-service/uv.lock","apps/backend/src/modules/ai-conversation/service.ts","apps/backend/src/api/middlewares.ts","apps/backend/src/api/internal/ai/v1/tools/route.ts","apps/backend/src/workflows/ai-python-turn.ts","apps/backend/src/workflows/ai-python-tools.ts","apps/backend/integration-tests/ai-pipeline/python-bridge.spec.ts","apps/backend/integration-tests/ai-pipeline-safety.cjs","apps/backend/src/lib/ai/__tests__/python-bridge.unit.spec.ts","apps/backend/src/lib/ai/__tests__/python-client.unit.spec.ts","docs/superpowers/specs/2026-10-07-py02-bridge-design.md","docs/superpowers/plans/2026-10-07-py02-bridge.md","docs/evidence/2026-10-07-PY-02.md","docs/implementation/sessions/2026-10-07-11-py02.md"]]
packages=list(Path("/private/tmp/medusa-ai-py02-dist-completion").glob("medusa_ai_service-0.1.0*"))
assert len(packages)==2
wheel=next(p for p in packages if p.suffix==".whl")
with zipfile.ZipFile(wheel) as z:
 production=list((root/"apps/ai-service/src/medusa_ai").rglob("*.py"))
 assert len(production)==20
 for p in production:assert hashlib.sha256(z.read(str(p.relative_to(root/"apps/ai-service/src")))).hexdigest()==digest(p)
for p in packages:files.append(p)
alive=[];pids=sorted(set(int(n) for n in re.findall(r"Started server process \[(\d+)\]",(out/"python-process.log").read_text())))
assert pids
for pid in pids:
 try:os.kill(pid,0);alive.append(pid)
 except ProcessLookupError:pass
assert not alive,alive
traces=[json.loads(line) for line in (out/"python-handoff-traces.jsonl").read_text().splitlines()]
for entry in traces:
 events=[e for e in entry["trace"] if e["stage"]=="handoff"]
 if len(events)>=2 and events[0]["sender"]=="coordinator" and events[0]["agent"]=="product":
  assert events[1]["parentTaskId"]==events[0]["taskId"] and events[1]["handoffVersion"]=="ai-handoff-v1"
 for event in entry["trace"]:
  assert not ({"capability","leaseId","authorization","messages","facts","quotes","passages","apiKey"}&set(event))
result={"sourceHashes":{str(p.relative_to(root)) if p.is_relative_to(root) else str(p):digest(p) for p in files},"changedPriorFiles":changed,"priorFilesUnchanged":len(before)-len(changed),"pnpmLockAndBackendPackageUnchanged":True,"wheelProductionFilesMatch":20,"ownedPythonProcessIds":pids,"aliveOwnedProcesses":alive,"traceRecords":len(traces),"pythonVersion":sys.version.split()[0],"runtimeVersions":{n:__import__("importlib.metadata",fromlist=["version"]).version(n) for n in ["fastapi","pydantic","langgraph","httpx","uvicorn","pytest","ruff","mypy"]}}
(out/"artifact-hashes.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps({k:v for k,v in result.items() if k!="sourceHashes"},indent=2))
