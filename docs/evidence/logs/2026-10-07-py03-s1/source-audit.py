from pathlib import Path
import hashlib,json,zipfile,subprocess,re,time
root=Path(__file__).resolve().parents[4];out=root/"docs/evidence/logs/2026-10-07-py03-s1"
before=json.loads((out/"before-hashes.json").read_text());changed=[];missing=[]
for file,digest in before.items():
 p=root/file
 if not p.exists():missing.append(file)
 elif hashlib.sha256(p.read_bytes()).hexdigest()!=digest:changed.append(file)
for file in ["apps/ai-service/uv.lock","apps/ai-service/pyproject.toml","pnpm-lock.yaml","apps/backend/package.json"]:
 assert file not in changed,file
assert not missing,missing
sources={str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in (root/"apps/ai-service/src/medusa_ai").rglob("*.py")}
wheel=Path("/private/tmp/medusa-ai-py03-s1-dist-completion/medusa_ai_service-0.1.0-py3-none-any.whl")
with zipfile.ZipFile(wheel) as archive:
 for file,digest in sources.items():
  member=file.split("/src/")[1];assert hashlib.sha256(archive.read(member)).hexdigest()==digest,member
pids=set()
for p in out.rglob("*process.log"):
 pids.update(map(int,re.findall(r"Started server process \[(\d+)\]",p.read_text())))
assert pids
alive=[]
for pid in sorted(pids):
 result=subprocess.run(["rtk","proxy","ps","-p",str(pid),"-o","pid=,command="],capture_output=True,text=True)
 if result.stdout.strip():alive.append(result.stdout.strip())
assert not alive,alive
result={"baselineFiles":len(before),"unchangedBaseline":len(before)-len(changed),"changedBaseline":changed,"missing":missing,"dependencyFilesUnchanged":True,"pythonSourceHashes":sources,"wheelSourcesMatch":len(sources),"ownedPythonPidsAudited":sorted(pids),"aliveOwnedPythonProcesses":alive,"elapsedWallSecondsSinceBaseline":time.time()-(out/"before-hashes.json").stat().st_mtime}
(out/"source-audit.json").write_text(json.dumps(result,indent=2)+"\n");print(json.dumps(result,indent=2))
