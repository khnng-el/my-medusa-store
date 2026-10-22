from pathlib import Path
import subprocess,sys,json,time,fcntl
root=Path("/Users/ngockhanh/Documents/my-medusa-store")
out=root/"docs/evidence/logs/2026-10-07-py03-s1"
label,relative=sys.argv[1:3]; command=sys.argv[3:];cwd=root/relative;start=time.monotonic()
r=subprocess.run(command,cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=600)
(out/(label+".log")).write_text(r.stdout)
with (out/".ledger-lock").open("w") as lock:
 fcntl.flock(lock,fcntl.LOCK_EX)
 p=out/"check-results.json"; items=json.loads(p.read_text()) if p.exists() else []
 items.append({"label":label,"cwd":str(cwd),"command":command,"exitCode":r.returncode,"elapsedSeconds":time.monotonic()-start})
 p.write_text(json.dumps(items,indent=2)+"\n")
print(r.stdout[-6000:]);print("CHECK",label,"EXIT",r.returncode);sys.exit(r.returncode)
