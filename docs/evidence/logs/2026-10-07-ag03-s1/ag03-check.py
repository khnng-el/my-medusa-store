import subprocess,sys,json,time,os,fcntl
from pathlib import Path
root=Path("/Users/ngockhanh/Documents/my-medusa-store")
out=root/"docs/evidence/logs/2026-10-07-ag03-s1"
label=sys.argv[1]; command=sys.argv[2:]; start=time.time()
r=subprocess.run(command,cwd=root/"apps/backend",stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=600)
(out/(label+".log")).write_text(r.stdout)
p=out/"check-results.json"
with (out/".ledger-lock").open("w") as lock:
 fcntl.flock(lock,fcntl.LOCK_EX)
 items=json.loads(p.read_text()) if p.exists() else []
 items.append({"label":label,"command":command,"cwd":str(root/"apps/backend"),"exitCode":r.returncode,"elapsedSeconds":time.time()-start})
 p.write_text(json.dumps(items,indent=2)+"\n")
print(r.stdout[-7000:]); print("CHECK",label,"EXIT",r.returncode)
sys.exit(r.returncode)
