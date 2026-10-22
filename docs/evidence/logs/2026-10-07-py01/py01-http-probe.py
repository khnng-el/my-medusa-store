from pathlib import Path
import os,subprocess,socket,time,json,urllib.request,urllib.error
root=Path("/Users/ngockhanh/Documents/my-medusa-store")
app=root/"apps/ai-service";out=root/"docs/evidence/logs/2026-10-07-py01"
with socket.socket() as s:
 s.bind(("127.0.0.1",0));port=s.getsockname()[1]
env=os.environ.copy();env["AI_SERVICE_TOKEN"]="";env["LANGSMITH_TRACING"]="false";env["LANGCHAIN_TRACING_V2"]="false"
command=[str(app/".venv/bin/python"),"-m","uvicorn","medusa_ai.api:app","--host","127.0.0.1","--port",str(port),"--no-access-log"]
records=[]
with (out/"uvicorn-owned-process.log").open("w") as log:
 child=subprocess.Popen(command,cwd=app,env=env,stdout=log,stderr=subprocess.STDOUT)
 try:
  for _ in range(100):
   try:
    with urllib.request.urlopen(f"http://127.0.0.1:{port}/healthz",timeout=1) as r:
     records.append({"path":"/healthz","status":r.status,"body":json.loads(r.read())})
    break
   except (OSError,urllib.error.URLError):
    assert child.poll() is None,"Server exited before health check"
    time.sleep(.05)
  assert records and records[0]["status"]==200
  for path,body in [("/readyz",None),("/internal/v1/chat",b"{}")]:
   req=urllib.request.Request(f"http://127.0.0.1:{port}"+path,data=body,headers={"Content-Type":"application/json"})
   try:
    with urllib.request.urlopen(req,timeout=2) as r:status,payload=r.status,json.loads(r.read())
   except urllib.error.HTTPError as e:status,payload=e.code,json.loads(e.read())
   assert status==503,(path,status)
   records.append({"path":path,"status":status,"body":payload})
 finally:
  child.terminate()
  try:child.wait(timeout=5)
  except subprocess.TimeoutExpired:child.kill();child.wait(timeout=5)
assert child.poll() is not None
result={"level":"owned-loopback-uvicorn-unconfigured-http","port":port,"checks":records,"processStopped":True,"modelCalls":0,"devDatabaseWrites":0,"actualEnvFilesRead":False}
(out/"http-runtime.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps(result))
