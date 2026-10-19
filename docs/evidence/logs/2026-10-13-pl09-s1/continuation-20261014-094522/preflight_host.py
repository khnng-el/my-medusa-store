import json,subprocess,socket,shutil,time
from pathlib import Path
out=Path(__file__).resolve().parent
receipt={"checkedAtUnix":time.time(),"freeGiB":round(shutil.disk_usage(out).free/1024**3,3),"imagePullAttempted":False,"composeUpAttempted":False}
with socket.socket() as s:
 try:s.bind(("127.0.0.1",13090));receipt["loopback13090Available"]=True
 except OSError as e:receipt["loopback13090Available"]=False;receipt["portCheckError"]=str(e)
try:
 p=subprocess.run(["rtk","proxy","docker","info","--format","{{json .}}"],capture_output=True,text=True,timeout=15)
 (out/"docker-info-host.log").write_text(p.stdout+"\nSTDERR\n"+p.stderr)
 if p.returncode==0:
  info=json.loads(p.stdout);receipt["docker"]={"ready":True,"memoryGiB":round(info["MemTotal"]/1024**3,3),"memoryGate":info["MemTotal"]>=6*1024**3}
 else:receipt["docker"]={"ready":False,"exitCode":p.returncode}
except subprocess.TimeoutExpired as e:
 (out/"docker-info-host.log").write_text("TIMEOUT 15 seconds\n"+str(e.stdout or "")+"\n"+str(e.stderr or ""));receipt["docker"]={"ready":False,"timeoutSeconds":15}
receipt["canStart"]=receipt["freeGiB"]>=10 and receipt["loopback13090Available"] and receipt["docker"].get("memoryGate",False)
(out/"langfuse-preflight-host.json").write_text(json.dumps(receipt,indent=2)+"\n");print(json.dumps(receipt,indent=2))
