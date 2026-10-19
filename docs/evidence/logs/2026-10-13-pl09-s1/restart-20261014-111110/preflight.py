import subprocess,socket,time,shutil,json
from pathlib import Path
out=Path(__file__).resolve().parent
attempts=[];info=None
for index in range(6):
 try:
  p=subprocess.run(["rtk","proxy","docker","info","--format",'{"memoryBytes":{{.MemTotal}},"serverVersion":"{{.ServerVersion}}","containers":{{.Containers}}}'],capture_output=True,text=True,timeout=5)
  (out/("docker-info-attempt-%d.log"%index)).write_text(p.stdout+"\nSTDERR\n"+p.stderr+"\nEXIT "+str(p.returncode))
  attempts.append({"attempt":index,"exitCode":p.returncode})
  if p.returncode==0:info=json.loads(p.stdout);break
 except subprocess.TimeoutExpired as e:
  (out/("docker-info-attempt-%d.log"%index)).write_text("TIMEOUT 5 seconds\n"+str(e.stdout or "")+"\n"+str(e.stderr or ""));attempts.append({"attempt":index,"timeoutSeconds":5})
 time.sleep(1)
with socket.socket() as s:
 try:s.bind(("127.0.0.1",13090));port=True
 except OSError:port=False
receipt={"freeGiB":round(shutil.disk_usage(out).free/1024**3,3),"loopback13090Available":port,"docker":info,"attempts":attempts,"imagePullAttempted":False,"composeUpAttempted":False}
receipt["canStart"]=bool(info and info["memoryBytes"]>=6*1024**3 and port and receipt["freeGiB"]>=10)
(out/"langfuse-preflight.json").write_text(json.dumps(receipt,indent=2)+"\n");print(json.dumps(receipt,indent=2))
